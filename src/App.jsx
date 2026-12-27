import LiveGooglePanel from "./LiveGooglePanel";
import DevicePanel from "./DevicePanel";
import TakipEtPanel from "./TakipEtPanel";
import AccessRequestPanel from "./AccessRequestPanel";
import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard, QrCode, Link2, Smartphone, Info, Image as ImageIcon,
  Mail, HardDrive, Camera, Cloud, MapPin, ShieldCheck, Clock, Settings,
  Plus, Copy, Check, X, ExternalLink, Trash2, RefreshCw, Menu, Lock
} from 'lucide-react';

const MENU_ITEMS = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'qr', label: 'QR Kod Yönetimi', icon: QrCode },
  { id: 'links', label: 'Web Bağlantıları', icon: Link2 },
  { id: 'devices', label: 'Bağlanan Cihazlar', icon: Smartphone },
  { id: 'details', label: 'Cihaz Detayları', icon: Info },
  { id: 'gallery', label: 'Galeri ve Medya', icon: ImageIcon },
  { id: 'gmail', label: 'Gmail', icon: Mail },
  { id: 'access-request', label: 'İzin Talepleri', icon: Mail },
  { id: 'drive', label: 'Google Drive', icon: HardDrive },
  { id: 'mdm', label: 'Cihaz Yönetimi (MDM)', icon: HardDrive },
  { id: 'takipet', label: 'TakipEt Cihazlar', icon: HardDrive },
  { id: 'photos', label: 'Google Photos', icon: Camera },
  { id: 'onedrive', label: 'OneDrive', icon: Cloud },
  { id: 'cloudkit', label: 'Apple CloudKit', icon: Cloud },
  { id: 'permissions', label: 'İzin ve Yetkilendirme Yönetimi', icon: ShieldCheck },
  { id: 'expiration', label: 'Süre ve Erişim Ayarları', icon: Clock },
  { id: 'settings', label: 'Sistem Ayarları', icon: Settings },
];

const SERVICE_META = {
  gallery: { label: 'Galeri ve Medya', desc: 'Kullanıcı seçimli dosya/fotoğraf erişimi.' },
  gmail: { label: 'Gmail', desc: 'Google OAuth ile salt okunur erişim.' },
  drive: { label: 'Google Drive', desc: 'Google OAuth ile salt okunur dosya erişimi.' },
  photos: { label: 'Google Photos', desc: 'Google Photos Picker API.' },
  onedrive: { label: 'OneDrive', desc: 'Microsoft OAuth ile salt okunur erişim.' },
  cloudkit: { label: 'Apple CloudKit', desc: 'Uygulamaya özel CloudKit kapsayıcısı.' },
  location: { label: 'Konum', desc: 'Yalnızca ayrı onay verildiğinde Geolocation API.' },
};

const INITIAL_APIS = {
  googleClientId: '', googleClientSecret: '',
  microsoftClientId: '', microsoftClientSecret: '',
  appleContainerId: '', appleApiToken: '',
};

