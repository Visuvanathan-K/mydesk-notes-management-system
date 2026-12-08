
from pathlib import Path
from io import BytesIO
from uuid import uuid4
from app.core.security import hash_password, verify_password

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File,
)
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, Field
from PIL import Image, UnidentifiedImageError


from app.database import get_db
from app.models.user import User
from app.core.dependencies import get_current_user


router = APIRouter(
    prefix="/users",
    tags=["User Profile"]
)

# Store uploaded images in backend/uploads
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 2 * 1024 * 1024  # 2 MB

ALLOWED_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr

class ChangePassword(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


# Get current user's profile
@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "profile_photo": current_user.profile_photo,
        "created_at": current_user.created_at,
    }


# Update current user's profile
@router.put("/me")
def update_my_profile(
    profile_data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_user = db.query(User).filter(
        User.email == profile_data.email,
        User.id != current_user.id
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    current_user.name = profile_data.name.strip()
    current_user.email = profile_data.email

    db.commit()
    db.refresh(current_user)

    return {
        "message": "Profile updated successfully",
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "profile_photo": current_user.profile_photo,
    }


# Upload profile photo
@router.post("/me/profile-photo")
async def upload_profile_photo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_content_types = {
        "image/jpeg",
        "image/png",
        "image/webp",
    }

    if file.content_type not in allowed_content_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed."
        )

    contents = await file.read(MAX_FILE_SIZE + 1)

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Please select an image."
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image size must not exceed 2 MB."
        )

    # Verify that the uploaded file is a genuine image
    try:
        image = Image.open(BytesIO(contents))
        image.verify()

        image_format = image.format

    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid image file."
        )

    if image_format not in ALLOWED_FORMATS:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed."
        )

    extension = ALLOWED_FORMATS[image_format]
    filename = f"{uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / filename

    # Save the new image
    file_path.write_bytes(contents)

    # Remember the previous image
    old_photo = current_user.profile_photo

    # Store the new image URL in the database
    current_user.profile_photo = f"/uploads/{filename}"

    try:
        db.commit()
        db.refresh(current_user)

    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail="Unable to update profile photo."
        )

    # Delete the previous uploaded image after successful update
    if old_photo:
        old_path = UPLOAD_DIR / Path(old_photo).name

        if old_path.parent == UPLOAD_DIR:
            old_path.unlink(missing_ok=True)

    return {
        "message": "Profile photo uploaded successfully.",
        "profile_photo": current_user.profile_photo,
    }
@router.put("/me/change-password")
def change_password(
    password_data: ChangePassword,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify current password
    if not verify_password(
        password_data.current_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect."
        )

    # Prevent reusing the same password
    if verify_password(
        password_data.new_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password."
        )

    # Hash and save new password
    current_user.hashed_password = hash_password(
        password_data.new_password
    )

    db.commit()

    return {
        "message": "Password changed successfully."
    }
