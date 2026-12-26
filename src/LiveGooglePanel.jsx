import React, { useState, useEffect } from 'react';
import { RefreshCw, ExternalLink, Mail, HardDrive } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://yonetim-backend.onrender.com').replace(/\/$/, '');

export default function LiveGooglePanel({ type }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = type === 'gmail' ? '/api/google/gmail/messages' : '/api/google/drive/files';
      const res = await fetch(`${API_BASE}${endpoint}`);
      if (!res.ok) throw new Error(`Sunucu yanıtı: ${res.status}`);
      const data = await res.json();
      setItems(Array.isArray(data) ? data : (data.messages || data.files || []));
    } catch (err) {
      setError('Canlı veriler alınamadı. Render sunucusu uyanıyor olabilir veya Google izni yenilenmeli.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [type]);

  const connectGoogle = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/oauth/google/url`);
      const data = await res.json();
      if (data.url) window.open(data.url, '_blank');
    } catch {
      alert('Google bağlantı linki alınamadı.');
    }
  };

  const getHeader = (headers, name) => headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

  return (
    <div className="bg-white p-5 rounded-xl border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          {type === 'gmail' ? <Mail className="w-5 h-5 text-blue-600" /> : <HardDrive className="w-5 h-5 text-blue-600" />}
          <span>{type === 'gmail' ? 'Gmail (Canlı)' : 'Google Drive (Canlı)'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadData} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Yenile
          </button>
          <button onClick={connectGoogle} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg">
            Google Bağla
          </button>
        </div>
      </div>

      {error && <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-lg border border-amber-200">{error}</div>}
      {loading && <div className="text-xs text-slate-500 py-4 text-center">Canlı veriler yükleniyor... (İlk açılış 30-50 sn sürebilir)</div>}

      {!loading && !error && items.length === 0 && (
        <div className="text-xs text-slate-500 py-4 text-center">Kayıt bulunamadı.</div>
      )}

      {!loading && type === 'gmail' && items.length > 0 && (
        <div className="divide-y border rounded-lg">
          {items.map((msg) => (
            <div key={msg.id} className="p-3 space-y-1 text-xs">
              <div className="font-semibold text-slate-900">{getHeader(msg.headers, 'Subject') || '(Konusuz)'}</div>
              <div className="text-slate-500">{getHeader(msg.headers, 'From')} • {getHeader(msg.headers, 'Date')}</div>
              <div className="text-slate-600 line-clamp-2">{msg.snippet}</div>
            </div>
          ))}
        </div>
      )}

      {!loading && type === 'drive' && items.length > 0 && (
        <div className="divide-y border rounded-lg">
          {items.map((file) => (
            <div key={file.id} className="p-3 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 truncate">{file.name}</div>
                <div className="text-slate-500">{file.mimeType} {file.size ? `• ${(Number(file.size) / 1024).toFixed(1)} KB` : ''}</div>
              </div>
              {file.webViewLink && (
                <a href={file.webViewLink} target="_blank" rel="noreferrer" className="shrink-0 inline-flex items-center gap-1 text-blue-600 font-medium">
                  Aç <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
