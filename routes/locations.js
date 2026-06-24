// ============================================================
//  routes/locationRoutes.js
//  Gắn vào app.js:
//    app.use('/api/locations', require('./routes/locationRoutes'));
// ============================================================

const express = require("express");
const router  = express.Router();
const { db }  = require("../db");

// =========================
// LẤY DANH SÁCH ĐIỂM
// GET /api/locations
// =========================
router.get("/", (req, res) => {
  db.all(
    `SELECT id, local_name, latitude, longitude, created_at
     FROM locations
     ORDER BY created_at DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      res.json(rows);
    }
  );
});

// =========================
// THÊM ĐIỂM MỚI
// POST /api/locations
// Body: { local_name, latitude, longitude }
// =========================
router.post("/", (req, res) => {
  const { local_name, latitude, longitude } = req.body;

  if (!local_name || local_name.trim() === "") {
    return res.status(400).json({ success: false, error: "Tên điểm không được để trống" });
  }
  if (latitude == null || longitude == null || isNaN(latitude) || isNaN(longitude)) {
    return res.status(400).json({ success: false, error: "Toạ độ không hợp lệ" });
  }

  db.run(
    `INSERT INTO locations (local_name, latitude, longitude) VALUES (?, ?, ?)`,
    [local_name.trim(), latitude, longitude],
    function (err) {
      if (err) {
        if (err.message.includes("UNIQUE")) {
          return res.status(409).json({ success: false, error: "Tên điểm đã tồn tại" });
        }
        return res.status(500).json({ success: false, error: err.message });
      }
      res.json({ success: true, id: this.lastID });
    }
  );
});

// =========================
// XOÁ ĐIỂM
// DELETE /api/locations/:name
// (Cascade xoá water_data + ai_analysis nhờ FOREIGN KEY)
// =========================
router.delete("/:name", (req, res) => {
  // Bật foreign_keys để ON DELETE CASCADE hoạt động với SQLite
  db.run("PRAGMA foreign_keys = ON", (fkErr) => {
    if (fkErr) return res.status(500).json({ success: false, error: fkErr.message });

    db.run(
      `DELETE FROM locations WHERE local_name = ?`,
      [req.params.name],
      function (err) {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (this.changes === 0) {
          return res.status(404).json({ success: false, error: "Không tìm thấy điểm" });
        }
        res.json({ success: true, deleted: this.changes });
      }
    );
  });
});

// =========================
// CẬP NHẬT ĐIỂM (optional)
// PUT /api/locations/:name
// Body: { local_name?, latitude?, longitude? }
// =========================
router.put("/:name", (req, res) => {
  const { local_name, latitude, longitude } = req.body;
  const sets = [], vals = [];

  if (local_name  !== undefined) { sets.push("local_name = ?");  vals.push(local_name.trim()); }
  if (latitude    !== undefined) { sets.push("latitude = ?");    vals.push(latitude); }
  if (longitude   !== undefined) { sets.push("longitude = ?");   vals.push(longitude); }

  if (!sets.length) {
    return res.status(400).json({ success: false, error: "Không có trường nào được cập nhật" });
  }

  vals.push(req.params.name);

  db.run(
    `UPDATE locations SET ${sets.join(", ")} WHERE local_name = ?`,
    vals,
    function (err) {
      if (err) {
        if (err.message.includes("UNIQUE")) {
          return res.status(409).json({ success: false, error: "Tên điểm đã tồn tại" });
        }
        return res.status(500).json({ success: false, error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, error: "Không tìm thấy điểm" });
      }
      res.json({ success: true, updated: this.changes });
    }
  );
});

module.exports = router;