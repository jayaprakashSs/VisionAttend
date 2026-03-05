from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import base64
import httpx
import os
from app.services.face_recognizer import face_recognizer

router = APIRouter()

NODE_API_URL = os.getenv("NODE_API_URL", "http://localhost:5000")


@router.post("/")
async def recognize_faces(file: UploadFile = File(...)):
    """
    Recognize faces in an uploaded image.
    Uses YOLOv5 for detection and DeepFace for recognition.
    Returns recognized user IDs with confidence scores.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    results = face_recognizer.recognize(image)

    recognized = [r for r in results if r.get("recognized")]

    return {
        "success": True,
        "total_faces": len(results),
        "recognized_count": len(recognized),
        "results": results,
    }


@router.post("/single")
async def recognize_single(file: UploadFile = File(...)):
    """
    Recognize a single face (best match).
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    result = face_recognizer.recognize_single(image)
    return {"success": True, **result}


@router.post("/frame")
async def recognize_frame_base64():
    """
    Recognize faces from a base64-encoded frame.
    Used by the live camera WebSocket or REST polling.
    Expects JSON body: { "frame": "<base64 encoded image>" }
    """
    from fastapi import Request
    # This endpoint is designed for higher throughput live detection
    pass


@router.post("/live")
async def recognize_and_record(
    file: UploadFile = File(...),
    session_id: str = "",
    auth_token: str = "",
):
    """
    Recognize face AND record attendance in Node.js backend.
    This is the main endpoint used by the live camera feed.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    results = face_recognizer.recognize(image)
    recognized = [r for r in results if r.get("recognized")]

    # Record attendance for each recognized face
    recorded = []
    for face in recognized:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{NODE_API_URL}/api/v1/attendance/recognize",
                    json={
                        "userId": face["user_id"],
                        "confidence": face["confidence"],
                        "sessionId": session_id if session_id else None,
                    },
                    headers={"Authorization": f"Bearer {auth_token}"} if auth_token else {},
                    timeout=5.0,
                )
                if response.status_code in [200, 201]:
                    recorded.append({
                        "user_id": face["user_id"],
                        "user_name": face["user_name"],
                        "confidence": face["confidence"],
                        "attendance_recorded": True,
                    })
                else:
                    recorded.append({
                        "user_id": face["user_id"],
                        "user_name": face["user_name"],
                        "confidence": face["confidence"],
                        "attendance_recorded": False,
                        "error": response.text,
                    })
        except Exception as e:
            recorded.append({
                "user_id": face["user_id"],
                "confidence": face["confidence"],
                "attendance_recorded": False,
                "error": str(e),
            })

    return {
        "success": True,
        "total_faces": len(results),
        "recognized_count": len(recognized),
        "recorded": recorded,
        "results": results,
    }
