import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function DevicePanel() {
  const [subTab, setSubTab] = useState("devices");
  const [devices, setDevices] = useState([]);
  const [locations, setLocations] = useState([]);
  const [files, setFiles] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastSync, setLastSync] = useState(null);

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
      setLastSync(new Date());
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
      await loadAll();
    } catch (e) {
      console.error("Politika guncelleme hatasi:", e);
    }
  };

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 20000);
    return () => clearInterval(timer);
  }, []);

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        (d.device_name || "").toLowerCase().includes(q) ||
        (d.device_id || "").toLowerCase().includes(q)
    );
  }, [devices, search]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => (f.name || "").toLowerCase().includes(q));
  }, [files, search]);

  const formatSize = (bytes = 0) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const isImage = (name = "") => /\.(png|jpe?g|webp|gif)$/i.test(name);

  return (
    <div style={{ display: "grid", gap: "16px" }}>
      {/* Üst Başlık ve Yenile */}
      <div
        style={{
          padding: "18px",
          background: "#0f172a",
          color: "#fff",
          borderRadius: "14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px"
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
            Cihaz Yönetimi (Device Owner / MDM)
          </h2>
          <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
            {lastSync
              ? `Son senkronizasyon: ${lastSync.toLocaleTimeString("tr-TR")}`
              : "Veriler yükleniyor..."}
          </div>
        </div>
        <button
          onClick={loadAll}
          disabled={loading}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "1px solid #334155",
            background: "#1e293b",
            color: "#fff",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "13px"
          }}
        >
          {loading ? "Yenileniyor..." : "Yenile"}
        </button>
      </div>

      {/* Özet İstatistik Kartları */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px" }}>
        {[
          { label: "Kayıtlı Cihaz", value: devices.length, color: "#2563eb" },
          { label: "Konum Kaydı", value: locations.length, color: "#16a34a" },
          { label: "Yüklenen Dosya", value: files.length, color: "#7c3aed" }
        ].map((stat, idx) => (
          <div
            key={idx}
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "14px 16px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 2px rgba(0,0,0,0.04)"
            }}
          >
            <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}>{stat.label}</div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: stat.color, marginTop: "4px" }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Alt Sekmeler ve Arama */}
      <div
        style={{
          background: "#fff",
          borderRadius: "14px",
          padding: "16px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
          {[
            { id: "devices", label: `Cihazlar & Kilit (${devices.length})` },
            { id: "locations", label: `Konumlar (${locations.length})` },
            { id: "files", label: `Dosyalar & Galeri (${files.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: subTab === tab.id ? "none" : "1px solid #cbd5e1",
                background: subTab === tab.id ? "#2563eb" : "#f8fafc",
                color: subTab === tab.id ? "#fff" : "#334155",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer"
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {(subTab === "devices" || subTab === "files") && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={subTab === "devices" ? "Cihaz adı veya ID ara..." : "Dosya adı ara..."}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              marginBottom: "14px",
              fontSize: "13px"
            }}
          />
        )}

        {/* SEKME 1: CİHAZLAR & KİLİT YETKİLERİ */}
        {subTab === "devices" && (
          <>
            {filteredDevices.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "14px", background: "#f8fafc", borderRadius: "10px" }}>
                Henüz kayıtlı cihaz yok. Android uygulaması bağlandığında tüm cihaz ve kilit kontrolleri burada listelenir.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {filteredDevices.map((dev) => (
                  <div
                    key={dev.device_id}
                    style={{
                      padding: "14px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      background: "#f8fafc"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "15px", color: "#0f172a" }}>
                          {dev.device_name || "Android Cihaz"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>ID: {dev.device_id}</div>
                      </div>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: "11px",
                          fontWeight: 700,
                          height: "fit-content",
                          background: dev.lock_uninstall ? "#dcfce7" : "#fee2e2",
                          color: dev.lock_uninstall ? "#166534" : "#991b1b"
                        }}
                      >
                        {dev.lock_uninstall ? "KORUMA AKTİF" : "KİLİT AÇIK"}
                      </span>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <button
                        onClick={() => updatePolicy(dev.device_id, { lockUninstall: !dev.lock_uninstall })}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "8px",
                          border: "none",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: dev.lock_uninstall ? "#dc2626" : "#16a34a",
                          color: "#fff"
                        }}
                      >
                        {dev.lock_uninstall ? "Kaldırma Kilidi: AKTİF" : "Kaldırma Kilidi: KAPALI"}
                      </button>

                      <button
                        onClick={() => updatePolicy(dev.device_id, { lockSettings: !dev.lock_settings })}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "8px",
                          border: "none",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: dev.lock_settings ? "#2563eb" : "#64748b",
                          color: "#fff"
                        }}
                      >
                        {dev.lock_settings ? "İzin / Ayar Kilidi: AKTİF" : "İzin / Ayar Kilidi: KAPALI"}
                      </button>

                      <button
                        onClick={() => {
                          if (window.confirm("Bu cihazda uygulamanın kaldırılmasına izin verilsin mi?")) {
                            updatePolicy(dev.device_id, { lockUninstall: false, allowRemoteRemove: true });
                          }
                        }}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "8px",
                          border: "1px solid #dc2626",
                          background: "#fff",
                          color: "#dc2626",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: 600
                        }}
                      >
                        Kaldırma İzni Ver
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* SEKME 2: KONUMLAR */}
        {subTab === "locations" && (
          <>
            {locations.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "14px", background: "#f8fafc", borderRadius: "10px" }}>
                Henüz konum verisi yok.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                      <th style={{ padding: "10px" }}>Cihaz</th>
                      <th style={{ padding: "10px" }}>Koordinat</th>
                      <th style={{ padding: "10px" }}>Doğruluk</th>
                      <th style={{ padding: "10px" }}>Tarih / Saat</th>
                      <th style={{ padding: "10px" }}>Harita</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locations.map((loc, i) => (
                      <tr key={loc.id || i} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "10px", fontWeight: 500 }}>{loc.device_name || loc.device_id}</td>
                        <td style={{ padding: "10px" }}>
                          {Number(loc.lat).toFixed(5)}, {Number(loc.lng).toFixed(5)}
                        </td>
                        <td style={{ padding: "10px" }}>{Math.round(loc.accuracy || 0)} m</td>
                        <td style={{ padding: "10px" }}>
                          {loc.created_at ? new Date(loc.created_at).toLocaleString("tr-TR") : "-"}
                        </td>
                        <td style={{ padding: "10px" }}>
                          <a
                            href={`https://maps.google.com/?q=${loc.lat},${loc.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: "#2563eb", fontWeight: 600, textDecoration: "none" }}
                          >
                            Haritada Aç ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* SEKME 3: DOSYALAR & GALERİ */}
        {subTab === "files" && (
          <>
            {filteredFiles.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "14px", background: "#f8fafc", borderRadius: "10px" }}>
                Henüz yüklenen dosya veya medya yok.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "10px" }}>
                {filteredFiles.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                      padding: "12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      background: "#f8fafc"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {isImage(f.name) && (
                        <img
                          src={`${API_BASE}${f.url}`}
                          alt={f.name}
                          style={{ width: "42px", height: "42px", objectFit: "cover", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "13px", color: "#0f172a" }}>{f.name}</div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>{formatSize(f.size)}</div>
                      </div>
                    </div>
                    <a
                      href={`${API_BASE}${f.url}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        background: "#16a34a",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: 600,
                        textDecoration: "none"
                      }}
                    >
                      Aç / İndir
                    </a>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
