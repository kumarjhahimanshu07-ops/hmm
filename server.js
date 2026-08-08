const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const Database = require("better-sqlite3");

const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, "uploads");
const DB_PATH = path.join(__dirname, "documents.db");

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// ---------- Database ----------
const db = new Database(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    size INTEGER NOT NULL,
    uploaded_at TEXT NOT NULL
  )
`);

// ---------- Multer (PDF only, 20MB max) ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const id = uuidv4();
    req._generatedId = id;
    cb(null, `${id}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed"));
    }
    cb(null, true);
  },
});

const app = express();
app.use(express.static(path.join(__dirname, "public")));

// ---------- Routes ----------

// List all documents
app.get("/api/documents", (req, res) => {
  const rows = db
    .prepare("SELECT id, original_name, size, uploaded_at FROM documents ORDER BY uploaded_at DESC")
    .all();
  res.json(rows);
});

// Upload a PDF
app.post("/api/documents", (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "No file received" });

    const id = req._generatedId;
    const record = {
      id,
      original_name: req.file.originalname,
      stored_name: req.file.filename,
      size: req.file.size,
      uploaded_at: new Date().toISOString(),
    };
    db.prepare(
      "INSERT INTO documents (id, original_name, stored_name, size, uploaded_at) VALUES (@id, @original_name, @stored_name, @size, @uploaded_at)"
    ).run(record);

    res.status(201).json(record);
  });
});

// Open a PDF inline in the browser (this is the "click to view" endpoint)
app.get("/api/documents/:id/view", (req, res) => {
  const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
  if (!doc) return res.status(404).send("Document not found");

  const filePath = path.join(UPLOAD_DIR, doc.stored_name);
  if (!fs.existsSync(filePath)) return res.status(404).send("File missing on server");

  res.setHeader("Content-Type", "application/pdf");
  // "inline" tells Chrome to open the PDF in-tab instead of downloading it
  res.setHeader("Content-Disposition", `inline; filename="${doc.original_name}"`);
  fs.createReadStream(filePath).pipe(res);
});

// Delete a document
app.delete("/api/documents/:id", (req, res) => {
  const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
  if (!doc) return res.status(404).json({ error: "Not found" });

  const filePath = path.join(UPLOAD_DIR, doc.stored_name);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare("DELETE FROM documents WHERE id = ?").run(req.params.id);

  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`University document server running at http://localhost:${PORT}`);
});
