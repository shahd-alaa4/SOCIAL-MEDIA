import Mail from 'nodemailer/lib/mailer';
import { APPLICATION_NAME, EMAIL_PASS, EMAIL_USER } from '../../../config/config';
import nodemailer from "nodemailer";

export const sendEmail = async ({
  to, cc, bcc, subject, html, attachments = []
}: Mail.Options) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    }
  });

  const info = await transporter.sendMail({
    to,
    cc,
    bcc,
    subject,
    html,
    attachments,

    from: `"${APPLICATION_NAME}"<${EMAIL_USER}>`,

  });
  console.log("Message sent:", info.messageId);

}
