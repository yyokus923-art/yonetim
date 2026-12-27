import React, { useEffect, useState } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function DevicePanel() {
  const [devices, setDevices] = useState([]);
  const [locations, setLocations] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [devRes, locRes, fileRes] = await Promise.all([
        fetch(`${API_BASE}/api/mdm/devices`),
        fetch(`${API_BASE}/api/device/locations`),
        fetch(`${API_BASE}/api/device/files`)
      ]);
      if (devRes.ok) {
        const d = await devRes.json();
        setDevices(d.devices || []);
      }
      if (locRes.ok) {
        const l = await locRes.json();
        setLocations(l.locations || []);
      }
      if (fileRes.ok) {
        const f = await fileRes.json();
        setFiles(f.files || []);
      }
    } catch (e) {
      console.error("DevicePanel hata:", e);
    } finally {
      setLoading(false);
    }
  };

  const updatePolicy = async (deviceId, changes) => {
    try {
      await fetch(`${API_BASE}/api/mdm/policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, ...changes })
      });
      loadAll();
    } catch (e) {
      console.error("Politika guncelleme hatasi:", e);
    }
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ padding: "16px", background: "#fff", borderRadius: "12px", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ margin: 0, fontSize: "18px" }}>Cihaz Yönetimi (Device Owner / MDM)</h2>
        <button onClick={loadAll} disabled={loading} style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid #d1d5db", background: "#f9fafb", cursor: "pointer" }}>
          {loading ? "Yükleniyor..." : "Yenile"}
        </button>
      </div>

      <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Yönetilen Cihazlar & Kilit Yetkileri ({devices.length})</h3>
      {devices.length === 0 ? (
        <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "16px" }}>
          Henüz Device Owner olarak kayıtlı cihaz yok. Uygulama ilk kez bağlandığında burada listelenir.
        </p>
      ) : (
        <div style={{ display: "grid", gap: "10px", marginBottom: "20px" }}>
          {devices.map((dev) => (
            <div key={dev.device_id} style={{ padding: "12px", border: "1px solid #e5e7eb", borderRadius: "10px", background: "#f9fafb" }}>
              <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: "8px" }}>
                {dev.device_name || dev.device_id} <span style={{ color: "#6b7280", fontWeight: 400 }}>({dev.device_id})</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <button
                  onClick={() => updatePolicy(dev.device_id, { lockUninstall: !dev.lock_uninstall })}
                  style={{
                    padding: "6px 12px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "13px",
                    background: dev.lock_uninstall ? "#dc2626" : "#16a34a", color: "#fff"
                  }}
                >
                  {dev.lock_uninstall ? "Kaldırma Kilidi: AKTİF" : "Kaldırma Kilidi: KAPALI"}
                </button>
                <button
                  onClick={() => updatePolicy(dev.device_id, { lockSettings: !dev.lock_settings })}
                  style={{
                    padding: "6px 12px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "13px",
                    background: dev.lock_settings ? "#2563eb" : "#6b7280", color: "#fff"
                  }}
                >
                  {dev.lock_settings ? "İzin/Ayar Kilidi: AKTİF" : "İzin/Ayar Kilidi: KAPALI"}
                </button>
                <button
                  onClick={() => {
                    if (window.confirm("Bu cihazda uygulamanın kaldırılmasına izin verilsin mi?")) {
                      updatePolicy(dev.device_id, { lockUninstall: false, allowRemoteRemove: true });
                    }
                  }}
                  style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #dc2626", background: "#fff", color: "#dc2626", cursor: "pointer", fontSize: "13px" }}
                >
                  Kaldırma İzni Ver
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Son Konumlar ({locations.length})</h3>
      {locations.length === 0 ? (
        <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "16px" }}>Henüz konum verisi yok.</p>
      ) : (
        <div style={{ overflowX: "auto", marginBottom: "20px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f3f4f6", textAlign: "left" }}>
                <th style={{ padding: "8px" }}>Cihaz</th>
                <th style={{ padding: "8px" }}>Koordinat</th>
                <th style={{ padding: "8px" }}>Doğruluk</th>
                <th style={{ padding: "8px" }}>Zaman</th>
                <th style={{ padding: "8px" }}>Harita</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc, i) => (
                <tr key={loc.id || i} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "8px" }}>{loc.device_name || loc.device_id}</td>
                  <td style={{ padding: "8px" }}>{Number(loc.lat).toFixed(5)}, {Number(loc.lng).toFixed(5)}</td>
                  <td style={{ padding: "8px" }}>{Math.round(loc.accuracy || 0)} m</td>
                  <td style={{ padding: "8px" }}>{loc.created_at ? new Date(loc.created_at).toLocaleString("tr-TR") : "-"}</td>
                  <td style={{ padding: "8px" }}>
                    <a href={`https://maps.google.com/?q=${loc.lat},${loc.lng}`} target="_blank" rel="noreferrer" style={{ color: "#2563eb" }}>
                      Haritada Aç
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Yüklenen Dosyalar ({files.length})</h3>
      {files.length === 0 ? (
        <p style={{ color: "#6b7280", fontSize: "14px" }}>Henüz yüklenen dosya yok.</p>
      ) : (
        <div style={{ display: "grid", gap: "8px" }}>
          {files.map((f, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "13px" }}>
              <span>{f.name} ({Math.round((f.size || 0) / 1024)} KB)</span>
              <a href={`${API_BASE}${f.url}`} target="_blank" rel="noreferrer" style={{ color: "#16a34a", fontWeight: 600 }}>
                Görüntüle / İndir
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
