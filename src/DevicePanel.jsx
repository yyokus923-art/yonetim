import React, { useEffect, useState } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function DevicePanel() {
  const [locations, setLocations] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [locRes, fileRes] = await Promise.all([
        fetch(`${API_BASE}/api/device/locations`),
        fetch(`${API_BASE}/api/device/files`)
      ]);
      if (locRes.ok) {
        const d = await locRes.json();
        setLocations(d.locations || []);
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

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ padding: "16px", background: "#fff", borderRadius: "12px", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ margin: 0, fontSize: "18px" }}>Word Dosya — Bağlı Cihaz & Dosyalar</h2>
        <button onClick={loadAll} disabled={loading} style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid #d1d5db", background: "#f9fafb", cursor: "pointer" }}>
          {loading ? "Yükleniyor..." : "Yenile"}
        </button>
      </div>

      <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>Son Konumlar ({locations.length})</h3>
      {locations.length === 0 ? (
        <p style={{ color: "#6b7280", fontSize: "14px" }}>Henüz konum verisi yok.</p>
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
