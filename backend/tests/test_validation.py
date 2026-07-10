from app.models.schemas import Locale
from app.validation.rules import message, validate_email, validate_plan_id


def test_validate_email_success():
    assert validate_email("alex@demo.local", Locale.EN) is None


def test_validate_email_required_japanese():
    assert validate_email("", Locale.JA) == "メールアドレスは必須です。"


def test_validate_email_invalid_english():
    assert validate_email("invalid-email", Locale.EN) == "A valid email address is required."


def test_validate_plan_id_failure_japanese():
    assert "pro_monthly" in validate_plan_id("starter_monthly", Locale.JA)


def test_message_fallback_to_english():
    assert message(Locale.EN, "plan.invalid") == "Invalid plan. Supported plan: pro_monthly."
