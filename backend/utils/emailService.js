import nodemailer from "nodemailer";

let cachedEtherealTransporter = null;

const getEtherealTransporter = async () => {
  if (cachedEtherealTransporter) return cachedEtherealTransporter;
  const testAccount = await nodemailer.createTestAccount();
  cachedEtherealTransporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  return cachedEtherealTransporter;
};

/**
 * Sends transactional email using the first configured free email API/provider:
 * 1) Resend Free API (RESEND_API_KEY)
 * 2) Brevo Free API (BREVO_API_KEY)
 * 3) Free SMTP via Nodemailer (SMTP_USER + SMTP_PASS, e.g. Gmail App Password)
 * 4) Zero-config Ethereal Free SMTP Test Inbox (returns clickable previewUrl)
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to) return { sent: false, provider: "none", error: "Missing recipient" };

  // 1. Resend Free Tier API (3,000 emails/month)
  if (process.env.RESEND_API_KEY) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "PT Clinic <onboarding@resend.dev>",
          to: [to],
          subject,
          html,
          text,
        }),
      });
      const data = await resp.json();
      if (resp.ok) {
        return { sent: true, provider: "resend", id: data.id };
      }
      console.warn("Resend failed, trying next provider:", data);
    } catch (err) {
      console.warn("Resend error:", err.message);
    }
  }

  // 2. Brevo Free Tier API (300 emails/day)
  if (process.env.BREVO_API_KEY) {
    try {
      const senderEmail = process.env.EMAIL_FROM_ADDRESS || "noreply@ptclinic.health";
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: { name: "PT Clinic", email: senderEmail },
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      const data = await resp.json();
      if (resp.ok) {
        return { sent: true, provider: "brevo", id: data.messageId };
      }
      console.warn("Brevo failed, trying next provider:", data);
    } catch (err) {
      console.warn("Brevo error:", err.message);
    }
  }

  // 3. Free SMTP (Gmail / Brevo / Custom SMTP) via Nodemailer
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      const info = await transporter.sendMail({
        from: process.env.EMAIL_FROM || `"PT Clinic" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text,
        html,
      });
      return { sent: true, provider: "smtp", messageId: info.messageId };
    } catch (err) {
      console.warn("SMTP failed, falling back to Ethereal:", err.message);
    }
  }

  // 4. Zero-config Ethereal Free Test Email API
  try {
    const transporter = await getEtherealTransporter();
    const info = await transporter.sendMail({
      from: '"PT Clinic" <no-reply@ptclinic.health>',
      to,
      subject,
      text,
      html,
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);
    return {
      sent: true,
      provider: "ethereal",
      messageId: info.messageId,
      previewUrl,
    };
  } catch (err) {
    console.error("Email fallback error:", err.message);
    return { sent: false, provider: "none", error: err.message };
  }
};

export const sendOtpEmail = async ({ email, name, otp }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
      <h2 style="color: #0F766E; margin-top: 0;">PT Clinic Verification Code</h2>
      <p style="color: #334155;">Hello ${name || "Patient"},</p>
      <p style="color: #334155;">Use this one-time verification code to sign in to your PT Clinic Patient Portal:</p>
      <div style="background: #F0FDFA; border: 1px solid #99F6E4; padding: 16px; border-radius: 12px; text-align: center; margin: 20px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0F172A;">${otp}</span>
      </div>
      <p style="color: #64748B; font-size: 12px;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
    </div>
  `;
  return sendEmail({
    to: email,
    subject: `${otp} is your PT Clinic login code`,
    text: `Your PT Clinic verification code is ${otp}. It expires in 10 minutes.`,
    html,
  });
};
