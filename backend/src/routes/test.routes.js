const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "SiteVision backend is running",
  });
});

router.get("/db-test", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT 1 + 1 AS result");

    res.json({
      success: true,
      message: "Database connected successfully",
      data: rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
    });
  }
});

module.exports = router;
