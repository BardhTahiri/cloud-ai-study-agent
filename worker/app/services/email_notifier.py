from __future__ import annotations

import logging
import smtplib
import ssl
from email.message import EmailMessage

from worker.app.config import settings


logger = logging.getLogger(__name__)


def send_study_package_ready_email(*, title: str) -> bool:
    recipient = settings.notification_email_to
    if not recipient:
        return False

    sender = settings.smtp_from_email or settings.smtp_username
    if not settings.smtp_host or not sender:
        logger.warning("Email notification skipped because SMTP_HOST or SMTP_FROM_EMAIL is missing.")
        return False

    safe_title = " ".join(title.split())[:120] or "Study package"
    message = EmailMessage()
    message["Subject"] = f"Study package ready: {safe_title}"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(
        f'Your study package "{safe_title}" is ready.\n\n'
        "Open the Cloud AI Study Agent application to view the summary, quiz, study plan, "
        "and selected PDF figures.\n\n"
        "This is an automated notification from your cloud study worker."
    )

    try:
        with smtplib.SMTP(
            settings.smtp_host,
            settings.smtp_port,
            timeout=settings.smtp_timeout_seconds,
        ) as smtp:
            if settings.smtp_use_starttls:
                smtp.starttls(context=ssl.create_default_context())
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(message)
    except Exception:
        logger.exception("Could not send the study-package completion email.")
        return False

    logger.info("Study-package completion email sent to %s.", recipient)
    return True
