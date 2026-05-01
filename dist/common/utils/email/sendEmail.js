"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = void 0;
const config_1 = require("../../../config/config");
const nodemailer_1 = __importDefault(require("nodemailer"));
const sendEmail = async ({ to, cc, bcc, subject, html, attachments = [] }) => {
    const transporter = nodemailer_1.default.createTransport({
        service: "gmail",
        auth: {
            user: config_1.EMAIL_USER,
            pass: config_1.EMAIL_PASS
        }
    });
    const info = await transporter.sendMail({
        to,
        cc,
        bcc,
        subject,
        html,
        attachments,
        from: `"${config_1.APPLICATION_NAME}"<${config_1.EMAIL_USER}>`,
    });
    console.log("Message sent:", info.messageId);
};
exports.sendEmail = sendEmail;
