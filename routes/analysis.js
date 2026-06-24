const express = require("express");
const router = express.Router();

const { db } = require("../db");

// =========================
// LƯU PHÂN TÍCH AI
// POST /api/analysis
// =========================
router.post("/", (req,res)=>{

  const {
    local_name,
    analysis
  } = req.body;

  if(!local_name || !analysis){
    return res.status(400).json({
      success:false,
      error:"Thiếu dữ liệu"
    });
  }

  db.run(
    `INSERT INTO ai_analysis
    (local_name,analysis)
    VALUES(?,?)`,
    [
      local_name,
      analysis
    ],
    function(err){

      if(err){
        return res.status(500).json({
          success:false,
          error:err.message
        });
      }

      res.json({
        success:true,
        id:this.lastID
      });

    }
  );

});

// =========================
// PHÂN TÍCH MỚI NHẤT
// GET /api/analysis/latest/:local_name
// =========================
router.get("/latest/:local_name",(req,res)=>{

  const local_name =
    req.params.local_name;

  db.get(
    `SELECT *
     FROM ai_analysis
     WHERE local_name = ?
     ORDER BY created_at DESC
     LIMIT 1`,
    [local_name],
    (err,row)=>{

      if(err){
        return res.status(500).json({
          success:false,
          error:err.message
        });
      }

      if(!row){
        return res.json({
          success:true,
          analysis:"Chưa có dữ liệu phân tích."
        });
      }

      res.json({
        success:true,
        local_name:row.local_name,
        analysis:row.analysis,
        created_at:row.created_at
      });

    }
  );

});

// =========================
// LỊCH SỬ PHÂN TÍCH
// GET /api/analysis/:local_name
// =========================
router.get("/:local_name",(req,res)=>{

  const local_name =
    req.params.local_name;

  db.all(
    `SELECT *
     FROM ai_analysis
     WHERE local_name = ?
     ORDER BY created_at DESC`,
    [local_name],
    (err,rows)=>{

      if(err){
        return res.status(500).json({
          success:false,
          error:err.message
        });
      }

      res.json(rows);

    }
  );

});

module.exports = router;