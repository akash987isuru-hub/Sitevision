const express = require("express");
const mysql = require("mysql2/promise");
const nodemailer = require("nodemailer");
require("dotenv").config();

const router = express.Router();

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "construction_db",
});

const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || "sitevision.project@gmail.com";

const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

// Public contact form submit
router.post("/", async (req, res) => {
  try {
    const {
      fullName,
      email,
      subject,
      message,
      recipientRole = "admin",
      recipientUserId = null,
    } = req.body || {};

    const cleanFullName = String(fullName || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanSubject = String(subject || "").trim();
    const cleanMessage = String(message || "").trim();

    if (!cleanFullName || !cleanEmail || !cleanSubject || !cleanMessage) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, subject and message are required",
      });
    }

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const allowedRoles = [
      "admin",
      "construction_company",
      "supplier",
      "general",
    ];

    if (!allowedRoles.includes(recipientRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipient role",
      });
    }

    // 1. Keep the inquiry in SiteVision database.
    const [result] = await db.query(
      `INSERT INTO contact_inquiries
       (sender_name, sender_email, recipient_role, recipient_user_id, subject, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        cleanFullName,
        cleanEmail,
        recipientRole,
        recipientUserId || null,
        cleanSubject,
        cleanMessage,
      ],
    );

    // 2. Send the same inquiry to the official SiteVision/Admin Gmail account.
    try {
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        throw new Error(
          "SMTP_USER or SMTP_PASS is missing from the backend .env file",
        );
      }

      await mailTransporter.sendMail({
        from: `"SiteVision Contact" <${process.env.SMTP_USER}>`,
        to: ADMIN_EMAIL,
        replyTo: cleanEmail,
        subject: `[SiteVision Contact] ${cleanSubject}`,
        text: [
          "New SiteVision contact inquiry",
          "",
          `Inquiry ID: ${result.insertId}`,
          `Name: ${cleanFullName}`,
          `Email: ${cleanEmail}`,
          `Subject: ${cleanSubject}`,
          "",
          "Message:",
          cleanMessage,
          "",
          "Reply to this email to respond directly to the visitor.",
        ].join("\n"),
      });
    } catch (mailError) {
      console.error("Contact email delivery error:", mailError);

      return res.status(502).json({
        success: false,
        message:
          "Your message was saved in SiteVision, but the email could not be delivered to the administrator.",
        data: {
          id: result.insertId,
          emailSent: false,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: {
        id: result.insertId,
        fullName: cleanFullName,
        email: cleanEmail,
        recipientRole,
        recipientUserId,
        subject: cleanSubject,
        message: cleanMessage,
        emailSent: true,
      },
    });
  } catch (error) {
    console.error("Contact inquiry error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message",
      error: error.message,
    });
  }
});

// Admin dashboard - get all messages
router.get("/", async (req, res) => {
  try {
    const [messages] = await db.query(
      `SELECT
        id,
        sender_user_id AS senderUserId,
        sender_name AS fullName,
        sender_email AS email,
        recipient_role AS recipientRole,
        recipient_user_id AS recipientUserId,
        subject,
        message,
        status,
        created_at AS createdAt,
        updated_at AS updatedAt
       FROM contact_inquiries
       ORDER BY created_at DESC`,
    );

    return res.json({
      success: true,
      message: "Contact inquiries fetched successfully",
      data: messages,
    });
  } catch (error) {
    console.error("Fetch contact inquiries error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch contact inquiries",
      error: error.message,
    });
  }
});

module.exports = router;
