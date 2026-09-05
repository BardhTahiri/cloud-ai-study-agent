import os

from dotenv import find_dotenv, load_dotenv


load_dotenv(find_dotenv())


def _env_bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


class WorkerSettings:
    app_name: str = os.getenv("AGENT_APP_NAME", "Cloud AI Study Agent Worker")
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    api_key: str = os.getenv("AGENT_API_KEY", "")
    result_expires_seconds: int = int(os.getenv("AGENT_RESULT_EXPIRES_SECONDS", "604800"))
    provider_retry_delay_seconds: int = max(
        1, int(os.getenv("AGENT_PROVIDER_RETRY_DELAY_SECONDS", "300"))
    )
    provider_max_retries: int = max(0, int(os.getenv("AGENT_PROVIDER_MAX_RETRIES", "288")))
    worker_concurrency: int = max(1, int(os.getenv("AGENT_WORKER_CONCURRENCY", "1")))
    notification_email_to: str = os.getenv("NOTIFICATION_EMAIL_TO", "").strip()
    smtp_host: str = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
    smtp_username: str = os.getenv("SMTP_USERNAME", "").strip()
    smtp_password: str = os.getenv("SMTP_PASSWORD", "")
    smtp_from_email: str = os.getenv("SMTP_FROM_EMAIL", "").strip()
    smtp_use_starttls: bool = _env_bool("SMTP_USE_STARTTLS", True)
    smtp_timeout_seconds: int = max(1, int(os.getenv("SMTP_TIMEOUT_SECONDS", "20")))


settings = WorkerSettings()
