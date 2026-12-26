import React, { useState, useEffect } from "react";

const API_BASE = "https://yonetim-backend.onrender.com";

export default function AccessRequestPanel() {
  const [targetEmail, setTargetEmail] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [senderAccount, setSenderAccount] = useState("");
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

  useEffect(() => {
    fetch(`${API_BASE}/api/google/accounts`)
      .then((r) => r.json())
      .then((data) => {
        const list = data.accounts || [];
        setAccounts(list);
        if (list.length > 0) setSenderAccount(list[0].email || list[0]);
      })
      .catch(() => {});
  }, []);

  const saveToHistory = (item) => {
    const next = [item, ...history].slice(0, 20);
    setHistory(next);
    try {
      localStorage.setItem("access_req_history", JSON.stringify(next));
    } catch {}
  };

  const handleRequest = async (sendEmail) => {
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
          senderAccount: senderAccount || undefined,
          sendEmail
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
      if (!res.ok) throw new Error(data.error || "İstek başarısız oldu");
      setResult(data);
      saveToHistory({
        email: mail,
        sent: !!data.sent,
        authUrl: data.authUrl,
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

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-700 space-y-4">
        <div>
          <h2 className="text-lg font-bold">İzin Talebi Sistemi</h2>
          <p className="text-xs text-slate-400 mt-1">
            Hedef Gmail adresi için doğrudan o hesabı seçili açan resmi Google OAuth izin bağlantısı üretir.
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

          {accounts.length > 0 && (
            <div>
              <label className="block text-xs text-slate-300 mb-1">Gönderici Hesap (E-posta için)</label>
              <select
                value={senderAccount}
                onChange={(e) => setSenderAccount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-white text-sm"
              >
                {accounts.map((a) => {
                  const em = a.email || a;
                  return (
                    <option key={em} value={em}>
                      {em}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => handleRequest(true)}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium disabled:opacity-50"
            >
              {loading ? "İşleniyor..." : "İste (E-posta Gönder)"}
            </button>
            <button
              onClick={() => handleRequest(false)}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium disabled:opacity-50"
            >
              Sadece Bağlantı Oluştur
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {result && (
          <div className="p-4 rounded-xl bg-slate-800 border border-slate-600 space-y-2 text-xs">
            <div className="font-medium text-emerald-400">
              {result.sent
                ? `E-posta başarıyla gönderildi: ${result.targetEmail}`
                : result.note || "Bağlantı başarıyla oluşturuldu."}
            </div>
            {result.authUrl && (
              <div className="flex gap-2">
                <input
                  readOnly
                  value={result.authUrl}
                  className="flex-1 px-2 py-1.5 rounded bg-slate-900 border border-slate-600 text-[11px] text-slate-300"
                />
                <button
                  onClick={() => copyLink(result.authUrl)}
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Kopyala
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
          <h3 className="text-sm font-bold text-slate-800">Son Talepler</h3>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div className="truncate">
                  <div className="font-semibold text-slate-800 truncate">{h.email}</div>
                  <div className="text-slate-500 text-[11px]">
                    {h.date} • {h.sent ? "E-posta gönderildi" : "Link üretildi"}
                  </div>
                </div>
                <button
                  onClick={() => copyLink(h.authUrl)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-white shrink-0"
                >
                  Kopyala
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
