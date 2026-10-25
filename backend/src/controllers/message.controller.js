const fs = require("fs");
const path = require("path");
const db = require("../config/db");

const API_BASE_URL =
  process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

const ensureDirectory = (directoryPath) => {
  if (!fs.existsSync(directoryPath)) {
    fs.mkdirSync(directoryPath, { recursive: true });
  }
};

const sanitizeFileName = (fileName = "file") =>
  String(fileName)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 140);

const getExtensionFromMime = (mimeType = "") => {
  const mimeMap = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/pdf": ".pdf",
  };

  return mimeMap[mimeType] || "";
};

const parseBase64File = (file) => {
  const dataUrl = file?.dataUrl || file?.dataURL || file?.base64 || "";
  const match = String(dataUrl).match(/^data:(.+);base64,(.+)$/);

  if (!match) {
    throw new Error("Invalid file data. Please upload a valid image/file.");
  }

  const mimeType = file?.mimeType || file?.type || match[1];
  const buffer = Buffer.from(match[2], "base64");
  return { mimeType, buffer };
};

const checkRequestAccess = async (requestId, userId) => {
  const [requests] = await db.query(
    `SELECT id, client_id, company_id
     FROM project_requests
     WHERE id = ? AND (client_id = ? OR company_id = ?)
     LIMIT 1`,
    [requestId, userId, userId],
  );

  return requests[0] || null;
};

const groupAttachmentsWithMessages = (messages, attachments) => {
  const attachmentMap = attachments.reduce((map, attachment) => {
    if (!map[attachment.messageId]) map[attachment.messageId] = [];
    map[attachment.messageId].push(attachment);
    return map;
  }, {});

  return messages.map((message) => ({
    ...message,
    attachments: attachmentMap[message.id] || [],
  }));
};

const getRequestMessages = async (req, res) => {
  try {
    const { requestId } = req.params;
    const projectRequest = await checkRequestAccess(requestId, req.user.id);

    if (!projectRequest) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to these messages",
      });
    }

    const [messages] = await db.query(
      `SELECT
         m.id,
         m.request_id AS requestId,
         m.request_id AS approvalId,
         m.sender_id AS senderId,
         m.sender_role AS senderRole,
         m.message,
         m.created_at AS createdAt,
         u.full_name AS senderName
       FROM project_request_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.request_id = ?
       ORDER BY m.created_at ASC`,
      [requestId],
    );

    if (messages.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const messageIds = messages.map((message) => message.id);
    const [attachments] = await db.query(
      `SELECT
         id,
         message_id AS messageId,
         original_name AS originalName,
         file_url AS fileUrl,
         mime_type AS mimeType,
         file_size AS fileSize,
         uploaded_at AS uploadedAt
       FROM project_attachments
       WHERE attachment_type = 'message_attachment'
         AND message_id IN (?)
       ORDER BY uploaded_at ASC`,
      [messageIds],
    );

    const normalizedAttachments = attachments.map((attachment) => ({
      ...attachment,
      downloadUrl: `${API_BASE_URL}/api/messages/attachments/${attachment.id}/download`,
    }));

    return res.json({
      success: true,
      data: groupAttachmentsWithMessages(messages, normalizedAttachments),
    });
  } catch (error) {
    console.error("Get request messages error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load messages",
      error: error.message,
    });
  }
};

const sendRequestMessage = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { requestId } = req.params;
    const { message = "", attachments = [] } = req.body || {};

    if (!message.trim() && (!Array.isArray(attachments) || attachments.length === 0)) {
      return res.status(400).json({
        success: false,
        message: "Message or attachment is required",
      });
    }

    const projectRequest = await checkRequestAccess(requestId, req.user.id);

    if (!projectRequest) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this request",
      });
    }

    const senderRole =
      req.user.role === "construction_company" ? "construction_company" : "client";

    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO project_request_messages
       (request_id, sender_id, sender_role, message)
       VALUES (?, ?, ?, ?)`,
      [requestId, req.user.id, senderRole, message.trim() || null],
    );

    const messageId = result.insertId;
    const savedAttachments = [];

    if (Array.isArray(attachments) && attachments.length > 0) {
      const uploadDirectory = path.join(__dirname, "../../uploads/request-chat");
      ensureDirectory(uploadDirectory);

      for (const file of attachments) {
        const { mimeType, buffer } = parseBase64File(file);
        const originalName = sanitizeFileName(
          file?.originalName || file?.name || "attachment",
        );
        const extension = path.extname(originalName) || getExtensionFromMime(mimeType);
        const storedName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
        const absolutePath = path.join(uploadDirectory, storedName);
        const fileUrl = `${API_BASE_URL}/uploads/request-chat/${storedName}`;

        fs.writeFileSync(absolutePath, buffer);

        const [attachmentResult] = await connection.query(
          `INSERT INTO project_attachments
           (request_id, message_id, uploaded_by, attachment_type,
            original_name, stored_name, file_path, file_url, mime_type, file_size)
           VALUES (?, ?, ?, 'message_attachment', ?, ?, ?, ?, ?, ?)`,
          [
            requestId,
            messageId,
            req.user.id,
            originalName,
            storedName,
            absolutePath,
            fileUrl,
            mimeType,
            buffer.length,
          ],
        );

        savedAttachments.push({
          id: attachmentResult.insertId,
          messageId,
          originalName,
          fileUrl,
          downloadUrl: `${API_BASE_URL}/api/messages/attachments/${attachmentResult.insertId}/download`,
          mimeType,
          fileSize: buffer.length,
        });
      }
    }

    const [createdMessages] = await connection.query(
      `SELECT
         m.id,
         m.request_id AS requestId,
         m.request_id AS approvalId,
         m.sender_id AS senderId,
         m.sender_role AS senderRole,
         m.message,
         m.created_at AS createdAt,
         u.full_name AS senderName
       FROM project_request_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = ?
       LIMIT 1`,
      [messageId],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: { ...createdMessages[0], attachments: savedAttachments },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Send request message error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send message",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const downloadAttachment = async (req, res) => {
  try {
    const { attachmentId } = req.params;
    const [attachments] = await db.query(
      `SELECT
         a.id,
         a.original_name,
         a.file_path,
         a.request_id,
         pr.client_id,
         pr.company_id
       FROM project_attachments a
       JOIN project_requests pr ON pr.id = a.request_id
       WHERE a.id = ?
         AND a.attachment_type = 'message_attachment'
       LIMIT 1`,
      [attachmentId],
    );

    if (attachments.length === 0) {
      return res.status(404).json({ success: false, message: "Attachment not found" });
    }

    const attachment = attachments[0];

    if (![attachment.client_id, attachment.company_id].includes(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this attachment",
      });
    }

    if (!fs.existsSync(attachment.file_path)) {
      return res.status(404).json({
        success: false,
        message: "Attachment file is missing on server",
      });
    }

    await db.query(
      `UPDATE project_attachments
       SET download_count = download_count + 1
       WHERE id = ?`,
      [attachmentId],
    );

    return res.download(attachment.file_path, attachment.original_name);
  } catch (error) {
    console.error("Download attachment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to download attachment",
      error: error.message,
    });
  }
};

module.exports = {
  getRequestMessages,
  sendRequestMessage,
  downloadAttachment,
};
