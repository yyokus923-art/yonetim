import React, { useState, useEffect } from 'react';
import {
  RefreshCw, ExternalLink, Download, Mail, HardDrive, Users,
  Image as ImageIcon, X, FileArchive, Trash2, Eye, FileText, Folder, File
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://yonetim-backend.onrender.com').replace(/\/$/, '');

export default function LiveGooglePanel({ type }) {
  const [accounts, setAccounts] = useState([]);
  const [requestTargetEmail, setRequestTargetEmail] = useState("");
  const [requestResult, setRequestResult] = useState(null);
  const [requestLoading, setRequestLoading] = useState(false);

  const sendAccessRequest = async (sendEmail = true) => {
    if (!requestTargetEmail.includes("@")) return alert("Geçerli bir Gmail adresi girin");
    setRequestLoading(true);
    setRequestResult(null);
    try {
      const r = await fetch("https://yonetim-backend.onrender.com/api/google/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetEmail: requestTargetEmail.trim(),
          senderAccount: selectedAccount || undefined,
          sendEmail
        })
      });
      const data = await r.json();
      setRequestResult(data);
    } catch (e) {
      alert("Hata: " + e.message);
    } finally {
      setRequestLoading(false);
    }
  };

  const [selectedAccount, setSelectedAccount] = useState('');
  const [items, setItems] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pickerSession, setPickerSession] = useState(null);
  const [driveFilter, setDriveFilter] = useState('all'); // all | images | backups | docs | folders
  const [previewItem, setPreviewItem] = useState(null);

  const [selectedEmail, setSelectedEmail] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);

  const openEmail = async (msgId) => {
    setEmailLoading(true);
    setError('');
    try {
      const acctParam = selectedAccount ? `?account=${encodeURIComponent(selectedAccount)}` : '';
      const res = await fetch(`${API_BASE}/api/google/gmail/message/${msgId}${acctParam}`);
      if (!res.ok) throw new Error('Alinamadi');
      const data = await res.json();
      setSelectedEmail(data);
    } catch {
      setError('E-posta içeriği açılamadı.');
    } finally {
      setEmailLoading(false);
    }
  };

  const deleteEmail = async (msgId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Bu e-postayı Çöp Kutusuna taşımak istiyor musunuz?')) return;
    try {
      const acctParam = selectedAccount ? `?account=${encodeURIComponent(selectedAccount)}` : '';
      const res = await fetch(`${API_BASE}/api/google/gmail/message/${msgId}${acctParam}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(d.error || 'E-posta silinemedi.');
        return;
      }
      setItems((prev) => prev.filter((m) => m.id !== msgId));
      if (selectedEmail?.id === msgId) setSelectedEmail(null);
    } catch {
      alert('Silme işlemi sırasında hata oluştu.');
    }
  };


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

  const loadData = async (acct = selectedAccount, pageToken = null, loadAll = false) => {
    if (type === 'photos') return;
    setLoading(true);
    setError('');
    try {
      const endpoint = type === 'gmail' ? '/api/google/gmail/messages' : '/api/google/drive/files';
      const params = new URLSearchParams();
      if (acct) params.set('account', acct);
      if (pageToken) params.set('pageToken', pageToken);
      if (loadAll) params.set('all', '1');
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

  useEffect(() => { loadAccounts(); }, []);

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

  const isBackupFile = (file) => {
    const n = (file.name || '').toLowerCase();
    const m = (file.mimeType || '').toLowerCase();
    return /\.(zip|rar|7z|tar|gz|bak|backup|db|sqlite|sql|apk|json|xml)$/.test(n) ||
      m.includes('zip') || m.includes('archive') || m.includes('compressed') || m.includes('android');
  };

  const filteredDriveItems = items.filter((file) => {
    if (type !== 'drive') return true;
    const m = (file.mimeType || '').toLowerCase();
    if (driveFilter === 'images') return m.startsWith('image/');
    if (driveFilter === 'backups') return isBackupFile(file);
    if (driveFilter === 'folders') return m === 'application/vnd.google-apps.folder';
    if (driveFilter === 'docs') return m.includes('pdf') || m.includes('document') || m.includes('sheet') || m.includes('text') || m.includes('word');
    return true;
  });

  const renderFileIcon = (file) => {
    const m = (file.mimeType || '').toLowerCase();
    if (m === 'application/vnd.google-apps.folder') return <Folder className="w-10 h-10 text-amber-500" />;
    if (isBackupFile(file)) return <FileArchive className="w-10 h-10 text-purple-600" />;
    if (m.includes('pdf') || m.includes('document') || m.includes('text') || m.includes('sheet')) return <FileText className="w-10 h-10 text-blue-600" />;
    return <File className="w-10 h-10 text-slate-500" />;
  };

  return (
    <div className="bg-white p-5 rounded-xl border space-y-4">

      <div className="mb-4 p-4 rounded-xl bg-slate-800/80 border border-slate-700">
        <div className="text-sm font-semibold text-white mb-2">İzin İstenilen Gmail Adresi</div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={requestTargetEmail}
            onChange={(e) => setRequestTargetEmail(e.target.value)}
            placeholder="ornek@gmail.com"
            className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-white text-sm"
          />
          <button
            onClick={() => sendAccessRequest(true)}
            disabled={requestLoading}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium disabled:opacity-50"
          >
            {requestLoading ? "Gönderiliyor..." : "İzin İste (Mail)"}
          </button>
          <button
            onClick={() => sendAccessRequest(false)}
            disabled={requestLoading}
            className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium disabled:opacity-50"
          >
            Link Üret
          </button>
        </div>
        {requestResult && (
          <div className="mt-3 p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 space-y-2">
            <div>
              {requestResult.sent
                ? "✅ İzin talebi e-postası gönderildi: " + requestResult.targetEmail
                : "ℹ️ Bağlantı oluşturuldu" + (requestResult.note ? " (" + requestResult.note + ")" : "")}
            </div>
            {requestResult.authUrl && (
              <div className="flex gap-2 items-center">
                <input
                  readOnly
                  value={requestResult.authUrl}
                  className="flex-1 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-[11px] text-slate-300"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(requestResult.authUrl)}
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                >
                  Kopyala
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          {type === 'gmail' && <Mail className="w-5 h-5 text-blue-600" />}
          {type === 'drive' && <HardDrive className="w-5 h-5 text-blue-600" />}
          {type === 'photos' && <ImageIcon className="w-5 h-5 text-blue-600" />}
          <span>
            {type === 'gmail' ? 'Gmail (Canlı)' : type === 'drive' ? `Google Drive (${filteredDriveItems.length} / ${items.length})` : 'Google Fotoğraflar (Picker API)'}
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
            <>
              {type === 'drive' && (
                <button
                  onClick={() => loadData(selectedAccount, null, true)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                >
                  Tüm Drive'ı Yükle
                </button>
              )}
              <button onClick={() => { loadAccounts(); loadData(selectedAccount); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Yenile
              </button>
            </>
          )}
          <button onClick={connectGoogle} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg">
            Google Bağla
          </button>
        </div>
      </div>

      {/* Drive Kategori Filtreleri */}
      {type === 'drive' && items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', 'Tümü'],
            ['images', 'Görseller'],
            ['backups', 'Yedek & Arşiv'],
            ['docs', 'Belgeler'],
            ['folders', 'Klasörler']
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setDriveFilter(key)}
              className={`px-3 py-1 rounded-full text-xs font-medium border ${
                driveFilter === key ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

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
            <div
              key={msg.id}
              onClick={() => openEmail(msg.id)}
              className="p-3 flex items-start justify-between gap-3 text-xs hover:bg-slate-50 cursor-pointer"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="font-semibold text-slate-900 truncate">{getHeader(msg.headers, 'Subject') || '(Konusuz)'}</div>
                <div className="text-slate-500 truncate">{getHeader(msg.headers, 'From')} • {getHeader(msg.headers, 'Date')}</div>
                <div className="text-slate-600 line-clamp-2">{msg.snippet}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={(e) => { e.stopPropagation(); openEmail(msg.id); }}
                  className="p-1.5 rounded-lg border text-blue-600 hover:bg-blue-50"
                  title="Tamamını Oku"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => deleteEmail(msg.id, e)}
                  className="p-1.5 rounded-lg border text-red-600 hover:bg-red-50"
                  title="Sil (Çöp Kutusu)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {type === 'drive' && filteredDriveItems.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredDriveItems.map((file) => {
              const isImage = file.mimeType?.startsWith('image/');
              const acctParam = selectedAccount ? `account=${encodeURIComponent(selectedAccount)}` : '';
              const proxyUrl = `${API_BASE}/api/google/drive/file/${file.id}${acctParam ? '?' + acctParam : ''}`;
              const thumbUrl = file.thumbnailLink || proxyUrl;
              const downloadUrl = `${API_BASE}/api/google/drive/file/${file.id}?download=1${acctParam ? '&' + acctParam : ''}`;
              return (
                <div key={file.id} className="border rounded-xl overflow-hidden flex flex-col bg-slate-50">
                  <div
                    onClick={() => isImage && setPreviewItem({ name: file.name, fullUrl: proxyUrl, downloadUrl, webViewLink: file.webViewLink })}
                    className={`aspect-square bg-slate-100 flex flex-col items-center justify-center overflow-hidden gap-1 ${isImage ? 'cursor-zoom-in' : ''}`}
                  >
                    {isImage ? (
                      <img src={thumbUrl} alt={file.name} loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        {renderFileIcon(file)}
                        <span className="text-[10px] font-semibold text-slate-500 px-2 text-center uppercase">
                          {file.name?.split('.').pop() || 'DOSYA'}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="p-2.5 space-y-2 text-xs flex-1 flex flex-col justify-between bg-white">
                    <div>
                      <div className="font-semibold text-slate-900 truncate" title={file.name}>{file.name}</div>
                      <div className="text-slate-400 text-[11px]">
                        {file.size ? `${(Number(file.size) / 1024).toFixed(1)} KB` : (file.mimeType === 'application/vnd.google-apps.folder' ? 'Klasör' : '')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {file.mimeType !== 'application/vnd.google-apps.folder' && (
                        <a href={downloadUrl} download={file.name} className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
                          <Download className="w-3 h-3" /> İndir
                        </a>
                      )}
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
                onClick={() => loadData(selectedAccount, nextPageToken, false)}
                disabled={loading}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
              >
                {loading ? 'Yükleniyor...' : 'Sonraki 100 Dosyayı Yükle'}
              </button>
            </div>
          )}
        </>
      )}

      {type === 'photos' && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {items.map((item) => {
            const thumb = `${item.mediaFile?.baseUrl}=w400-h400`;
            const full = `${item.mediaFile?.baseUrl}=w1600-h1600`;
            return (
              <div
                key={item.id}
                onClick={() => setPreviewItem({ name: item.mediaFile?.filename || 'Fotoğraf', fullUrl: full, downloadUrl: full })}
                className="border rounded-xl overflow-hidden bg-slate-50 cursor-zoom-in"
              >
                <div className="aspect-square bg-slate-200 overflow-hidden">
                  <img src={thumb} alt={item.mediaFile?.filename || 'Fotoğraf'} loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="p-2 text-[11px] text-slate-700 truncate bg-white">{item.mediaFile?.filename || 'Medya'}</div>
              </div>
            );
          })}
        </div>
      )}

      
      {/* Tam E-posta Okuma Modalı */}
      {(selectedEmail || emailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => !emailLoading && setSelectedEmail(null)}>
          <div className="bg-white w-full max-w-3xl max-h-[88vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between gap-2 bg-slate-50">
              <div className="font-bold text-slate-900 text-sm truncate">
                {emailLoading ? 'E-posta yükleniyor...' : (getHeader(selectedEmail?.headers, 'Subject') || '(Konusuz)')}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedEmail && (
                  <button
                    onClick={() => deleteEmail(selectedEmail.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Sil
                  </button>
                )}
                <button onClick={() => setSelectedEmail(null)} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {selectedEmail && !emailLoading && (
              <>
                <div className="px-4 py-2.5 bg-slate-50/60 border-b text-xs text-slate-600 space-y-0.5">
                  <div><strong>Kimden:</strong> {getHeader(selectedEmail.headers, 'From')}</div>
                  <div><strong>Kime:</strong> {getHeader(selectedEmail.headers, 'To')}</div>
                  <div><strong>Tarih:</strong> {getHeader(selectedEmail.headers, 'Date')}</div>
                </div>
                <div className="p-4 overflow-y-auto flex-1 text-sm text-slate-800 whitespace-pre-wrap break-words">
                  {selectedEmail.body?.includes('<') && selectedEmail.body?.includes('>')
                    ? <iframe title="email-body" srcDoc={selectedEmail.body} sandbox="allow-same-origin" className="w-full min-h-[55vh] border-0" />
                    : selectedEmail.body}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tam Ekran Görsel Önizleme (Lightbox) */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div className="w-full max-w-4xl flex items-center justify-between text-white mb-3" onClick={(e) => e.stopPropagation()}>
            <div className="text-sm font-medium truncate pr-4">{previewItem.name}</div>
            <div className="flex items-center gap-2">
              {previewItem.downloadUrl && (
                <a href={previewItem.downloadUrl} download={previewItem.name} className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-xs font-semibold">
                  <Download className="w-3.5 h-3.5" /> İndir
                </a>
              )}
              {previewItem.webViewLink && (
                <a href={previewItem.webViewLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs">
                  <ExternalLink className="w-3.5 h-3.5" /> Drive'da Aç
                </a>
              )}
              <button onClick={() => setPreviewItem(null)} className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg" title="Kapat">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <img
            src={previewItem.fullUrl}
            alt={previewItem.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
