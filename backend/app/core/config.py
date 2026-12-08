
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str

    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Resend email settings
    RESEND_API_KEY: str
    MAIL_FROM: str = "MyDesk <onboarding@resend.dev>"# Resend email settings
    RESEND_API_KEY: str
    MAIL_FROM: str = "MyDesk <onboarding@resend.dev>"
    # Cloudinary image storage
    CLOUDINARY_CLOUD_NAME: str
    CLOUDINARY_API_KEY: str
    CLOUDINARY_API_SECRET: str

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
