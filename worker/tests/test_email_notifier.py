from worker.app.services import email_notifier


def test_email_notification_is_disabled_without_recipient(monkeypatch):
    monkeypatch.setattr(email_notifier.settings, "notification_email_to", "")

    assert email_notifier.send_study_package_ready_email(title="Cloud Computing") is False


def test_email_notification_uses_authenticated_starttls_smtp(monkeypatch):
    calls = []

    class FakeSmtp:
        def __init__(self, host, port, timeout):
            calls.append(("connect", host, port, timeout))

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc_value, traceback):
            return False

        def starttls(self, *, context):
            calls.append(("starttls", context is not None))

        def login(self, username, password):
            calls.append(("login", username, password))

        def send_message(self, message):
            calls.append(("send", message["From"], message["To"], message["Subject"]))

    monkeypatch.setattr(email_notifier.settings, "notification_email_to", "bardhtahiri15@gmail.com")
    monkeypatch.setattr(email_notifier.settings, "smtp_host", "smtp.gmail.com")
    monkeypatch.setattr(email_notifier.settings, "smtp_port", 587)
    monkeypatch.setattr(email_notifier.settings, "smtp_username", "sender@gmail.com")
    monkeypatch.setattr(email_notifier.settings, "smtp_password", "app-password")
    monkeypatch.setattr(email_notifier.settings, "smtp_from_email", "sender@gmail.com")
    monkeypatch.setattr(email_notifier.settings, "smtp_use_starttls", True)
    monkeypatch.setattr(email_notifier.settings, "smtp_timeout_seconds", 20)
    monkeypatch.setattr(email_notifier.smtplib, "SMTP", FakeSmtp)

    sent = email_notifier.send_study_package_ready_email(title="  Cloud\nComputing  ")

    assert sent is True
    assert calls == [
        ("connect", "smtp.gmail.com", 587, 20),
        ("starttls", True),
        ("login", "sender@gmail.com", "app-password"),
        (
            "send",
            "sender@gmail.com",
            "bardhtahiri15@gmail.com",
            "Study package ready: Cloud Computing",
        ),
    ]
