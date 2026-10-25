const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const testRoutes = require("./routes/test.routes");
const authRoutes = require("./routes/auth.routes");
const contactRoutes = require("./routes/contact.routes");
const projectRequestRoutes = require("./routes/projectRequest.routes");
const messageRoutes = require("./routes/message.routes");
const paymentRoutes = require("./routes/payment.routes");
const supervisorRoutes = require("./routes/supervisor.routes");
const supplierRoutes = require("./routes/supplier.routes");
const adminRoutes = require("./routes/admin.routes");
const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

app.use("/api", (req, res, next) => {
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
    "Surrogate-Control": "no-store",
  });
  next();
});

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SiteVision backend API is running",
  });
});

app.use("/api/test", testRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/project-requests", projectRequestRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/supervisors", supervisorRoutes);
app.use("/api/supplier", supplierRoutes);
app.use("/api/admin", adminRoutes);

// Rating route must be BEFORE the 404 handler
app.post('/api/projects/:id/rating', require('./middleware/auth.middleware').protect, async (req, res) => {
  try {
    const { rating, review } = req.body;
    const pool = require('./config/db');
    await pool.query(
      `UPDATE projects 
       SET rating = ?, client_review = ?, status = 'completed', updated_at = NOW() 
       WHERE id = ?`,
      [Number(rating), review || '', req.params.id]
    );
    res.json({ success: true, message: 'Rating saved successfully!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 404 handler must be at the very bottom
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SiteVision backend running on port ${PORT}`);
});