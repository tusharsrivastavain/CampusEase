import { Resend } from "resend";
import { isEmailConfigured } from "@/lib/env";

export interface EmailResult {
  sent: boolean;
  configured: boolean;
  providerId?: string;
  reason?: string;
}

/**
 * Transactional email adapter using Resend.
 * Explicitly reports when email sending is NOT configured instead of faking delivery.
 */
export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailResult> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      configured: false,
      reason: "RESEND_API_KEY is not configured. Email was not dispatched.",
    };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.EMAIL_FROM || "CampusEase <noreply@campusease.example.com>";
    const result = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    if (result.error) {
      return { sent: false, configured: true, reason: result.error.message };
    }
    return { sent: true, configured: true, providerId: result.data?.id };
  } catch (err) {
    console.error("[EMAIL_ERROR]", err);
    return { sent: false, configured: true, reason: "Email provider request failed." };
  }
}
