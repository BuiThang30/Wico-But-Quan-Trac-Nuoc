// =========================
// HOME — script.js
// =========================
let map;
let miniMap;
let miniTempMarker;
let chart;
let waterData        = null;
let selectedLocation = null;
let markers          = [];
let locations        = [];

document.addEventListener("DOMContentLoaded", init);

async function init() {
  initMap();
  bindEvents();
  await loadLocations();

  setInterval(() => {
    if (selectedLocation) loadData(selectedLocation);
  }, 30000);
}

// =========================
// MAP CHÍNH
// =========================
function initMap() {
  map = L.map("map").setView([21.59, 105.84], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap"
  }).addTo(map);

  // FIX QUAN TRỌNG: Leaflet cần invalidateSize sau khi container render xong
  setTimeout(() => map.invalidateSize(), 150);
}

function buildDropIcon(color) {
  color = color || "#0d6efd";
  return L.divIcon({
    className: "",
    iconSize:   [34, 44],
    iconAnchor: [17, 44],
    popupAnchor:[0, -46],
    html: `
      <div style="position:relative;width:34px;height:44px">
        <div style="
          position:absolute;top:8px;left:50%;transform:translateX(-50%);
          width:28px;height:28px;border-radius:50%;
          background:${color};opacity:0.2;
          animation:wdp 2.2s ease-in-out infinite;
        "></div>
        <svg viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg"
             style="position:relative;z-index:1;width:34px;height:44px">
          <path d="M17,2 C10,13 3,19 3,26 A14,14 0 0,0 31,26 C31,19 24,13 17,2 Z"
            fill="${color}" stroke="rgba(0,0,0,0.12)" stroke-width="1"/>
          <circle cx="17" cy="25" r="5" fill="white" opacity="0.65"/>
        </svg>
      </div>
      <style>
        @keyframes wdp {
          0%,100%{transform:translateX(-50%) scale(1);opacity:.2}
          50%{transform:translateX(-50%) scale(2.3);opacity:0}
        }
      </style>`
  });
}

// =========================
// LOAD LOCATIONS
// =========================
async function loadLocations() {
  try {
    const res = await fetch("/api/locations");
    locations  = await res.json();
    updateMap(locations);
    renderLocList();
  } catch (err) {
    console.error("loadLocations:", err);
  }
}

function updateMap(locs) {
  markers.forEach(m => map.removeLayer(m));
  markers = [];

  locs.forEach(loc => {
    const marker = L.marker([loc.latitude, loc.longitude], { icon: buildDropIcon() })
      .addTo(map)
      .bindPopup(`
        <b style="font-size:13px">${escHtml(loc.local_name)}</b><br>
        <span style="font-size:11px;color:#666;font-family:monospace">
          ${(+loc.latitude).toFixed(4)}°N, ${(+loc.longitude).toFixed(4)}°E
        </span>`);

    marker.on("click", () => {
      selectLocation(loc.local_name);
    });

    markers.push(marker);
  });

  if (locs.length && !selectedLocation) {
    const first = locs[0];
    map.setView([first.latitude, first.longitude], 12);
    selectLocation(first.local_name);
  }
}

