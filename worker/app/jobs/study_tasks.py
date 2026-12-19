import logging

from worker.app.agents.contracts import StudyInput
from worker.app.agents.study_agent import StudyAgentUnavailableError, generate_study_package
from worker.app.celery_app import celery_app
from worker.app.config import settings
from worker.app.services.email_notifier import send_study_package_ready_email


logger = logging.getLogger(__name__)


@celery_app.task(
    bind=True,
    name="study_agent.generate",
)
def process_study_package(self, payload: dict) -> dict:
    study_input = StudyInput.model_validate(payload)
    self.update_state(state="PROGRESS", meta={"progress": 35})
    try:
        result = generate_study_package(study_input)
    except StudyAgentUnavailableError as exc:
        raise self.retry(
            exc=exc,
            countdown=min(3600, settings.provider_retry_delay_seconds * 2 ** min(self.request.retries, 5)),
            max_retries=settings.provider_max_retries,
        ) from exc
    result_payload = result.to_dict()
    try:
        send_study_package_ready_email(title=study_input.title)
    except Exception:
        logger.exception("Completion email failed after the study package was generated.")
    return result_payload
