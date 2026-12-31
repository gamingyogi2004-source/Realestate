import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter = null;

function getTransporter() {
  if (!config.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
  }
  return transporter;
}

export async function sendPasswordResetEmail(to, resetUrl) {
  const t = getTransporter();
  if (!t) return false;
  await t.sendMail({
    from: config.smtp.from,
    to,
    subject: 'Reset your Aurelia Estates password',
    text: `We received a request to reset your password. This link expires in 30 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<div style="font-family:Georgia,serif;max-width:520px;margin:auto;padding:32px;color:#161513">
      <h1 style="font-size:26px;font-weight:400">Aurelia Estates</h1>
      <p style="line-height:1.6;color:#555">We received a request to reset your password. This link expires in 30 minutes.</p>
      <p><a href="${resetUrl}" style="display:inline-block;background:#161513;color:#fff;padding:12px 24px;text-decoration:none">Reset password</a></p>
      <p style="font-size:12px;color:#888">If you did not request this, you can safely ignore this email.</p>
    </div>`,
  });
  return true;
}