function selectLocation(name) {
  selectedLocation = name;
  document.getElementById("header-location").textContent = name;
  loadData(name);

  document.querySelectorAll(".loc-item").forEach(el => el.classList.remove("active"));
  const el = document.querySelector(`.loc-item[data-name="${CSS.escape(name)}"]`);
  if (el) {
    el.classList.add("active");
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const loc = locations.find(l => l.local_name === name);
  if (loc) map.flyTo([loc.latitude, loc.longitude], 13, { duration: 1 });
}

// =========================
// LOAD DATA
// =========================
async function loadData(local_name) {
  try {
    const res = await fetch(`/api/data/${encodeURIComponent(local_name)}`);
    waterData  = await res.json();
  } catch (err) {
    waterData = emptyData();
    console.error("loadData:", err);
  }
  updateDashboard();
}

function emptyData() {
  return {
    current: { turbidity: null, tds: null, ph: null, temperature: null },
    labels: [],
    history: { turbidity: [], tds: [], ph: [], temperature: [] }
  };
}

function updateDashboard() {
  const c = waterData.current;
  const fmt = (v, unit) => (v == null) ? "--" : v + unit;
  document.getElementById("turbidity").innerText   = fmt(c.turbidity, " NTU");
  document.getElementById("tds").innerText          = fmt(c.tds, " ppm");
  document.getElementById("ph").innerText           = c.ph ?? "--";
  document.getElementById("temperature").innerText  = fmt(c.temperature, " °C");
}

// =========================
// EVENTS
// =========================
function bindEvents() {
  document.querySelectorAll(".sensor-card").forEach(card => {
    card.addEventListener("click", () => showChart(card.dataset.sensor));
  });

  document.getElementById("openAI").addEventListener("click", loadAnalysis);

  document.getElementById("closeChart").onclick = () => {
    document.getElementById("chartModal").style.display = "none";
  };
  document.getElementById("closeAnalysis").onclick = () => {
    document.getElementById("analysisModal").style.display = "none";
  };
}

function closeModal(id, e) {
  if (e && e.target !== document.getElementById(id)) return;
  document.getElementById(id).style.display = "none";
}

// =========================
// PICKER
// =========================
function openPicker() {
  document.getElementById("pickerModal").style.display = "flex";
  renderLocList();
  // Init mini map sau khi modal visible
  setTimeout(initMiniMap, 100);
}

function closePicker(e) {
  if (e && e.target !== document.getElementById("pickerModal")) return;
  document.getElementById("pickerModal").style.display = "none";
}

function initMiniMap() {
  if (miniMap) {
    miniMap.invalidateSize();
    return;
  }
  miniMap = L.map("mini-map", { zoomControl: true, attributionControl: false })
    .setView([21.59, 105.84], 10);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18
  }).addTo(miniMap);

  miniMap.on("click", function (e) {
    const lat = +e.latlng.lat.toFixed(6);
    const lng = +e.latlng.lng.toFixed(6);
    document.getElementById("add-lat").value = lat;
    document.getElementById("add-lng").value = lng;

    if (miniTempMarker) miniMap.removeLayer(miniTempMarker);
    miniTempMarker = L.marker([lat, lng], { icon: buildDropIcon("#198754") })
      .addTo(miniMap)
      .bindPopup(`📍 ${lat}, ${lng}`)
      .openPopup();
  });
}

function renderLocList() {
  const el = document.getElementById("loc-list");

  if (!locations.length) {
    el.innerHTML = `<p class="loading">Chưa có điểm nào. Thêm điểm đầu tiên bên trái ↙</p>`;
    return;
  }

  el.innerHTML = locations.map(loc => `
    <div class="loc-item ${selectedLocation === loc.local_name ? "active" : ""}"
         data-name="${escHtml(loc.local_name)}">
      <svg class="loc-drop" viewBox="0 0 26 32" fill="none">
        <path d="M13,2 C8,10 2,15 2,20 A11,11 0 0,0 24,20 C24,15 18,10 13,2 Z"
          fill="#0d6efd" stroke="#0a58ca" stroke-width="0.8"/>
        <circle cx="13" cy="19" r="4" fill="white" opacity="0.7"/>
      </svg>
      <div class="loc-info">
        <div class="loc-name">${escHtml(loc.local_name)}</div>
        <div class="loc-coord">${(+loc.latitude).toFixed(4)}°N &nbsp;${(+loc.longitude).toFixed(4)}°E</div>
        ${loc.created_at ? `<div class="loc-date">${fmtDate(loc.created_at)}</div>` : ""}
      </div>
      <button class="btn-select" onclick="pickLocation('${escJs(loc.local_name)}')">Chọn</button>
      <button class="btn-del-loc" onclick="deleteLocation('${escJs(loc.local_name)}')" title="Xoá điểm này">🗑</button>
    </div>`).join("");
}

function pickLocation(name) {
  selectLocation(name);
  document.getElementById("pickerModal").style.display = "none";
}

