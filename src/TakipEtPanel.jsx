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

const formatSize = (bytes) => {
  if (!bytes || isNaN(bytes)) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function TakipEtPanel() {
  const [devices, setDevices] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("takipet_devices_cache") || "[]");
    } catch {
      return [];
    }
  });
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [showAll, setShowAll] = useState(true);
  const [activeTab, setActiveTab] = useState("gallery_items");
  const [rows, setRows] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("takipet_rows_gallery_items") || "[]");
    } catch {
      return [];
    }
  });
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
        localStorage.setItem("takipet_devices_cache", JSON.stringify(list));
        if (!selectedDevice && list.length > 0) setSelectedDevice(list[0]);
      }
    } catch (e) {
      console.error("Cihaz okuma hatasi (onbellek gosteriliyor):", e);
    } finally {
      setLoading(false);
    }
  };

  const listBucketVideos = async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/video-recordings`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prefix: "", limit: 100 }),
      });
      const folders = await res.json();
      if (!Array.isArray(folders)) return [];
      const allVideos = [];
      for (const f of folders) {
        if (!f.name) continue;
        const r2 = await fetch(`${SUPABASE_URL}/storage/v1/object/list/video-recordings`, {
          method: "POST",
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ prefix: f.name, limit: 100 }),
        });
        const files = await r2.json();
        if (Array.isArray(files)) {
          files.filter((x) => x.name && x.name.endsWith(".mp4")).forEach((x) => {
            allVideos.push({
              id: x.id || x.name,
              device_id: f.name,
              storage_path: `${SUPABASE_URL}/storage/v1/object/public/video-recordings/${f.name}/${x.name}`,
              file_name: x.name,
              size: x.metadata?.size || 0,
              file_size: x.metadata?.size || 0,
              file_size_bytes: x.metadata?.size || 0,
              trigger_reason: "SCREEN_VIDEO",
              created_at: x.created_at || x.updated_at || "",
            });
          });
        }
      }
      return allVideos.sort((a, b) => (b.file_name || "").localeCompare(a.file_name || ""));
    } catch {
      return [];
    }
  };

  const loadTabData = async (device, table, allMode) => {
    const reqId = ++loadReqIdRef.current;
    setRecords([]);
    if (table === "screenshots") {
      const vids = await listBucketVideos();
      if (reqId !== loadReqIdRef.current) return;
      setRecords(vids);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const filter = allMode || !device?.id ? "" : `device_id=eq.${device.id}&`;
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/${table}?${filter}select=*&limit=2000`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setRows(list);
        if (allMode) {
          localStorage.setItem(`takipet_rows_${table}`, JSON.stringify(list.slice(0, 300)));
        }
      }
    } catch (e) {
      console.error("Tablo okuma hatasi (onbellek gosteriliyor):", e);
      try {
        const cached = JSON.parse(localStorage.getItem(`takipet_rows_${table}`) || "[]");
        if (cached.length > 0) setRows(cached);
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
    const timer = setInterval(() => {
      loadDevices();
      loadTabData(selectedDevice, activeTab, showAll);
    }, 15000);
    return () => clearInterval(timer);
  }, [selectedDevice, activeTab, showAll]);

  useEffect(() => {
    loadTabData(selectedDevice, activeTab, showAll);
  }, [selectedDevice, activeTab, showAll]);

  const sendDeviceCommand = async (table, payload) => {
    const activeDev = devices.find((d) => d.status === "ACTIVE");
    const targetId = selectedDevice?.id || activeDev?.id || devices[0]?.id;
    if (!targetId) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ device_id: targetId, ...payload }),
      });
      loadTabData(selectedDevice, activeTab, showAll);
    } catch (e) {
      console.error("Komut gonderme hatasi:", e);
    }
  };

  const getPublicUrl = (path) => {
    if (!path || path === "pending" || path === "PENDING") return null;
    if (path.startsWith("http")) return path;
    if (activeTab === "screenshots") {
      if (!path || path === "pending") return "";
      if (path.startsWith("http")) return path;
      return `${SUPABASE_URL}/storage/v1/object/public/video-recordings/${path.replace(/^\/+/, "")}`;
    }
    if (activeTab === "camera_commands") {
      if (!path || path === "pending") return "";
      if (path.startsWith("http")) return path;
      return `${SUPABASE_URL}/storage/v1/object/public/camera-photos/${path.replace(/^\/+/, "")}`;
    }
    return null;
  };

  return (
    <div style={{ padding: "16px", background: "#f8fafc", color: "#0f172a", borderRadius: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <h2 style={{ fontSize: "20px", fontWeight: "700", margin: 0 }}>
          TakipEt Cihazlar (Canlı)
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
            padding: "8px 14px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          {loading ? "Yükleniyor..." : "Yenile"}
        </button>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
        <button
          onClick={() => setShowAll(true)}
          style={{
            background: showAll ? "#2563eb" : "#fff",
            color: showAll ? "#fff" : "#334155",
            border: "1px solid #cbd5e1",
            borderRadius: "20px",
            padding: "6px 14px",
            fontSize: "13px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          Tümü
        </button>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              background: activeTab === t.id ? "#2563eb" : "#fff",
              color: activeTab === t.id ? "#fff" : "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: "20px",
              padding: "6px 14px",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "10px" }}>
        {devices.map((d) => {
          const isSel = !showAll && selectedDevice?.id === d.id;
          return (
            <button
              key={d.id || d.device_uuid}
              onClick={() => {
                setSelectedDevice(d);
                setShowAll(false);
              }}
              style={{
                flex: "0 0 auto",
                background: isSel ? "#0f172a" : "#fff",
                color: isSel ? "#fff" : "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                padding: "8px 12px",
                fontSize: "12px",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: "700" }}>{d.device_name || d.model}</div>
              <div style={{ opacity: 0.7 }}>{d.device_uuid?.slice(0, 8)}... • {d.status}</div>
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "10px" }}>
        {showAll ? "Tüm Cihazlar" : selectedDevice?.device_name} → <b>{TABS.find((t) => t.id === activeTab)?.label}</b> ({rows.length} kayıt)
      </div>

      {(activeTab === "camera_commands" || activeTab === "screenshots") && (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
          {activeTab === "camera_commands" && (
            <>
              <button onClick={() => sendDeviceCommand("camera_commands", { camera_side: "BACK", status: "PENDING" })} style={{ background: "#0f172a", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                📸 Arka Kamera Çek
              </button>
              <button onClick={() => sendDeviceCommand("camera_commands", { camera_side: "FRONT", status: "PENDING" })} style={{ background: "#334155", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                🤳 Ön Kamera Çek
              </button>
            </>
          )}
          {activeTab === "screenshots" && (
            <button onClick={() => sendDeviceCommand("screenshots", { storage_path: "pending", trigger_reason: "MANUAL" })} style={{ background: "#0f172a", color: "#fff", border: "none", borderRadius: "8px", padding: "8px 12px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
              🎥 Ekran Video Kaydı İste
            </button>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: "12px", padding: "24px", textAlign: "center", color: "#64748b" }}>
          Bu sekmede henüz kayıt yok.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}>
          {rows.map((r, i) => {
            if (activeTab === "location_logs") {
              const mapsUrl = `https://www.google.com/maps?q=${r.latitude},${r.longitude}`;
              return (
                <div key={r.id || i} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: "26px", marginBottom: "6px" }}>📍</div>
                  <div style={{ fontWeight: "700", fontSize: "13px", marginBottom: "4px" }}>Konum Kaydı</div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "10px" }}>
                    {Number(r.latitude).toFixed(4)}, {Number(r.longitude).toFixed(4)}
                  </div>
                  <a href={mapsUrl} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", background: "#2563eb", color: "#fff", textDecoration: "none", padding: "7px", borderRadius: "8px", fontSize: "12px", fontWeight: "600" }}>
                    Haritada Aç
                  </a>
                </div>
              );
            }

            if (activeTab === "service_heartbeats") {
              return (
                <div key={r.id || i} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: "24px", marginBottom: "6px" }}>💚</div>
                  <div style={{ fontWeight: "700", fontSize: "13px" }}>Pil: %{r.battery_level ?? 0}</div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>{r.network_type || "ONLINE"}</div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "4px" }}>
                    {r.recorded_at ? new Date(r.recorded_at).toLocaleTimeString("tr-TR") : ""}
                  </div>
                </div>
              );
            }

            const imgUrl = getPublicUrl(r.storage_path || r.file_path);
            const title = r.file_name || r.storage_path?.split("/").pop() || `Kayıt #${r.id || i + 1}`;
            const sizeText = formatSize(r.file_size_bytes);
            const isPending = r.storage_path === "pending" || r.status === "PENDING";
          const isDir = r.is_directory;

            return (
              <div key={r.id || i} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column" }}>
                <div style={{ height: activeTab === "screenshots" ? "320px" : "110px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {imgUrl ? (
                    (imgUrl.endsWith(".mp4") || imgUrl.includes("/video-recordings/")) ? (
                      <video src={imgUrl} controls style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <img src={imgUrl} alt={title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    )
                  ) : (r.storage_path === "pending" || r.status === "PENDING") ? (
                    <div style={{ textAlign: "center", padding: "12px", color: "#64748b", fontSize: "12px" }}>
                      <div style={{ fontSize: "28px", marginBottom: "6px" }}>⏳</div>
                      Cihaz yanıtı bekleniyor...
                    </div>
                  ) : (
                    <span style={{ fontSize: "38px" }}>
                      {activeTab === "screenshots" && imgUrl && imgUrl.includes("video-recordings") && imgUrl.toLowerCase().endsWith(".mp4") ? (
                      <video src={imgUrl} controls playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }} />
                    ) : isDir ? "📁" : activeTab === "gallery_items" ? "🖼️" : activeTab === "screenshots" ? "📱" : "📄"}
                    </span>
                  )}
                </div>
                <div style={{ padding: "10px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: "700", fontSize: "13px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {title}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                      {isDir ? "Klasör" : sizeText}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px", marginTop: "10px" }}>
                    <a
                      href={imgUrl || "#"}
                      target="_blank"
                      rel="noreferrer"
                      download
                      style={{ flex: 1, background: "#2563eb", color: "#fff", textAlign: "center", textDecoration: "none", padding: "6px 0", borderRadius: "8px", fontSize: "12px", fontWeight: "600" }}
                    >
                      {isPending ? "Bekleniyor" : "↓ İndir"}
                    </a>
                    {imgUrl && (
                      <a
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ padding: "6px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", textDecoration: "none", fontSize: "12px" }}
                      >
                        ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
