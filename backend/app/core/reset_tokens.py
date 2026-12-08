
import hmac
import hashlib

from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

from app.core.config import settings


serializer = URLSafeTimedSerializer(
    settings.SECRET_KEY,
    salt="mydesk-password-reset"
)


def create_password_reset_token(user):
    password_fingerprint = hmac.new(
        settings.SECRET_KEY.encode(),
        user.hashed_password.encode(),
        hashlib.sha256
    ).hexdigest()

    return serializer.dumps({
        "user_id": user.id,
        "password_fingerprint": password_fingerprint
    })


def verify_password_reset_token(token, user):
    try:
        data = serializer.loads(token, max_age=900)

        if data["user_id"] != user.id:
            return False

        current_fingerprint = hmac.new(
            settings.SECRET_KEY.encode(),
            user.hashed_password.encode(),
            hashlib.sha256
        ).hexdigest()

        return hmac.compare_digest(
            data["password_fingerprint"],
            current_fingerprint
        )

    except (BadSignature, SignatureExpired, KeyError, TypeError):
        return False
    
def get_user_id_from_reset_token(token):
    try:
        data = serializer.loads(token, max_age=900)
        return data.get("user_id")
    except (BadSignature, SignatureExpired, KeyError, TypeError):
        return None