"""Explicit opt-in updates for a single recorded support question."""
import os
import smtplib
from email.message import EmailMessage


def enabled():
    return all(os.getenv(k) for k in ("SMTP_HOST","SMTP_USER","SMTP_PASSWORD","SMTP_FROM"))


def notify(address, question, resolution):
    if not enabled():
        raise RuntimeError("Email unavailable")
    message = EmailMessage()
    message["From"] = os.environ["SMTP_FROM"]
    message["To"] = address
    message["Subject"] = "An update on your boAt support question"
    message.set_content(f"Your question: {question}\n\nSupport team update: {resolution}")
    with smtplib.SMTP_SSL(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT","465")), timeout=10) as smtp:
        smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        smtp.send_message(message)
