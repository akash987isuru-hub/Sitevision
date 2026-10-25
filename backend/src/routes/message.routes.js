const express = require("express");
const {
  getRequestMessages,
  sendRequestMessage,
  downloadAttachment,
} = require("../controllers/message.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/request/:requestId", protect, getRequestMessages);
router.post("/request/:requestId", protect, sendRequestMessage);
router.get("/attachments/:attachmentId/download", protect, downloadAttachment);

module.exports = router;
