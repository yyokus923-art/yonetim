import React, { useState, useEffect } from 'react';
import { RefreshCw, ExternalLink, Download, Mail, HardDrive, Users, Image as ImageIcon } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://yonetim-backend.onrender.com').replace(/\/$/, '');

export default function LiveGooglePanel({ type }) {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [items, setItems] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pickerSession, setPickerSession] = useState(null);

  const loadAccounts = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/google/accounts`);
      if (!res.ok) return;
      const data = await res.json();
      const list = data.accounts || [];
      setAccounts(list);
      if (list.length > 0 && !selectedAccount) {
        setSelectedAccount(list[list.length - 1].email);
      }
    } catch {}
  };

  const loadData = async (acct = selectedAccount, pageToken = null) => {
    if (type === 'photos') return;
    setLoading(true);
    setError('');
    try {
      const endpoint = type === 'gmail' ? '/api/google/gmail/messages' : '/api/google/drive/files';
      const params = new URLSearchParams();
      if (acct) params.set('account', acct);
      if (pageToken) params.set('pageToken', pageToken);
      const res = await fetch(`${API_BASE}${endpoint}?${params.toString()}`);
      if (!res.ok) throw new Error(`Sunucu yanıtı: ${res.status}`);
      const data = await res.json();
      const newItems = Array.isArray(data) ? data : (data.messages || data.files || []);
      setItems((prev) => (pageToken ? [...prev, ...newItems] : newItems));
      setNextPageToken(data.nextPageToken || null);
      if (data.account && !acct) setSelectedAccount(data.account);
    } catch {
      setError('Canlı veriler alınamadı. Bağlı bir hesap olmayabilir veya Render uyanıyor olabilir.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    setItems([]);
    setNextPageToken(null);
    loadData(selectedAccount);
  }, [type, selectedAccount]);

  const startPhotoPicker = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/google/photos/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: selectedAccount })
      });
      const data = await res.json();
      if (data.session?.pickerUri) {
        setPickerSession(data.session);
        window.open(data.session.pickerUri, '_blank');
      } else {
        setError('Google Fotoğraflar Picker oturumu başlatılamadı. Hesabın yeniden izin vermesi gerekebilir.');
      }
    } catch {
      setError('Google Fotoğraflar API bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPickedPhotos = async () => {
    if (!pickerSession?.id) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/google/photos/media?account=${encodeURIComponent(selectedAccount)}&sessionId=${encodeURIComponent(pickerSession.id)}`);
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('Seçilen fotoğraflar alınamadı.');
    } finally {
      setLoading(false);
    }
  };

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
          {type === 'gmail' && <Mail className="w-5 h-5 text-blue-600" />}
          {type === 'drive' && <HardDrive className="w-5 h-5 text-blue-600" />}
          {type === 'photos' && <ImageIcon className="w-5 h-5 text-blue-600" />}
          <span>
            {type === 'gmail' ? 'Gmail (Canlı)' : type === 'drive' ? `Google Drive (${items.length} dosya)` : 'Google Fotoğraflar (Picker API)'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-lg border">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
              >
                {accounts.map((a) => (
                  <option key={a.email} value={a.email}>{a.email}</option>
                ))}
              </select>
            </div>
          )}
          {type === 'photos' ? (
            <>
              <button onClick={startPhotoPicker} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg">
                Fotoğraf Seçiciyi Aç
              </button>
              {pickerSession && (
                <button onClick={fetchPickedPhotos} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg">
                  Seçilenleri Getir
                </button>
              )}
            </>
          ) : (
            <button onClick={() => { loadAccounts(); loadData(selectedAccount); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Yenile
            </button>
          )}
          <button onClick={connectGoogle} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg">
            Google Bağla
          </button>
        </div>
      </div>

      {error && <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-lg border border-amber-200">{error}</div>}
      {loading && items.length === 0 && <div className="text-xs text-slate-500 py-4 text-center">Canlı veriler yükleniyor...</div>}
      {!loading && !error && items.length === 0 && (
        <div className="text-xs text-slate-500 py-4 text-center">
          {type === 'photos'
            ? 'Fotoğrafları görmek için "Fotoğraf Seçiciyi Aç" butonuna basın, ardından "Seçilenleri Getir" ile listeyi yükleyin.'
            : 'Kayıt bulunamadı.'}
        </div>
      )}

      {type === 'gmail' && items.length > 0 && (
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

      {type === 'drive' && items.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {items.map((file) => {
              const isImage = file.mimeType?.startsWith('image/');
              const acctParam = selectedAccount ? `account=${encodeURIComponent(selectedAccount)}` : '';
              const proxyUrl = `${API_BASE}/api/google/drive/file/${file.id}${acctParam ? '?' + acctParam : ''}`;
              const thumbUrl = file.thumbnailLink || proxyUrl;
              const downloadUrl = `${API_BASE}/api/google/drive/file/${file.id}?download=1${acctParam ? '&' + acctParam : ''}`;
              return (
                <div key={file.id} className="border rounded-xl overflow-hidden flex flex-col bg-slate-50">
                  <div className="aspect-square bg-slate-200 flex items-center justify-center overflow-hidden">
                    {isImage ? (
                      <img src={thumbUrl} alt={file.name} loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-medium text-slate-500 px-2 text-center break-all">
                        {file.mimeType?.split('/')[1]?.toUpperCase() || 'DOSYA'}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 space-y-2 text-xs flex-1 flex flex-col justify-between bg-white">
                    <div>
                      <div className="font-semibold text-slate-900 truncate" title={file.name}>{file.name}</div>
                      <div className="text-slate-400 text-[11px]">{file.size ? `${(Number(file.size) / 1024).toFixed(1)} KB` : ''}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a href={downloadUrl} download={file.name} className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
                        <Download className="w-3 h-3" /> İndir
                      </a>
                      {file.webViewLink && (
                        <a href={file.webViewLink} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center p-1.5 border rounded-lg text-slate-600 hover:bg-slate-100" title="Drive'da Aç">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {nextPageToken && (
            <div className="text-center pt-2">
              <button
                onClick={() => loadData(selectedAccount, nextPageToken)}
                disabled={loading}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
              >
                {loading ? 'Yükleniyor...' : 'Daha Fazla Yükle (Tüm Drive)'}
              </button>
            </div>
          )}
        </>
      )}

      {type === 'photos' && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {items.map((item) => (
            <div key={item.id} className="border rounded-xl overflow-hidden bg-slate-50">
              <div className="aspect-square bg-slate-200 overflow-hidden">
                <img src={`${item.mediaFile?.baseUrl}=w400-h400`} alt={item.mediaFile?.filename || 'Fotoğraf'} loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div className="p-2 text-[11px] text-slate-700 truncate bg-white">{item.mediaFile?.filename || 'Medya'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
