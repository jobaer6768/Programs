const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

// ---------------- Mongoose Connect ----------------
mongoose
  .connect(process.env.DB_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ---------------- Mongoose Schema ----------------
const imageSchema = new mongoose.Schema(
  {
    filename: String,
    url: String,
    uploadedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const Image = mongoose.model("Image", imageSchema);

// ---------------- Multer Setup ----------------
const uploadDir = path.join(__dirname, "images");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// ---------------- Routes ----------------

// Upload image
app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const imageUrl = `http://localhost:5000/images/${req.file.filename}`;

    // Save metadata to MongoDB
    const newImage = new Image({
      filename: req.file.filename,
      url: imageUrl,
    });
    await newImage.save();

    res.json({
      success: true,
      url: imageUrl,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({
      success: false,
      message: "Upload failed",
      error: err.message,
    });
  }
});

// Get all uploaded images metadata
app.get("/images", async (req, res) => {
  const images = await Image.find().sort({ uploadedAt: -1 });
  res.json(images);
});

// Serve images from local folder
app.use("/images", express.static(uploadDir));

// ---------------- Start Server ----------------
app.listen(5000, () => {
  console.log("🚀 Server running at http://localhost:5000");
});
