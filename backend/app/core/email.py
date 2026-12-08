
import resend

from app.core.config import settings


def send_password_reset_email(
    recipient_email: str,
    reset_token: str
):
    # Configure Resend API key
    resend.api_key = settings.RESEND_API_KEY

    # Generate password reset link
    reset_link = (
        f"{settings.FRONTEND_URL}/reset-password"
        f"?token={reset_token}"
    )

    # Plain-text email
    text_content = f"""
Hello,

We received a request to reset your MyDesk password.

Click the link below to reset your password:

{reset_link}

This link expires after 15 minutes.

If you did not request a password reset, ignore this email.

Regards,
MyDesk Team
"""

    # HTML email
    html_content = f"""
    <html>
        <body>
            <h2>MyDesk - Password Reset</h2>

            <p>Hello,</p>

            <p>
                We received a request to reset your MyDesk password.
            </p>

            <p>
                <a href="{reset_link}">
                    Reset My Password
                </a>
            </p>

            <p>This link expires after 15 minutes.</p>

            <p>
                If you did not request a password reset,
                ignore this email.
            </p>

            <p>
                Regards,<br>
                MyDesk Team
            </p>
        </body>
    </html>
    """

    # Resend email parameters
    params = {
        "from": settings.MAIL_FROM,
        "to": [recipient_email],
        "subject": "MyDesk - Password Reset",
        "text": text_content,
        "html": html_content,
    }

    # Send email using Resend
    return resend.Emails.send(params)