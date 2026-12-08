
import logging
from pathlib import Path
from io import BytesIO
from uuid import uuid4

import cloudinary
import cloudinary.uploader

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
from app.core.security import hash_password, verify_password
from app.core.config import settings


router = APIRouter(
    prefix="/users",
    tags=["User Profile"]
)

logger = logging.getLogger(__name__)

# Retained only to clean up profile photos uploaded by the old local-storage system.
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"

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


# Upload profile photo to Cloudinary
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

    # Configure Cloudinary
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True
    )

    # Remember the previous photo
    old_photo = current_user.profile_photo
    old_public_id = current_user.profile_photo_public_id

    # Upload the new image to Cloudinary
    new_public_id = f"mydesk/profile_photos/{uuid4().hex}"

    try:
        upload_result = cloudinary.uploader.upload(
            contents,
            public_id=new_public_id,
            overwrite=False,
            resource_type="image"
        )

        new_photo_url = upload_result["secure_url"]
        new_public_id = upload_result["public_id"]

    except Exception:
        logger.exception("Cloudinary profile photo upload failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to upload profile photo. Please try again."
        )

    # Save Cloudinary URL and public ID in PostgreSQL
    current_user.profile_photo = new_photo_url
    current_user.profile_photo_public_id = new_public_id

    try:
        db.commit()
        db.refresh(current_user)

    except Exception:
        db.rollback()

        # Remove newly uploaded image if database update fails
        try:
            cloudinary.uploader.destroy(
                new_public_id,
                resource_type="image"
            )
        except Exception:
            logger.exception("Failed to clean up new Cloudinary image")

        raise HTTPException(
            status_code=500,
            detail="Unable to update profile photo."
        )

    # Delete previous Cloudinary image only after successful database update
    if old_public_id:
        try:
            cloudinary.uploader.destroy(
                old_public_id,
                resource_type="image"
            )
        except Exception:
            logger.exception("Failed to delete previous Cloudinary image")

    # Clean up an old locally stored photo, if one exists
    elif old_photo and old_photo.startswith("/uploads/"):
        try:
            old_path = (UPLOAD_DIR / Path(old_photo).name).resolve()

            if old_path.parent == UPLOAD_DIR.resolve():
                old_path.unlink(missing_ok=True)

        except OSError:
            logger.exception("Failed to delete previous local profile photo")

    return {
        "message": "Profile photo uploaded successfully.",
        "profile_photo": current_user.profile_photo,
    }


# Change current user's password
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
