import re

from app.models.schemas import Locale

_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

_MESSAGES: dict[str, dict[str, str]] = {
    "en": {
        "email.required": "Email is required.",
        "email.invalid": "A valid email address is required.",
        "plan.invalid": "Invalid plan. Supported plan: pro_monthly.",
    },
    "ja": {
        "email.required": "メールアドレスは必須です。",
        "email.invalid": "有効なメールアドレスを入力してください。",
        "plan.invalid": "無効なプランです。利用可能なプラン: pro_monthly。",
    },
}


def message(locale: Locale, key: str) -> str:
    lang = locale.value if isinstance(locale, Locale) else str(locale)
    catalog = _MESSAGES.get(lang, _MESSAGES["en"])
    return catalog.get(key, _MESSAGES["en"].get(key, "Invalid value."))


def validate_email(email: str, locale: Locale) -> str | None:
    if not email.strip():
        return message(locale, "email.required")
    if not _EMAIL_PATTERN.match(email.strip()):
        return message(locale, "email.invalid")
    return None


def validate_plan_id(plan_id: str, locale: Locale) -> str | None:
    if plan_id != "pro_monthly":
        return message(locale, "plan.invalid")
    return None
