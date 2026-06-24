const express = require("express");
const router = express.Router();

const { db } = require("../db");

// =========================
// ESP GỬI DỮ LIỆU
// POST /api/data
// =========================
router.post("/", (req, res) => {

  const {
    local_name,
    turbidity,
    tds,
    ph,
    temperature
  } = req.body;

  if(
    !local_name ||
    turbidity == null ||
    tds == null ||
    ph == null ||
    temperature == null
  ){
    return res.status(400).json({
      success:false,
      error:"Thiếu dữ liệu"
    });
  }

  db.run(
    `INSERT INTO water_data
    (local_name,turbidity,tds,ph,temperature)
    VALUES(?,?,?,?,?)`,
    [
      local_name,
      turbidity,
      tds,
      ph,
      temperature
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
// LẤY DANH SÁCH ĐỊA ĐIỂM
// GET /api/data/locations
// =========================
router.get("/locations",(req,res)=>{

  db.all(
    `SELECT *
     FROM locations
     ORDER BY local_name`,
    [],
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

// =========================
// LẤY DỮ LIỆU 1 ĐỊA ĐIỂM
// GET /api/data/:local_name
// =========================
router.get("/:local_name",(req,res)=>{

  const local_name =
    req.params.local_name;

  db.all(
    `SELECT *
     FROM water_data
     WHERE local_name = ?
     ORDER BY created_at DESC
     LIMIT 20`,
    [local_name],
    (err,rows)=>{

      if(err){
        return res.status(500).json({
          success:false,
          error:err.message
        });
      }

      if(!rows.length){

        return res.json({
          current:{
            turbidity:0,
            tds:0,
            ph:0,
            temperature:0
          },

          labels:[],

          history:{
            turbidity:[],
            tds:[],
            ph:[],
            temperature:[]
          }
        });

      }

      const latest = rows[0];
      const historyRows =
        [...rows].reverse();

      res.json({

        current:{
          turbidity:latest.turbidity,
          tds:latest.tds,
          ph:latest.ph,
          temperature:latest.temperature
        },

        labels:historyRows.map(row=>
          new Date(row.created_at)
          .toLocaleTimeString("vi-VN")
        ),

        history:{
          turbidity:historyRows.map(r=>r.turbidity),
          tds:historyRows.map(r=>r.tds),
          ph:historyRows.map(r=>r.ph),
          temperature:historyRows.map(r=>r.temperature)
        }

      });

    }
  );

});

module.exports = router;