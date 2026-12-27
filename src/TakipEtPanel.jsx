import React, { useEffect, useState } from "react";

const SUPABASE_URL = "https://ldizkmfjwwnuzegidtai.supabase.co";
const SUPABASE_KEY = "sb_publishable_U_MP_0kWw9_69FDrlm5NfA_11LndKaG";

const TABS = [
  { id: "file_entries", label: "Dosyalar" },
  { id: "location_logs", label: "Konum" },
  { id: "gallery_items", label: "Galeri" },
  { id: "service_heartbeats", label: "Servis Durumu" },
  { id: "screenshots", label: "Ekran" },
  { id: "camera_commands", label: "Kamera" },
];

export default function TakipEtPanel() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [showAll, setShowAll] = useState(true);
  const [activeTab, setActiveTab] = useState("file_entries");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
  };

  const loadDevices = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/devices?select=*&order=last_heartbeat_at.desc`, { headers });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setDevices(list);
        if (!selectedDevice && list.length > 0) setSelectedDevice(list[0]);
      }
    } catch (e) {
      console.error("Cihaz okuma hatasi:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadTabData = async (device, table, allMode) => {
    setLoading(true);
    try {
      const filter = allMode || !device?.id ? "" : `device_id=eq.${device.id}&`;
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/${table}?${filter}select=*&limit=50`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        setRows(Array.isArray(data) ? data : []);
      } else {
        setRows([]);
      }
    } catch (e) {
      console.error("Tablo okuma hatasi:", e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    loadTabData(selectedDevice, activeTab, showAll);
  }, [selectedDevice, activeTab, showAll]);

  return (
    <div style={{ padding: "16px", background: "#0f172a", color: "#fff", borderRadius: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "20px", fontWeight: "bold", margin: 0 }}>
          TakipEt Cihazlar (Supabase Canlı)
        </h2>
        <button
          onClick={() => {
            loadDevices();
            loadTabData(selectedDevice, activeTab, showAll);
          }}
          disabled={loading}
          style={{
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            padding: "8px 16px",
            cursor: "pointer",
          }}
        >
          {loading ? "Yükleniyor..." : "Yenile"}
        </button>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        <button
          onClick={() => setShowAll(true)}
          style={{
            background: showAll ? "#16a34a" : "#334155",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            padding: "6px 12px",
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Tüm Cihaz Verileri
        </button>
        <button
          onClick={() => setShowAll(false)}
          style={{
            background: !showAll ? "#16a34a" : "#334155",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            padding: "6px 12px",
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Sadece Seçili Cihaz
        </button>
      </div>

      <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Bağlı Cihazlar ({devices.length})</h3>
      <div style={{ display: "grid", gap: "8px", marginBottom: "16px" }}>
        {devices.map((d) => {
          const isSel = selectedDevice?.id === d.id;
          return (
            <div
              key={d.id || d.device_uuid}
              onClick={() => {
                setSelectedDevice(d);
                setShowAll(false);
              }}
              style={{
                background: isSel && !showAll ? "#1d4ed8" : "#1e293b",
                padding: "12px",
                borderRadius: "8px",
                border: isSel && !showAll ? "1px solid #60a5fa" : "1px solid #334155",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "15px" }}>
                {d.device_name || d.model || "Bilinmeyen Cihaz"}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                UUID: {d.device_uuid || "-"} | {d.os_version || ""} | Durum: {d.status || "PENDING"}
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                background: activeTab === t.id ? "#7c3aed" : "#334155",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ background: "#1e293b", padding: "12px", borderRadius: "8px", border: "1px solid #334155" }}>
          <div style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "8px" }}>
            {showAll ? "Tüm Cihazlar" : selectedDevice?.device_name} → <b>{TABS.find((t) => t.id === activeTab)?.label}</b> ({rows.length} kayıt)
          </div>
          {rows.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: 0 }}>
              Bu sekmede henüz kayıt yok.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "8px", maxHeight: "360px", overflowY: "auto" }}>
              {rows.map((r, i) => (
                <pre
                  key={r.id || i}
                  style={{
                    background: "#0f172a",
                    padding: "8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    color: "#e2e8f0",
                    overflowX: "auto",
                    margin: 0,
                  }}
                >
                  {JSON.stringify(r, null, 2)}
                </pre>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
