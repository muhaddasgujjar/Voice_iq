import os
import smtplib
import textwrap
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


def _smtp_configured() -> bool:
    return bool(os.getenv("SMTP_EMAIL") and os.getenv("SMTP_PASSWORD"))


def _send(to: str, subject: str, html: str) -> None:
    sender = os.getenv("SMTP_EMAIL", "")
    password = os.getenv("SMTP_PASSWORD", "")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"VoiceIQ <{sender}>"
    msg["To"] = to
    msg.attach(MIMEText(html, "html", "utf-8"))

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(sender, password)
        server.sendmail(sender, to, msg.as_string())


def send_hot_lead_alert(
    owner_email: str,
    business_name: str,
    caller_name: str,
    interest: str,
    call_id: int,
    lead_score: int,
) -> None:
    if not _smtp_configured() or not owner_email:
        return
    try:
        subject = f"🔥 Hot Lead — {business_name}"
        display_name = caller_name or "Unknown caller"
        display_interest = interest[:200] if interest else "General inquiry"
        html = textwrap.dedent(f"""
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
          <div style="background:#065F46;padding:24px 32px;border-radius:12px 12px 0 0">
            <h1 style="color:#fff;margin:0;font-size:22px">🔥 Hot Lead Alert</h1>
            <p style="color:rgba(255,255,255,.8);margin:4px 0 0;font-size:14px">{business_name}</p>
          </div>
          <div style="background:#f9fafb;padding:24px 32px;border:1px solid #e5e7eb;border-top:none">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:110px">Caller</td>
                  <td style="padding:8px 0;font-weight:700;font-size:15px">{display_name}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Interest</td>
                  <td style="padding:8px 0;font-size:14px">{display_interest}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Lead Score</td>
                  <td style="padding:8px 0"><span style="background:#fff7ed;color:#c2410c;border:1px solid #fb923c;
                    border-radius:6px;padding:2px 10px;font-weight:700;font-size:13px">HOT {lead_score}</span></td></tr>
            </table>
            <p style="margin:20px 0 0;font-size:13px;color:#6b7280">
              Follow up within 2 hours for best conversion. View full transcript in your VoiceIQ dashboard.
            </p>
          </div>
          <div style="padding:14px 32px;font-size:11px;color:#9ca3af;text-align:center">
            VoiceIQ · Unsubscribe by removing your email from Business Settings
          </div>
        </div>
        """).strip()
        _send(owner_email, subject, html)
    except Exception:
        pass  # Never crash the call-save flow due to email failure


def send_contact_notification(
    admin_email: str,
    name: str,
    business: str,
    phone: str,
    email: str,
    message: str,
) -> None:
    if not _smtp_configured() or not admin_email:
        return
    try:
        subject = f"New VoiceIQ Lead: {name} — {business}"
        html = textwrap.dedent(f"""
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
          <div style="background:#065F46;padding:24px 32px;border-radius:12px 12px 0 0">
            <h1 style="color:#fff;margin:0;font-size:20px">New VoiceIQ Inquiry</h1>
          </div>
          <div style="background:#f9fafb;padding:24px 32px;border:1px solid #e5e7eb;border-top:none">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:6px 0;color:#6b7280;font-size:13px;width:100px">Name</td>
                  <td style="padding:6px 0;font-weight:700">{name}</td></tr>
              <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">Business</td>
                  <td style="padding:6px 0">{business or '—'}</td></tr>
              <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">Phone</td>
                  <td style="padding:6px 0">{phone or '—'}</td></tr>
              <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">Email</td>
                  <td style="padding:6px 0">{email or '—'}</td></tr>
              <tr><td style="padding:6px 0;color:#6b7280;font-size:13px;vertical-align:top">Message</td>
                  <td style="padding:6px 0">{message or '—'}</td></tr>
            </table>
            <a href="https://wa.me/92{''.join(filter(str.isdigit, phone))[1:] if phone else '3001234567'}?text=Hi+{name.replace(' ', '+')}%2C+I+saw+your+VoiceIQ+inquiry"
               style="display:inline-block;margin-top:20px;background:#25D366;color:#fff;padding:10px 20px;border-radius:8px;font-weight:700;text-decoration:none">
              Reply on WhatsApp →
            </a>
          </div>
        </div>
        """).strip()
        _send(admin_email, subject, html)
    except Exception:
        pass


