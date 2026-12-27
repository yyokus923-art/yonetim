import React, { useState, useEffect } from "react";

const API_BASE = (import.meta.env.VITE_API_URL || "https://yonetim-backend.onrender.com").replace(/\/$/, "");

export default function TakipEtPanel() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState("");
  const [logTable, setLogTable] = useState("location_logs");
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function loadDevices() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/cove/devices`);
      const data = await res.json();
      setDevices(Array.isArray(data) ? data : []);
    } catch (e) {
      setMsg("Cihazlar cekilemedi: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadLogs(devId, table) {
    if (!devId) return;
    setLoading(true);
    try {
      const url = table === "location_logs"
        ? `${API_BASE}/api/cove/locations/${encodeURIComponent(devId)}`
        : `${API_BASE}/api/cove/logs/${table}/${encodeURIComponent(devId)}`;
      const res = await fetch(url);
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      setMsg("Log hatasi: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDevices(); }, []);
  useEffect(() => { if (selectedDevice) loadLogs(selectedDevice, logTable); }, [selectedDevice, logTable]);

  return (
    <div style={{ padding: "16px", color: "#fff", background: "#111827", borderRadius: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ margin: 0, fontSize: "20px" }}>TakipEt Cihazlar (Otomatik Baglanti)</h2>
        <button onClick={loadDevices} style={{ padding: "6px 12px", borderRadius: "6px", border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}>
          Yenile
        </button>
      </div>

      {msg && <div style={{ padding: "10px", marginBottom: "12px", borderRadius: "8px", background: "#1f2937", color: "#60a5fa" }}>{msg}</div>}

      <div style={{ marginBottom: "20px" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "8px" }}>Bagli Cihazlar ({devices.length})</h3>
        {devices.length === 0 ? (
          <div style={{ color: "#9ca3af", fontSize: "14px" }}>Henuz bagli cihaz yok. APK kurulan cihazlar otomatik olarak burada gorunur.</div>
        ) : (
          <div style={{ display: "grid", gap: "8px" }}>
            {devices.map((d, i) => {
              const id = d.id || d.device_id;
              return (
                <button
                  key={id || i}
                  onClick={() => setSelectedDevice(id)}
                  style={{
                    textAlign: "left", padding: "10px 12px", borderRadius: "8px",
                    border: selectedDevice === id ? "2px solid #3b82f6" : "1px solid #374151",
                    background: "#1f2937", color: "#fff", cursor: "pointer"
                  }}
                >
                  <div><strong>{d.device_name || d.model || id}</strong> ({d.brand || ""})</div>
                  <div style={{ fontSize: "12px", color: "#9ca3af" }}>ID: {id} • Son gorulme: {d.last_seen || "-"}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedDevice && (
        <div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
            {["location_logs", "calls", "sms_logs", "notification_logs", "installed_apps"].map((t) => (
              <button
                key={t}
                onClick={() => setLogTable(t)}
                style={{
                  padding: "6px 10px", borderRadius: "6px", border: "none", cursor: "pointer",
                  background: logTable === t ? "#3b82f6" : "#374151", color: "#fff", fontSize: "13px"
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {loading ? (
            <div style={{ color: "#9ca3af" }}>Yukleniyor...</div>
          ) : (
            <pre style={{ background: "#030712", padding: "12px", borderRadius: "8px", overflowX: "auto", maxHeight: "360px", fontSize: "12px" }}>
              {JSON.stringify(logs, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
