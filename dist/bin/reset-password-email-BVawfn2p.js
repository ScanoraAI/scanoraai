import { b4 as sendEmail } from "../server.bundle.mjs";
import "tty";
import "util";
import "path";
import "buffer";
import "string_decoder";
import "node:zlib";
import "node:events";
import "url";
import "node:path";
import "node:fs";
import "node:http";
import "crypto";
import "fs";
import "node:querystring";
import "node:buffer";
import "node:net";
import "stream";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "node:fs/promises";
import "node:os";
import "os";
import "http";
import "https";
import "assert";
import "http2";
async function sendResetPasswordEmail({
  email,
  resetUrl
}) {
  await sendEmail({
    to: email,
    replyTo: "admin@scanoraai.com",
    subject: "Reset your ScanoraAI password",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
        <div style="margin-bottom:24px">
          <span style="font-size:22px;font-weight:700;background:linear-gradient(135deg,#6366f1,#a763f1);-webkit-background-clip:text;-webkit-text-fill-color:transparent">ScanoraAI</span>
        </div>
        <h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">Reset your password</h1>
        <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">
          We received a request to reset the password for your ScanoraAI account. Click the button below to choose a new password.
        </p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">
          Reset password →
        </a>
        <p style="font-size:14px;line-height:1.6;color:#94a3b8;margin-top:24px">
          This link expires in <strong style="color:#e2e8f0">1 hour</strong>. If you didn't request a password reset, you can safely ignore this email.
        </p>
        <p style="font-size:12px;color:#475569;margin-top:32px">
          ScanoraAI · scanoraai.com
        </p>
      </div>
    `,
    text: `Reset your ScanoraAI password

Click this link to reset your password (expires in 1 hour):
${resetUrl}

If you didn't request this, ignore this email.`
  });
}
export {
  sendResetPasswordEmail
};
