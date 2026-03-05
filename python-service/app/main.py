from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import recognize, enroll
import uvicorn

app = FastAPI(
    title="VisionAttend Face Recognition Service",
    description="YOLOv5 Face Detection + DeepFace Recognition API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recognize.router, prefix="/api/recognize", tags=["Recognition"])
app.include_router(enroll.router, prefix="/api/enroll", tags=["Enrollment"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "visionattend-face-recognition", "model": "YOLOv5 + Facenet512"}


@app.get("/")
async def root():
    return {"message": "VisionAttend Face Recognition Service", "docs": "/docs"}


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
