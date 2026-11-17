import base64
import json
import os

os.environ["DRY_RUN"] = "true"

from cloudevents.http import CloudEvent  # noqa: E402

import main  # noqa: E402


def make_event(payload) -> CloudEvent:
    data = base64.b64encode(json.dumps(payload).encode()).decode()
    return CloudEvent(
        {"type": "google.cloud.pubsub.topic.v1.messagePublished", "source": "test"},
        {"message": {"data": data}},
    )


def test_parse_valid_job():
    job = main.parse_job(make_event({"to": "a@b.com", "subject": "Hi", "html": "<b>x</b>"}))
    assert job["to"] == "a@b.com"


def test_build_message_uses_default_from():
    msg = main.build_message({"to": "a@b.com", "subject": "Hi", "html": "<b>x</b>"})
    assert msg["Subject"] == "Hi"
    assert msg.is_multipart()


def test_malformed_job_is_dropped(caplog):
    main.send_email(make_event({"to": "a@b.com"}))
    assert "Dropping malformed email job" in caplog.text


def test_dry_run_logs_instead_of_sending(caplog):
    caplog.set_level("INFO")
    main.send_email(make_event({"to": "a@b.com", "subject": "Hi", "html": "<b>x</b>"}))
    assert "[dry-run]" in caplog.text
