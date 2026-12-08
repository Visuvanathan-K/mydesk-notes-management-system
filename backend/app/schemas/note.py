
from datetime import datetime
from pydantic import BaseModel


# Data received when creating a note
class NoteCreate(BaseModel):
    title: str
    content: str


# Data received when updating a note
class NoteUpdate(BaseModel):
    title: str | None = None
    content: str | None = None


# Data returned by the API
class NoteResponse(BaseModel):
    id: int
    title: str
    content: str
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }
