import React, { useEffect, useState } from "react";

const SUPABASE_URL = "https://ldizkmfjwwnuzegidtai.supabase.co";
const SUPABASE_KEY = "sb_publishable_U_MP_0kWw9_69FDrlm5NfA_11LndKaG";

export default function TakipEtPanel() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadDevices = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/devices?select=*&order=last_heartbeat_at.desc`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setDevices(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("Supabase cihaz okuma hatasi:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
    const timer = setInterval(loadDevices, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ padding: "16px", background: "#0f172a", color: "#fff", borderRadius: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "20px", fontWeight: "bold", margin: 0 }}>
          TakipEt Cihazlar (Supabase Canlı)
        </h2>
        <button
          onClick={loadDevices}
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

      <h3 style={{ fontSize: "16px", marginBottom: "8px" }}>Bağlı Cihazlar ({devices.length})</h3>
      {devices.length === 0 ? (
        <p style={{ color: "#94a3b8" }}>
          Henüz bağlı cihaz yok. APK kurulan cihazlar Supabase üzerinden otomatik burada görünür.
        </p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {devices.map((d) => (
            <div
              key={d.id || d.device_uuid}
              style={{
                background: "#1e293b",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #334155",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "15px" }}>
                {d.device_name || d.model || "Bilinmeyen Cihaz"}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                UUID: {d.device_uuid || "-"} | {d.brand || ""} {d.model || ""} | {d.os_version || ""} | Durum: {d.status || "PENDING"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
