import React, { useState } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function AccessRequestPanel() {
  const [targetEmail, setTargetEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("access_req_history") || "[]");
    } catch {
      return [];
    }
  });

  const saveToHistory = (item) => {
    const next = [item, ...history].slice(0, 20);
    setHistory(next);
    try {
      localStorage.setItem("access_req_history", JSON.stringify(next));
    } catch {}
  };

  const generateLink = async () => {
    setErrorMsg("");
    setResult(null);
    const mail = targetEmail.trim();
    if (!mail || !mail.includes("@")) {
      setErrorMsg("Lütfen geçerli bir Gmail adresi girin.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/google/request-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetEmail: mail,
          sendEmail: false
        })
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          `Sunucudan geçersiz yanıt alındı (HTTP ${res.status}). Render uyanıyor olabilir, 30 saniye sonra tekrar deneyin.`
        );
      }
      if (!res.ok) throw new Error(data.error || "Bağlantı oluşturulamadı");
      setResult(data);
      saveToHistory({
        email: mail,
        authUrl: data.authUrl,
        date: new Date().toLocaleString("tr-TR")
      });
    } catch (e) {
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const buildShareText = (email, url) =>
    `Merhaba,\n\n${email} hesabı için erişim izni onay bağlantısı:\n${url}`;

  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    alert("İzin bağlantısı kopyalandı!");
  };

  const shareWhatsApp = (email, url) => {
    const msg = encodeURIComponent(buildShareText(email, url));
    window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener,noreferrer");
  };

  const shareSMS = (email, url) => {
    const msg = encodeURIComponent(buildShareText(email, url));
    window.location.href = `sms:?body=${msg}`;
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-700 space-y-4">
        <div>
          <h2 className="text-lg font-bold">İzin Talebi Sistemi</h2>
          <p className="text-xs text-slate-400 mt-1">
            Hedef Gmail adresi için resmi Google OAuth bağlantısı üretin; WhatsApp veya SMS ile tek tıkla gönderin.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Hedef Gmail Adresi</label>
            <input
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="ornek@gmail.com"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-600 text-white text-sm"
            />
          </div>

          <button
            onClick={generateLink}
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium disabled:opacity-50"
          >
            {loading ? "Oluşturuluyor..." : "İzin Bağlantısı Oluştur"}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {result && result.authUrl && (
          <div className="p-4 rounded-xl bg-slate-800 border border-slate-600 space-y-3 text-xs">
            <div className="font-medium text-emerald-400">
              Bağlantı hazır: {result.targetEmail}
            </div>
            <input
              readOnly
              value={result.authUrl}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-600 text-[11px] text-slate-300"
            />
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => shareWhatsApp(result.targetEmail, result.authUrl)}
                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                WhatsApp
              </button>
              <button
                onClick={() => shareSMS(result.targetEmail, result.authUrl)}
                className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium"
              >
                SMS
              </button>
              <button
                onClick={() => copyLink(result.authUrl)}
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
          <h3 className="text-sm font-bold text-slate-800">Son Oluşturulan Bağlantılar</h3>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="truncate">
                  <div className="font-semibold text-slate-800 truncate">{h.email}</div>
                  <div className="text-slate-500 text-[11px]">{h.date}</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() => shareWhatsApp(h.email, h.authUrl)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white"
                  >
                    WhatsApp
                  </button>
                  <button
                    onClick={() => shareSMS(h.email, h.authUrl)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white"
                  >
                    SMS
                  </button>
                  <button
                    onClick={() => copyLink(h.authUrl)}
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
