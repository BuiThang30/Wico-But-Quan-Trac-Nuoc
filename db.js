const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./database.db");

db.serialize(() => {
  // LOCATIONS
  db.run(`
    CREATE TABLE IF NOT EXISTS locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      local_name TEXT UNIQUE NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // WATER DATA
  db.run(`
    CREATE TABLE IF NOT EXISTS water_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      local_name TEXT NOT NULL,

      turbidity REAL,
      tds REAL,
      ph REAL,
      temperature REAL,

      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (local_name)
      REFERENCES locations(local_name)
      ON DELETE CASCADE
      ON UPDATE CASCADE
    )
  `);

  // AI ANALYSIS
  db.run(`
    CREATE TABLE IF NOT EXISTS ai_analysis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      water_data_id INTEGER NOT NULL,
      analysis TEXT NOT NULL,

      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (water_data_id)
      REFERENCES water_data(id)
      ON DELETE CASCADE
    )
  `);

});

module.exports = { db };