from pydantic import BaseModel
from typing import Optional, List, Tuple


class EnrollRequest(BaseModel):
    user_id: str
    user_name: str


class EnrollResponse(BaseModel):
    success: bool
    message: str
    embedding_id: Optional[str] = None
    detection_confidence: Optional[float] = None


class RecognizeResult(BaseModel):
    recognized: bool
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    confidence: Optional[float] = None
    bbox: Optional[tuple] = None
    detection_confidence: Optional[float] = None
    error: Optional[str] = None


class RecognizeResponse(BaseModel):
    success: bool
    results: List[dict]
    total_faces: int
    recognized_count: int
