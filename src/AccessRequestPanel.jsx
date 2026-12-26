import React, { useState } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function AccessRequestPanel() {
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [authUrl, setAuthUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("access_qr_history") || "[]");
    } catch {
      return [];
    }
  });

  const qrImageUrl = authUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(authUrl)}`
    : "";

  const saveToHistory = (item) => {
    const next = [item, ...history].slice(0, 15);
    setHistory(next);
    try {
      localStorage.setItem("access_qr_history", JSON.stringify(next));
    } catch {}
  };

  const generateQrAndLink = async () => {
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/oauth/google/url`);
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `Sunucudan geçersiz yanıt alındı (HTTP ${res.status}). Render uyanıyor olabilir, 30 saniye sonra tekrar deneyin.`
        );
      }
      if (!res.ok || !data.url) {
        throw new Error(data.error || "OAuth bağlantısı üretilemedi");
      }
      setAuthUrl(data.url);
      saveToHistory({
        label: label.trim() || "Genel İzin QR",
        url: data.url,
        date: new Date().toLocaleString("tr-TR")
      });
    } catch (e) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    alert("İzin bağlantısı kopyalandı!");
  };

  const shareWhatsApp = (url) => {
    const msg = encodeURIComponent(`Google erişim izni onay bağlantısı:\n${url}`);
    window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener,noreferrer");
  };

  const shareSMS = (url) => {
    const msg = encodeURIComponent(`Google erişim izni onay bağlantısı:\n${url}`);
    window.location.href = `sms:?body=${msg}`;
  };

  const downloadQrPng = async () => {
    if (!qrImageUrl) return;
    try {
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `google-izin-qr-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(qrImageUrl, "_blank", "noopener,noreferrer");
    }
  };

  const openPrintablePdf = () => {
    if (!authUrl || !qrImageUrl) return;
    const win = window.open("", "_blank");
    if (!win) {
      alert("Pop-up engellendi. Lütfen tarayıcı izinlerini kontrol edin.");
      return;
    }
    const title = label.trim() || "Google Erişim İzni";
    win.document.write(`
      <!doctype html>
      <html lang="tr">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 40px 20px; color: #0f172a; }
          .card { max-width: 480px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 16px; padding: 28px; }
          img { width: 260px; height: 260px; margin: 20px auto; display: block; }
          .btn { display: inline-block; margin-top: 16px; padding: 14px 24px; background: #2563eb; color: #fff; text-decoration: none; border-radius: 10px; font-weight: bold; }
          .url { word-break: break-all; font-size: 11px; color: #475569; margin-top: 16px; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>${title}</h2>
          <p>QR kodu okutun veya aşağıdaki butona tıklayarak Google onay ekranını açın.</p>
          <a href="${authUrl}" target="_blank" rel="noopener noreferrer">
            <img src="${qrImageUrl}" alt="QR Kod" />
          </a>
          <a class="btn" href="${authUrl}" target="_blank" rel="noopener noreferrer">Google İzin Ekranını Aç</a>
          <div class="url"><a href="${authUrl}" target="_blank" rel="noopener noreferrer">${authUrl}</a></div>
          <div class="no-print" style="margin-top:24px;">
            <button onclick="window.print()" style="padding:10px 18px; cursor:pointer;">PDF Olarak Kaydet / Yazdır</button>
          </div>
        </div>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-700 space-y-4">
        <div>
          <h2 className="text-lg font-bold">İzin Talebi Sistemi (QR & PDF)</h2>
          <p className="text-xs text-slate-400 mt-1">
            Hedef Gmail girmeden doğrudan Google OAuth bağlantısı ve taranabilir QR kod üretin; PNG veya tıklanabilir PDF olarak paylaşın.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Etiket / Açıklama (İsteğe bağlı)</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Örn: Cihaz Kurulum İzni"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-600 text-white text-sm"
            />
          </div>

          <button
            onClick={generateQrAndLink}
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium disabled:opacity-50"
          >
            {loading ? "Üretiliyor..." : "QR Kod ve İzin Bağlantısı Oluştur"}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {authUrl && (
          <div className="p-4 rounded-xl bg-slate-800 border border-slate-600 space-y-4">
            <div className="flex flex-col items-center gap-3">
              <a
                href={authUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-white rounded-xl inline-block"
                title="Tıklayıp Google OAuth ekranını aç"
              >
                <img src={qrImageUrl} alt="Google OAuth QR" className="w-52 h-52 object-contain" />
              </a>
              <p className="text-[11px] text-slate-300 text-center">
                QR kodu kamerayla okutun veya görsele tıklayarak doğrudan Google izin ekranını açın.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={downloadQrPng}
                className="px-3 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                QR Görseli İndir (PNG)
              </button>
              <button
                onClick={openPrintablePdf}
                className="px-3 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium"
              >
                Tıklanabilir PDF Oluştur
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                onClick={() => shareWhatsApp(authUrl)}
                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                WhatsApp
              </button>
              <button
                onClick={() => shareSMS(authUrl)}
                className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium"
              >
                SMS
              </button>
              <button
                onClick={() => copyLink(authUrl)}
                className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-medium"
              >
                Kopyala
              </button>
            </div>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
          <h3 className="text-sm font-bold text-slate-800">Son Oluşturulanlar</h3>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
              >
                <div className="truncate">
                  <div className="font-semibold text-slate-800 truncate">{h.label}</div>
                  <div className="text-slate-500 text-[11px]">{h.date}</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() => setAuthUrl(h.url)}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white"
                  >
                    QR Göster
                  </button>
                  <button
                    onClick={() => copyLink(h.url)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-white"
                  >
                    Kopyala
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