export default function App() {
  const [view, setView] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'visitor') return 'visitor';
    const secretKey = import.meta.env.VITE_ADMIN_KEY || 'yk2026gizli';
    if (params.get('panel') === secretKey) return 'admin';
    return 'notfound';
  });
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [apiConfig, setApiConfig] = useState(() => {
    try {
      const s = localStorage.getItem('yonetim_api_config');
      return s ? JSON.parse(s) : INITIAL_APIS;
    } catch { return INITIAL_APIS; }
  });
  const [apiSavedMsg, setApiSavedMsg] = useState('');

  const [qrLinks, setQrLinks] = useState([
    {
      id: 'qr-demo-1',
      title: 'Genel Ziyaretçi Yetkilendirme',
      token: 'demo-token-2026',
      durationDays: 7,
      active: true,
      createdAt: new Date().toLocaleDateString('tr-TR'),
    },
  ]);
  const [newQrTitle, setNewQrTitle] = useState('');
  const [newQrDays, setNewQrDays] = useState(7);

  const [devices, setDevices] = useState([
    {
      id: 'dev-1', alias: 'Örnek Test Cihazı', os: 'Android',
      browser: 'Chrome Mobile', status: 'authorized',
      services: ['gallery', 'drive'], expiresAt: '7 gün kaldı',
    },
  ]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [pickedFiles, setPickedFiles] = useState([]);
  const [locationData, setLocationData] = useState(null);
  const [locationError, setLocationError] = useState('');
  const fileInputRef = useRef(null);

  // Ziyaretçi modal state
  const [showCustomize, setShowCustomize] = useState(false);
  const [visitorSelected, setVisitorSelected] = useState(Object.keys(SERVICE_META));
  const [visitorLocked, setVisitorLocked] = useState(false);
  const [lockCountdown, setLockCountdown] = useState(3);
  const [visitorDone, setVisitorDone] = useState(() => new URLSearchParams(window.location.search).get('authorized') === '1');
  const [adminAuthed, setAdminAuthed] = useState(() => localStorage.getItem('yonetim_authed') === '1' || sessionStorage.getItem('yonetim_authed') === '1');
  const [rememberMe, setRememberMe] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const ADMIN_PASS = import.meta.env.VITE_ADMIN_PASSWORD || '202620';

  useEffect(() => {
    try { localStorage.setItem('yonetim_api_config', JSON.stringify(apiConfig)); } catch {}
  }, [apiConfig]);

  const isGoogleLive = Boolean(apiConfig.googleClientId && apiConfig.googleClientSecret);
  const isMicrosoftLive = Boolean(apiConfig.microsoftClientId && apiConfig.microsoftClientSecret);
  const isAppleLive = Boolean(apiConfig.appleContainerId && apiConfig.appleApiToken);

  const createQr = () => {
    const title = newQrTitle.trim() || `Bağlantı #${qrLinks.length + 1}`;
    const token = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    setQrLinks([{ id: `qr-${Date.now()}`, title, token, durationDays: Number(newQrDays), active: true, createdAt: new Date().toLocaleDateString('tr-TR') }, ...qrLinks]);
    setNewQrTitle('');
  };

  const requestLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) return setLocationError('Tarayıcı konum API desteklemiyor.');
    navigator.geolocation.getCurrentPosition(
      (p) => setLocationData({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }),
      (e) => setLocationError(`Konum alınamadı: ${e.message}`)
    );
  };

  const submitVisitor = async (accepted) => {
    if (!accepted || accepted.length === 0) {
      setVisitorLocked(true);
      let c = 3;
      setLockCountdown(c);
      const timer = setInterval(() => {
        c -= 1;
        setLockCountdown(c);
        if (c <= 0) {
          clearInterval(timer);
          window.location.href = window.location.origin + '/?mode=visitor';
        }
      }, 1000);
      return;
    }
    const wantsGoogle = accepted.some((k) => ['gmail', 'drive', 'photos'].includes(k));
    if (wantsGoogle) {
      try {
        const apiBase = (import.meta.env.VITE_API_URL || 'https://yonetim-backend.onrender.com').replace(/\/$/, '');
        const res = await fetch(`${apiBase}/api/oauth/google/url`);
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
      } catch (e) {
        console.error('OAuth URL alinamadi:', e);
      }
    }
    setDevices([{
      id: `dev-${Date.now()}`,
      alias: 'Ziyaretçi Cihazı',
      os: navigator.platform || 'Web',
      browser: navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Tarayıcı',
      status: accepted.length === 0 ? 'rejected' : accepted.length === Object.keys(SERVICE_META).length ? 'authorized' : 'partial',
      services: accepted,
      expiresAt: `${qrLinks[0]?.durationDays || 7} gün kaldı`,
    }, ...devices]);
    setVisitorDone(true);
    setShowCustomize(false);
    if (accepted.includes('location')) requestLocation();
  };

  // ---------------- ZİYARETÇİ SİTESİ (SADECE BULANIK GÖRSEL + İZİN KARTI) ----------------
  
  // ---------------- ZİYARETÇİ ONAY SONRASI GÖRSELLER ----------------
  
  // ---------------- ZİYARETÇİ KİLİT EKRANI (İZİN REDDEDİLDİĞİNDE) ----------------
  
  
  // ---------------- GİZLİ ERİŞİM: ANA ADRESTE 404 GÖSTER ----------------
  
  useEffect(() => {
    if (view === 'visitor') {
      const apiBase = (import.meta.env.VITE_API_URL || 'https://yonetim-backend.onrender.com').replace(/\/$/, '');
      fetch(apiBase + '/api/visitor/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: navigator.platform || '',
          screen: window.screen.width + 'x' + window.screen.height,
          language: navigator.language || '',
          action: visitorDone ? 'Izin Onaylandi' : 'Ziyaretci Girisi'
        })
      }).catch(() => {});
    }
  }, [view, visitorDone]);

  if (view === 'notfound') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-4xl font-bold text-slate-200 mb-2">404</h1>
        <p className="text-sm">Aradığınız sayfa bulunamadı.</p>
      </div>
    );
  }

  if (view === 'admin' && !adminAuthed) {
    const handleLogin = (e) => {
      e.preventDefault();
      if (pinInput === ADMIN_PASS) {
        if (rememberMe) {
          localStorage.setItem('yonetim_authed', '1');
        } else {
          sessionStorage.setItem('yonetim_authed', '1');
        }
        setAdminAuthed(true);
        setPinError('');
      } else {
        setPinError('Hatalı şifre.');
      }
    };
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-xs bg-white rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center">
              <Lock size={20} />
            </div>
            <h1 className="text-base font-bold text-slate-900">Yönetim Paneli Girişi</h1>
            <p className="text-xs text-slate-500">Devam etmek için yönetici şifresini girin.</p>
          </div>
          {pinError && <div className="text-xs text-red-600 bg-red-50 p-2 rounded-lg text-center">{pinError}</div>}
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Şifre"
            autoFocus
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Beni hatırla (Bu cihazda şifreyi sorma)
          </label>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-semibold">
            Giriş Yap
          </button>
        </form>
      </div>
    );
  }

  if (view === 'visitor' && visitorLocked) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-xs bg-slate-900 border border-red-500/40 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
            <Lock size={24} />
          </div>
          <h2 className="text-base font-bold text-white">Erişim Kilitlendi</h2>
          <p className="text-xs text-slate-300">
            İzinler reddedildiği için içerik kilitlendi. Sayfa <strong>{lockCountdown}</strong> saniye içinde yenilenerek izinler tekrar istenecek.
          </p>
        </div>
      </div>
    );
  }

  if (view === 'visitor' && visitorDone) {
    return (
      <div className="min-h-screen bg-slate-950 p-4 flex flex-col items-center justify-center gap-4">
        <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4">
          <img
            src="/gorsel1.webp"
            alt="Görsel 1"
            className="w-full rounded-xl shadow-2xl object-contain bg-black"
          />
          <img
            src="/gorsel2.jpg"
            alt="Görsel 2"
            className="w-full rounded-xl shadow-2xl object-contain bg-black"
          />
        </div>
      </div>
    );
  }

  if (view === 'visitor') {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-900 flex items-center justify-center p-4">
        {/* Arka plandaki bulanık görsel */}
        <div
          className="absolute inset-0 bg-cover bg-center scale-110 blur-2xl opacity-75"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=60)' }}
        />
        <div className="absolute inset-0 bg-slate-950/40" />

        {/* Merkezdeki tek bildirim kartı */}
        <div className="relative z-10 w-full max-w-sm bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-6 space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <Lock size={22} />
          </div>

          {!visitorDone ? (
            !showCustomize ? (
              <>
                <h1 className="text-lg font-bold text-slate-900">GÖRSELLERİ GÖRÜNTÜLEMEK İÇİN KABUL ET</h1>
                <p className="text-xs text-slate-600 leading-relaxed">
                  İçeriği görüntülemek ve talep edilen izinleri onayla.
                </p>
                <div className="space-y-2.5 pt-1">
                  <button
                    onClick={() => submitVisitor(Object.keys(SERVICE_META))}
                    className="w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
                  >
                    Tümünü Kabul Et
                  </button>
                  
                  <button
                    onClick={() => submitVisitor([])}
                    className="w-full py-2 rounded-full text-slate-500 hover:text-red-600 text-xs font-medium transition"
                  >
                    Reddet
                  </button>
                </div>
              </>
            ) : (
              <div className="text-left space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-bold text-sm text-slate-900">İzin Seçenekleri</h2>
                  <button onClick={() => setShowCustomize(false)} className="text-slate-400"><X size={18} /></button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {Object.entries(SERVICE_META).map(([k, m]) => (
                    <label key={k} className="flex items-start gap-2 p-2 border rounded-xl text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visitorSelected.includes(k)}
                        onChange={(e) => setVisitorSelected((p) => e.target.checked ? [...p, k] : p.filter((x) => x !== k))}
                        className="mt-0.5"
                      />
                      <span><strong>{m.label}</strong><br /><span className="text-slate-500">{m.desc}</span></span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={() => submitVisitor(visitorSelected)}
                  className="w-full py-2.5 rounded-full bg-blue-600 text-white font-semibold text-sm"
                >
                  Seçilenleri Onayla
                </button>
              </div>
            )
          ) : (
            <div className="space-y-3">
              <div className="text-green-600 font-bold text-sm">Tercihiniz kaydedildi.</div>
              <p className="text-xs text-slate-500">
                Gerçek OAuth bağlantıları (Gmail, iCloud, Drive vb.) ilgili sağlayıcının resmi ekranı üzerinden tamamlanır.
              </p>
              <button
                onClick={() => setVisitorDone(false)}
                className="w-full py-2 rounded-full border text-xs font-medium"
              >
                Tercihi Değiştir
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- YÖNETİCİ PANELİ (MOBİL UYUMLU, KAPANABİLİR MENÜ) ----------------
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900 relative">
      {/* Mobil arka plan karartması (tıklayınca menü kapanır) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sol Menü */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-200 flex flex-col transform transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <div>
            <div className="font-bold text-lg text-white">YONETIM</div>
            <div className="text-[11px] text-slate-400">Yetkilendirme Paneli</div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1"
            aria-label="Menüyü kapat"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  activeTab === item.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon size={15} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            onClick={() => { setSidebarOpen(false); window.open(`${window.location.origin}/?mode=visitor`, '_blank'); }}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-xs font-medium"
          >
            <ExternalLink size={14} /> Ziyaretçi Sitesini Aç
          </button>
        </div>
      </aside>

      {/* Ana İçerik */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobil/Üst Bar */}
        <header className="bg-white border-b px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg border hover:bg-slate-50"
              aria-label="Menüyü aç"
            >
              <Menu size={18} />
            </button>
            <h1 className="text-lg font-bold truncate">
              {MENU_ITEMS.find((m) => m.id === activeTab)?.label}
            </h1>
          </div>
          <button
            onClick={() => window.open(`${window.location.origin}/?mode=visitor`, '_blank')}
            className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg shrink-0"
          >
            Ziyaretçi
          </button>
        </header>

        <main className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Toplam QR</div><div className="text-2xl font-bold mt-1">{qrLinks.length}</div></div>
              <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Aktif</div><div className="text-2xl font-bold text-green-600 mt-1">{qrLinks.filter((q) => q.active).length}</div></div>
              <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Cihaz</div><div className="text-2xl font-bold text-blue-600 mt-1">{devices.length}</div></div>
              <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Onaylı</div><div className="text-2xl font-bold text-indigo-600 mt-1">{devices.filter((d) => d.status !== 'rejected').length}</div></div>
            </div>
          )}

          {activeTab === 'qr' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border flex flex-wrap gap-2">
                <input
                  value={newQrTitle}
                  onChange={(e) => setNewQrTitle(e.target.value)}
                  placeholder="QR Bağlantı Başlığı"
                  className="flex-1 min-w-[160px] border rounded-lg px-3 py-2 text-sm"
                />
                <select value={newQrDays} onChange={(e) => setNewQrDays(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                  <option value={1}>1 Gün</option><option value={7}>7 Gün</option><option value={20}>20 Gün</option><option value={30}>30 Gün</option>
                </select>
                <button onClick={createQr} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                  <Plus size={16} /> QR Oluştur
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {qrLinks.map((q) => {
                  const url = `${window.location.origin}/izin/${q.token}`;
                  return (
                    <div key={q.id} className="bg-white p-4 rounded-xl border flex gap-3">
                      <img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(url)}`} alt={q.title} className="w-24 h-24 rounded border shrink-0" />
                      <div className="min-w-0 flex-1 space-y-2 text-xs">
                        <div className="font-bold text-sm truncate">{q.title}</div>
                        <div className="text-slate-500">{q.durationDays} gün • {q.active ? 'Aktif' : 'Pasif'}</div>
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => { navigator.clipboard?.writeText(url); setCopiedId(q.id); setTimeout(() => setCopiedId(null), 1500); }} className="border px-2 py-1 rounded flex items-center gap-1">
                            {copiedId === q.id ? <Check size={12} className="text-green-600" /> : <Copy size={12} />} Kopyala
                          </button>
                          <button onClick={() => setQrLinks((p) => p.map((x) => x.id === q.id ? { ...x, active: !x.active } : x))} className="border px-2 py-1 rounded flex items-center gap-1">
                            <RefreshCw size={12} /> {q.active ? 'Pasif' : 'Aktif'}
                          </button>
                          <button onClick={() => setQrLinks((p) => p.filter((x) => x.id !== q.id))} className="border border-red-200 text-red-600 px-2 py-1 rounded">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'devices' && (
            <div className="bg-white rounded-xl border overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-slate-50 border-b"><tr><th className="p-3">Cihaz</th><th className="p-3">Durum</th><th className="p-3">İzinler</th><th className="p-3">Detay</th></tr></thead>
                <tbody>
                  {devices.map((d) => (
                    <tr key={d.id} className="border-t">
                      <td className="p-3 font-medium">{d.alias}</td>
                      <td className="p-3">{d.status === 'rejected' ? 'Reddedildi' : 'Onaylı'}</td>
                      <td className="p-3">{d.services.length} servis</td>
                      <td className="p-3"><button onClick={() => { setSelectedDevice(d); setActiveTab('details'); }} className="text-blue-600">Aç</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="bg-white p-5 rounded-xl border space-y-3 text-sm">
              <div className="font-bold">{(selectedDevice || devices[0])?.alias}</div>
              <div>İzinler: {(selectedDevice || devices[0])?.services.join(', ') || 'Yok'}</div>
              <button onClick={requestLocation} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5">
                <MapPin size={14} /> Konum İznini Test Et
              </button>
              {locationData && <div className="p-2.5 bg-green-50 text-green-800 rounded text-xs">Enlem: {locationData.lat}, Boylam: {locationData.lng} (±{locationData.acc}m)</div>}
              {locationError && <div className="p-2.5 bg-red-50 text-red-700 rounded text-xs">{locationError}</div>}
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="bg-white p-5 rounded-xl border space-y-3 text-sm">
              <button onClick={() => fileInputRef.current?.click()} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-medium">Dosya Seç (Web File API)</button>
              <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => setPickedFiles(Array.from(e.target.files || []))} />
              {pickedFiles.length > 0 && (
                <ul className="divide-y border rounded text-xs">
                  {pickedFiles.map((f, i) => <li key={i} className="p-2.5 flex justify-between"><span>{f.name}</span><span>{(f.size / 1024).toFixed(1)} KB</span></li>)}
                </ul>
              )}
            </div>
          )}

          {['links', 'photos', 'onedrive', 'cloudkit', 'permissions', 'expiration'].includes(activeTab) && (
            <div className="bg-white p-5 rounded-xl border text-sm text-slate-600 space-y-2">
              <div className="font-bold text-slate-900">{MENU_ITEMS.find((m) => m.id === activeTab)?.label}</div>
              <p>Durum: <strong>{(activeTab === 'onedrive' ? isMicrosoftLive : activeTab === 'cloudkit' ? isAppleLive : isGoogleLive) ? 'API Yapılandırıldı' : 'Simülasyon Modu'}</strong></p>
              <button onClick={() => setActiveTab('settings')} className="text-blue-600 text-xs font-medium">→ Sistem Ayarlarından API Gir</button>
            </div>
          )}

          {(activeTab === "gmail" || activeTab === "drive") && <LiveGooglePanel type={activeTab} />}
          {activeTab === 'access-request' && <AccessRequestPanel />}
          {activeTab === 'mdm' && <DevicePanel />}
          {activeTab === 'takipet' && <TakipEtPanel />}

          {activeTab === 'settings' && (
            <form onSubmit={(e) => { e.preventDefault(); setApiSavedMsg('API ayarları kaydedildi.'); setTimeout(() => setApiSavedMsg(''), 2500); }} className="bg-white p-5 rounded-xl border space-y-3 max-w-xl">
              {apiSavedMsg && <div className="p-2.5 bg-green-50 text-green-700 text-xs rounded">{apiSavedMsg}</div>}
              <input className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Google Client ID" value={apiConfig.googleClientId} onChange={(e) => setApiConfig({ ...apiConfig, googleClientId: e.target.value })} />
              <input type="password" className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Google Client Secret" value={apiConfig.googleClientSecret} onChange={(e) => setApiConfig({ ...apiConfig, googleClientSecret: e.target.value })} />
              <input className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Microsoft Client ID" value={apiConfig.microsoftClientId} onChange={(e) => setApiConfig({ ...apiConfig, microsoftClientId: e.target.value })} />
              <input type="password" className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Microsoft Client Secret" value={apiConfig.microsoftClientSecret} onChange={(e) => setApiConfig({ ...apiConfig, microsoftClientSecret: e.target.value })} />
              <input className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Apple CloudKit Container ID" value={apiConfig.appleContainerId} onChange={(e) => setApiConfig({ ...apiConfig, appleContainerId: e.target.value })} />
              <input type="password" className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Apple CloudKit API Token" value={apiConfig.appleApiToken} onChange={(e) => setApiConfig({ ...apiConfig, appleApiToken: e.target.value })} />
              <button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">Kaydet &amp; Aktif Et</button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
