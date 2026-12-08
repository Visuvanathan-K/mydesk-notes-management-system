
import smtplib
from email.message import EmailMessage

from app.core.config import settings


def send_password_reset_email(
    recipient_email: str,
    reset_token: str
):
    reset_link = (
        f"{settings.FRONTEND_URL}/reset-password"
        f"?token={reset_token}"
    )

    message = EmailMessage()

    message["Subject"] = "MyDesk - Password Reset"
    message["From"] = settings.MAIL_FROM
    message["To"] = recipient_email

    message.set_content(
        f"""
Hello,

We received a request to reset your MyDesk password.

Click the link below to reset your password:

{reset_link}

This link expires after 15 minutes.

If you did not request a password reset, ignore this email.

Regards,
MyDesk Team
"""
    )

    with smtplib.SMTP(
        settings.SMTP_HOST,
        settings.SMTP_PORT
    ) as server:

        server.starttls()

        server.login(
            settings.SMTP_USER,
            settings.SMTP_PASSWORD
        )

        server.send_message(message)