def send_daily_digest(
    owner_email: str,
    business_name: str,
    total_calls: int,
    hot: int,
    warm: int,
    cold: int,
    top_leads: list[dict],
) -> None:
    if not _smtp_configured() or not owner_email or total_calls == 0:
        return
    try:
        subject = f"Daily Report — {business_name} ({total_calls} calls yesterday)"
        lead_rows = ""
        for lead in top_leads[:5]:
            label = lead.get("label", "")
            name  = lead.get("name") or "Unknown"
            score = lead.get("score", 0)
            color = "#c2410c" if label == "HOT" else "#15803d" if label == "WARM" else "#1d4ed8"
            lead_rows += f"""
              <tr>
                <td style="padding:7px 8px;font-size:14px">{name}</td>
                <td style="padding:7px 8px;text-align:center">
                  <span style="background:{'#fff7ed' if label=='HOT' else '#f0fdf4' if label=='WARM' else '#eff6ff'};
                    color:{color};border-radius:6px;padding:2px 9px;font-weight:700;font-size:12px">{label} {score}</span>
                </td>
              </tr>"""

        html = textwrap.dedent(f"""
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#111">
          <div style="background:#065F46;padding:24px 32px;border-radius:12px 12px 0 0">
            <h1 style="color:#fff;margin:0;font-size:20px">Yesterday's Call Report</h1>
            <p style="color:rgba(255,255,255,.75);margin:4px 0 0;font-size:14px">{business_name}</p>
          </div>
          <div style="background:#f9fafb;padding:24px 32px;border:1px solid #e5e7eb;border-top:none">
            <div style="display:flex;gap:16px;margin-bottom:24px;flex-wrap:wrap">
              <div style="flex:1;min-width:90px;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;text-align:center">
                <p style="font-size:28px;font-weight:800;color:#111;margin:0">{total_calls}</p>
                <p style="font-size:12px;color:#6b7280;margin:4px 0 0">Total Calls</p>
              </div>
              <div style="flex:1;min-width:90px;background:#fff7ed;border:1px solid #fb923c;border-radius:10px;padding:14px 16px;text-align:center">
                <p style="font-size:28px;font-weight:800;color:#c2410c;margin:0">{hot}</p>
                <p style="font-size:12px;color:#c2410c;margin:4px 0 0">HOT Leads</p>
              </div>
              <div style="flex:1;min-width:90px;background:#f0fdf4;border:1px solid #4ade80;border-radius:10px;padding:14px 16px;text-align:center">
                <p style="font-size:28px;font-weight:800;color:#15803d;margin:0">{warm}</p>
                <p style="font-size:12px;color:#15803d;margin:4px 0 0">WARM Leads</p>
              </div>
            </div>
            {f'<h3 style="font-size:14px;color:#374151;margin:0 0 12px">Top Leads to Follow Up</h3><table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden"><thead><tr><th style="padding:8px;text-align:left;font-size:12px;color:#6b7280;background:#f9fafb">Caller</th><th style="padding:8px;text-align:center;font-size:12px;color:#6b7280;background:#f9fafb">Score</th></tr></thead><tbody>{lead_rows}</tbody></table>' if top_leads else ''}
            <p style="font-size:13px;color:#6b7280;margin:20px 0 0">
              View full transcripts and lead details in your{' '}
              <a href="https://voiceiq.app/dashboard" style="color:#065F46;font-weight:700">VoiceIQ Dashboard</a>.
            </p>
          </div>
          <div style="padding:14px 32px;font-size:11px;color:#9ca3af;text-align:center">
            VoiceIQ Daily Report · Unsubscribe by removing your email from Business Settings
          </div>
        </div>
        """).strip()
        _send(owner_email, subject, html)
    except Exception:
        pass


def send_password_reset(to_email: str, reset_link: str, name: str) -> None:
    if not _smtp_configured():
        return
    try:
        subject = "Reset your VoiceIQ password"
        html = textwrap.dedent(f"""
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#111">
          <div style="background:#065F46;padding:24px 32px;border-radius:12px 12px 0 0">
            <h1 style="color:#fff;margin:0;font-size:20px">Reset Password</h1>
          </div>
          <div style="background:#f9fafb;padding:28px 32px;border:1px solid #e5e7eb;border-top:none">
            <p style="margin:0 0 16px">Hi {name},</p>
            <p style="margin:0 0 24px;color:#374151">
              Someone requested a password reset for your VoiceIQ account.
              Click the button below to set a new password. This link expires in 1 hour.
            </p>
            <a href="{reset_link}" style="display:inline-block;background:#065F46;color:#fff;
              padding:13px 28px;border-radius:8px;font-weight:700;font-size:15px;text-decoration:none">
              Reset Password →
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#6b7280">
              If you didn't request this, ignore this email — your password won't change.
            </p>
          </div>
          <div style="padding:14px 32px;font-size:11px;color:#9ca3af;text-align:center">
            VoiceIQ Security · This link expires in 1 hour
          </div>
        </div>
        """).strip()
        _send(to_email, subject, html)
    except Exception:
        pass
