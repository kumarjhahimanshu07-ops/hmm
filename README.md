# University Document Portal — Backend

A real backend for uploading PDFs and viewing them inline in the browser.

- **Server:** Node.js + Express
- **Database:** SQLite (via `better-sqlite3`) — file-based, no separate DB server to install
- **File storage:** PDFs saved to the local `uploads/` folder
- **Viewing:** clicking a document opens the actual PDF in a new Chrome tab (streamed with `Content-Disposition: inline`, so it opens instead of downloading)

## Setup

1. Make sure [Node.js](https://nodejs.org) (v18+) is installed.
2. Open a terminal in this folder and install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open your browser to:
   ```
   http://localhost:3000
   ```

## How it works

- `POST /api/documents` — upload a PDF (multipart form field named `file`)
- `GET /api/documents` — list all uploaded documents
- `GET /api/documents/:id/view` — streams the PDF back with the right headers so Chrome opens it inline
- `DELETE /api/documents/:id` — removes a document

Uploaded files live in `uploads/`, and their metadata (name, size, upload date) is stored in `documents.db` (created automatically on first run).

## For your presentation

If asked "is this frontend or backend," you can honestly say:
- The **frontend** is `public/index.html` (plain HTML/CSS/JS — no framework needed).
- The **backend** is `server.js` — a real Express API with a real SQLite database and real file storage on disk, independent of any browser or third-party platform.

## Notes / possible extensions

- Only PDFs are accepted (20 MB max) — change the `fileFilter` in `server.js` to allow other types.
- No authentication yet — anyone who can reach the server can upload/delete. For a production version, add login (e.g. `express-session` + a users table) so only faculty/admin accounts can upload.
- To deploy so classmates can access it online, host it on a service like Render, Railway, or a college server, then share the URL.