// =========================
// THÊM ĐIỂM MỚI
// =========================
async function addLocation() {
  const name = document.getElementById("add-name").value.trim();
  const lat  = parseFloat(document.getElementById("add-lat").value);
  const lng  = parseFloat(document.getElementById("add-lng").value);

  if (!name)                    { setAddMsg("Vui lòng nhập tên điểm!", "err"); return; }
  if (isNaN(lat)||isNaN(lng))   { setAddMsg("Toạ độ không hợp lệ", "err"); return; }
  if (lat < -90 || lat > 90)    { setAddMsg("Vĩ độ từ -90 đến 90", "err"); return; }
  if (lng < -180 || lng > 180)  { setAddMsg("Kinh độ từ -180 đến 180", "err"); return; }

  try {
    const res  = await fetch("/api/locations", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ local_name: name, latitude: lat, longitude: lng })
    });
    const data = await res.json();

    if (data.success) {
      setAddMsg("✓ Đã thêm: " + name, "ok");
      document.getElementById("add-name").value = "";
      document.getElementById("add-lat").value  = "";
      document.getElementById("add-lng").value  = "";
      if (miniTempMarker) { miniMap.removeLayer(miniTempMarker); miniTempMarker = null; }

      await loadLocations();
      selectLocation(name);
    } else {
      setAddMsg(data.error || "Lỗi server", "err");
    }
  } catch (e) {
    setAddMsg("Không thể kết nối server", "err");
  }
}

// =========================
// XOÁ ĐIỂM
// =========================
async function deleteLocation(name) {
  if (!confirm(`Xoá điểm "${name}"?\nToàn bộ dữ liệu nước liên quan sẽ bị xoá.`)) return;

  try {
    const res  = await fetch(`/api/locations/${encodeURIComponent(name)}`, { method: "DELETE" });
    const data = await res.json();

    if (data.success || data.deleted > 0) {
      if (selectedLocation === name) {
        selectedLocation = null;
        document.getElementById("header-location").textContent = "Chọn điểm đo";
        waterData = emptyData();
        updateDashboard();
      }
      await loadLocations();
    } else {
      alert(data.error || "Xoá thất bại");
    }
  } catch (e) {
    alert("Không thể kết nối server");
  }
}

// =========================
// CHART — hiện kể cả không có data
// =========================
function showChart(sensor) {
  const modal = document.getElementById("chartModal");
  modal.style.display = "flex";

  const titles = {
    turbidity:   "Biểu đồ độ đục (NTU)",
    tds:         "Biểu đồ TDS (ppm)",
    ph:          "Biểu đồ pH",
    temperature: "Biểu đồ nhiệt độ nước (°C)"
  };

  document.getElementById("chartTitle").innerText = titles[sensor];

  if (chart) chart.destroy();

  const hasData = waterData?.labels?.length > 0;
  const labels  = hasData ? waterData.labels : ["Chưa có dữ liệu"];
  const data    = hasData ? waterData.history[sensor] : [0];

  chart = new Chart(document.getElementById("sensorChart"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        label:           titles[sensor],
        data,
        borderColor:     "#0d6efd",
        backgroundColor: "rgba(13,110,253,.08)",
        borderWidth:     3,
        tension:         0.4,
        fill:            true,
        pointRadius:     hasData ? 4 : 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: "#333" } },
        title: {
          display: !hasData,
          text:    "Chưa có dữ liệu — thêm điểm đo và gửi dữ liệu để xem biểu đồ",
          color:   "#999",
          font:    { size: 13 }
        }
      },
      scales: {
        x: { ticks: { color: "#666" }, grid: { color: "#eee" } },
        y: { ticks: { color: "#666" }, grid: { color: "#eee" } }
      }
    }
  });
}

// =========================
// AI ANALYSIS — hiện kể cả không có data
// =========================
async function loadAnalysis() {
  const modal   = document.getElementById("analysisModal");
  const content = document.getElementById("analysisContent");
  modal.style.display = "flex";

  if (!selectedLocation) {
    content.innerText = "⚠️ Vui lòng chọn điểm đo trước (nhấn nút 📍 trên header).";
    return;
  }

  content.innerText = "⏳ Đang tải phân tích AI...";

  try {
    const res  = await fetch(`/api/analysis/latest/${encodeURIComponent(selectedLocation)}`);
    const data = await res.json();
    content.innerText = data.analysis || "📭 Chưa có dữ liệu phân tích cho điểm này.";
  } catch (err) {
    content.innerText = "❌ Không thể kết nối server để lấy phân tích.";
    console.error(err);
  }
}

// =========================
// HELPERS
// =========================
function setAddMsg(text, type) {
  const el = document.getElementById("add-msg");
  el.textContent = text;
  el.className   = "add-msg " + type;
  if (type === "ok") setTimeout(() => { el.textContent = ""; el.className = "add-msg"; }, 3000);
}

function fmtDate(str) {
  if (!str) return "";
  const d = new Date(str);
  return isNaN(d) ? "" : d.toLocaleDateString("vi-VN");
}

function escHtml(s) {
  return String(s)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function escJs(s) {
  return String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'");
}