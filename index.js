const express = require("express");
const path = require("path");

require("./db");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static
app.use(express.static(path.join(__dirname, "public")));

// Import routes
const dataRoutes = require("./routes/data");
const analysisRoutes = require("./routes/analysis");
const locationsRoutes = require("./routes/locations")

// API Routes
app.use("/api/data", dataRoutes);
app.use("/api/analysis", analysisRoutes);
app.use("/api/locations",locationsRoutes);

// Route động HTML
app.get("/:page", (req, res) => {
  const page = req.params.page;

  const filePath = path.join(__dirname, "public", `${page}.html`);

  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).send("Trang không tồn tại!");
    }
  });
});

// Route mặc định
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server chạy tại http://localhost:${PORT}`);
});