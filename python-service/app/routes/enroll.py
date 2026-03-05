from fastapi import APIRouter, UploadFile, File, Form, HTTPException
import cv2
import numpy as np
from app.services.face_recognizer import face_recognizer

router = APIRouter()


@router.post("/")
async def enroll_face(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    user_name: str = Form("Unknown"),
):
    """
    Enroll a face for a user.
    Accepts an image file and user details.
    Detects the face using YOLOv5, generates embedding via DeepFace, and stores it.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    result = face_recognizer.enroll(user_id, user_name, image)

    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])

    return result


@router.get("/list")
async def list_enrolled():
    """List all enrolled users."""
    users = face_recognizer.get_enrolled_users()
    return {"success": True, "enrolled_count": len(users), "users": users}


@router.delete("/{user_id}")
async def delete_enrollment(user_id: str):
    """Delete a user's face enrollment."""
    deleted = face_recognizer.delete_embedding(user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"success": True, "message": f"Enrollment deleted for user {user_id}"}


@router.post("/reload")
async def reload_embeddings():
    """Reload all embeddings from disk."""
    face_recognizer.reload_embeddings()
    return {"success": True, "message": "Embeddings reloaded", "count": len(face_recognizer.embeddings)}
