"""Kitapp email sender (Google Cloud Function, 2nd gen).

Triggered by messages on the `email-jobs` Pub/Sub topic. The backend publishes
one JSON message per email:

    {"to": "...", "from": "...", "subject": "...", "html": "..."}

and this function delivers it over SMTP. When SMTP is not configured
(DRY_RUN=true or SMTP_HOST empty) the email is only logged, which is useful
for load tests and demos.
"""

import base64
import json
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage

import functions_framework
from cloudevents.http import CloudEvent

# force=True: functions-framework configures the root logger first, which would
# otherwise make basicConfig a no-op and drop INFO messages.
logging.basicConfig(level=logging.INFO, force=True)
log = logging.getLogger("email-sender")

SMTP_HOST = os.environ.get("SMTP_HOST", "")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "465"))
SMTP_USERNAME = os.environ.get("SMTP_USERNAME", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
DEFAULT_FROM = os.environ.get("EMAIL_FROM", SMTP_USERNAME)
DRY_RUN = os.environ.get("DRY_RUN", "false").lower() == "true" or not SMTP_HOST

REQUIRED_FIELDS = ("to", "subject", "html")


def parse_job(cloud_event: CloudEvent) -> dict:
    """Decode the Pub/Sub message carried by the CloudEvent."""
    data = cloud_event.data["message"]["data"]
    job = json.loads(base64.b64decode(data).decode("utf-8"))
    missing = [f for f in REQUIRED_FIELDS if not job.get(f)]
    if missing:
        raise ValueError(f"email job is missing fields: {missing}")
    return job


def build_message(job: dict) -> EmailMessage:
    msg = EmailMessage()
    msg["To"] = job["to"]
    msg["From"] = job.get("from") or DEFAULT_FROM
    msg["Subject"] = job["subject"]
    msg.set_content("This email requires an HTML-capable client.")
    msg.add_alternative(job["html"], subtype="html")
    return msg


def send(msg: EmailMessage) -> None:
    if SMTP_PORT == 465:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=ssl.create_default_context(), timeout=15) as smtp:
            smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
            smtp.send_message(msg)
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
            smtp.send_message(msg)


@functions_framework.cloud_event
def send_email(cloud_event: CloudEvent) -> None:
    try:
        job = parse_job(cloud_event)
    except (KeyError, ValueError, json.JSONDecodeError) as e:
        # Malformed messages are dropped (not retried): retrying cannot fix them.
        log.error("Dropping malformed email job: %s", e)
        return

    msg = build_message(job)
    if DRY_RUN:
        log.info("[dry-run] email to=%s subject=%r", job["to"], job["subject"])
        return

    # SMTP errors propagate so Pub/Sub can retry delivery.
    send(msg)
    log.info("Email sent to=%s subject=%r", job["to"], job["subject"])
