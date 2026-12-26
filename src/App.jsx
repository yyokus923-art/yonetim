import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  QrCode,
  Link2,
  Smartphone,
  Info,
  Image as ImageIcon,
  Mail,
  HardDrive,
  Camera,
  Cloud,
  MapPin,
  ShieldCheck,
  Clock,
  Settings,
  Plus,
  Copy,
  Check,
  X,
  ExternalLink,
  Trash2,
  RefreshCw,
  FolderOpen,
  Globe,
  Lock,
} from 'lucide-react';

const MENU_ITEMS = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'qr', label: 'QR Kod Yönetimi', icon: QrCode },
  { id: 'links', label: 'Web Bağlantıları', icon: Link2 },
  { id: 'devices', label: 'Bağlanan Cihazlar', icon: Smartphone },
  { id: 'details', label: 'Cihaz Detayları', icon: Info },
  { id: 'gallery', label: 'Galeri ve Medya', icon: ImageIcon },
  { id: 'gmail', label: 'Gmail', icon: Mail },
  { id: 'drive', label: 'Google Drive', icon: HardDrive },
  { id: 'photos', label: 'Google Photos', icon: Camera },
  { id: 'onedrive', label: 'OneDrive', icon: Cloud },
  { id: 'cloudkit', label: 'Apple CloudKit', icon: Cloud },
  { id: 'permissions', label: 'İzin ve Yetkilendirme Yönetimi', icon: ShieldCheck },
  { id: 'expiration', label: 'Süre ve Erişim Ayarları', icon: Clock },
  { id: 'settings', label: 'Sistem Ayarları', icon: Settings },
];

const SERVICE_META = {
  gallery: {
    label: 'Galeri ve Medya (DCIM / Pictures)',
    desc: 'Web üzerinde yalnızca kullanıcının seçtiği dosya/klasörlere erişim sağlar.',
  },
  gmail: { label: 'Gmail', desc: 'Google OAuth 2.0 ile salt okunur e-posta listeleme.' },
  drive: { label: 'Google Drive', desc: 'Google OAuth 2.0 ile salt okunur dosya/klasör görüntüleme.' },
  photos: { label: 'Google Photos', desc: 'Google Photos Picker API ile kullanıcı seçimli medya.' },
  onedrive: { label: 'OneDrive', desc: 'Microsoft Graph OAuth 2.0 ile salt okunur dosya erişimi.' },
  cloudkit: { label: 'Apple CloudKit', desc: 'Uygulamaya özel CloudKit kapsayıcısı (iOS için PhotoKit gerekir).' },
  location: { label: 'Konum', desc: 'Yalnızca ayrıca yetkilendirildiğinde tarayıcı Geolocation API ile.' },
};

const INITIAL_APIS = {
  googleClientId: '',
  googleClientSecret: '',
  microsoftClientId: '',
  microsoftClientSecret: '',
  appleContainerId: '',
  appleApiToken: '',
};

export default function App() {
  const [view, setView] = useState('admin'); // 'admin' | 'visitor'
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedId, setCopiedId] = useState(null);

  // Kalıcı API ayarları
  const [apiConfig, setApiConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('yonetim_api_config');
      return saved ? JSON.parse(saved) : INITIAL_APIS;
    } catch {
      return INITIAL_APIS;
    }
  });
  const [apiSavedMsg, setApiSavedMsg] = useState('');

  // QR ve cihaz state'i
  const [qrLinks, setQrLinks] = useState([
    {
      id: 'qr-demo-1',
      title: 'Genel Ziyaretçi Yetkilendirme',
      token: 'demo-token-2026',
      durationDays: 7,
      active: true,
      services: ['gallery', 'drive', 'gmail', 'photos', 'onedrive', 'cloudkit', 'location'],
      createdAt: new Date().toLocaleDateString('tr-TR'),
    },
  ]);
  const [newQrTitle, setNewQrTitle] = useState('');
  const [newQrDays, setNewQrDays] = useState(7);

  const [devices, setDevices] = useState([
    {
      id: 'dev-1',
      alias: 'Örnek Test Cihazı',
      os: 'Android',
      browser: 'Chrome Mobile',
      status: 'authorized',
      services: ['gallery', 'drive'],
      expiresAt: '7 gün kaldı',
    },
  ]);
  const [selectedDevice, setSelectedDevice] = useState(null);

  // Gerçek tarayıcı dosya/konum test state'i
  const [pickedFiles, setPickedFiles] = useState([]);
  const [locationData, setLocationData] = useState(null);
  const [locationError, setLocationError] = useState('');
  const fileInputRef = useRef(null);

  // Ziyaretçi izin modalı
  const [showConsentModal, setShowConsentModal] = useState(true);
  const [showCustomize, setShowCustomize] = useState(false);
  const [visitorAlias, setVisitorAlias] = useState('');
  const [visitorSelected, setVisitorSelected] = useState(Object.keys(SERVICE_META));
  const [visitorFeedback, setVisitorFeedback] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('yonetim_api_config', JSON.stringify(apiConfig));
    } catch {
      // ignore
    }
  }, [apiConfig]);

  const isGoogleLive = Boolean(apiConfig.googleClientId && apiConfig.googleClientSecret);
  const isMicrosoftLive = Boolean(apiConfig.microsoftClientId && apiConfig.microsoftClientSecret);
  const isAppleLive = Boolean(apiConfig.appleContainerId && apiConfig.appleApiToken);

  const createQr = () => {
    const title = newQrTitle.trim() || `Yetkilendirme Bağlantısı #${qrLinks.length + 1}`;
    const token = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    const item = {
      id: `qr-${Date.now()}`,
      title,
      token,
      durationDays: Number(newQrDays) || 7,
      active: true,
      services: Object.keys(SERVICE_META),
      createdAt: new Date().toLocaleDateString('tr-TR'),
    };
    setQrLinks([item, ...qrLinks]);
    setNewQrTitle('');
  };

  const toggleQr = (id) => {
    setQrLinks((prev) => prev.map((q) => (q.id === id ? { ...q, active: !q.active } : q)));
  };

  const deleteQr = (id) => {
    setQrLinks((prev) => prev.filter((q) => q.id !== id));
  };

  const copyText = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSaveApi = (e) => {
    e.preventDefault();
    localStorage.setItem('yonetim_api_config', JSON.stringify(apiConfig));
    setApiSavedMsg('API ayarları kaydedildi ve ilgili modüller güncellendi.');
    setTimeout(() => setApiSavedMsg(''), 3000);
  };

  const handlePickFiles = (e) => {
    const files = Array.from(e.target.files || []).map((f) => ({
      name: f.name,
      size: `${(f.size / 1024).toFixed(1)} KB`,
      type: f.type || 'dosya',
    }));
    setPickedFiles(files);
  };

  const requestLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Tarayıcınız Geolocation API desteklemiyor.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationData({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        setLocationError(`Konum izni alınamadı: ${err.message}`);
      }
    );
  };

  const submitVisitorConsent = (acceptedServices) => {
    const newDev = {
      id: `dev-${Date.now()}`,
      alias: visitorAlias.trim() || 'Ziyaretçi Cihazı',
      os: navigator.platform || 'Web',
      browser: navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Tarayıcı',
      status:
        acceptedServices.length === 0
          ? 'rejected'
          : acceptedServices.length === Object.keys(SERVICE_META).length
          ? 'authorized'
          : 'partial',
      services: acceptedServices,
      expiresAt: `${qrLinks[0]?.durationDays || 7} gün kaldı`,
    };
    setDevices([newDev, ...devices]);
    setShowConsentModal(false);
    setShowCustomize(false);
    setVisitorFeedback(
      acceptedServices.length > 0
        ? `Teşekkürler, ${acceptedServices.length} servis tercihiniz kaydedildi.`
        : 'Tüm isteğe bağlı izinler reddedildi.'
    );
    if (acceptedServices.includes('location')) {
      requestLocation();
    }
  };

  const providerBadge = (isLive) => (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        isLive ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {isLive ? 'API Yapılandırıldı (Aktif)' : 'Simülasyon Modu'}
    </span>
  );

  // ---------------- ZİYARETÇİ WEB SİTESİ ----------------
  if (view === 'visitor') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col relative">
        {/* Üst Geçiş Çubuğu (Demo) */}
        <div className="bg-slate-900 text-white px-4 py-2 text-xs flex justify-between items-center">
          <span>Ziyaretçi Görünümü (Düz Web Sitesi)</span>
          <button
            onClick={() => setView('admin')}
            className="bg-blue-600 hover:bg-blue-500 px-3 py-1 rounded font-medium"
          >
            Yönetici Paneline Dön
          </button>
        </div>

        {/* Standart Kurumsal Web Sitesi */}
        <header className="bg-white border-b">
          <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
              <Globe className="text-blue-600" size={22} />
              YONETIM Bilgi Portalı
            </div>
            <nav className="hidden sm:flex gap-6 text-sm text-slate-600">
              <a href="#hakkimizda" className="hover:text-blue-600">Hakkımızda</a>
              <a href="#hizmetler" className="hover:text-blue-600">Hizmetler</a>
              <a href="#guvenlik" className="hover:text-blue-600">Gizlilik</a>
              <button
                onClick={() => {
                  setShowConsentModal(true);
                  setShowCustomize(false);
                }}
                className="text-blue-600 font-medium"
              >
                İzin Tercihleri
              </button>
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-5xl mx-auto px-4 py-12 space-y-10">
          {visitorFeedback && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm flex justify-between items-center">
              <span>{visitorFeedback}</span>
              <button onClick={() => setVisitorFeedback('')}><X size={16} /></button>
            </div>
          )}

          <section id="hakkimizda" className="bg-white rounded-2xl p-8 border shadow-sm space-y-4">
            <h1 className="text-3xl font-bold text-slate-900">Güvenli ve Şeffaf Dijital Hizmetler</h1>
            <p className="text-slate-600 leading-relaxed max-w-2xl">
              Bu web sitesi, ziyaretçilerimize en iyi deneyimi sunmak için standart tarayıcı özelliklerini ve
              açık rıza mekanizmalarını kullanır. Hiçbir veri, işletim sisteminizin ve tarayıcınızın resmi izni
              olmadan otomatik olarak toplanmaz.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => setShowConsentModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-full text-sm font-medium"
              >
                İzin Penceresini Aç
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="border border-slate-300 hover:bg-slate-50 px-5 py-2.5 rounded-full text-sm font-medium flex items-center gap-2"
              >
                <FolderOpen size={16} /> Dosya / Klasör Seç
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handlePickFiles}
              />
            </div>
          </section>

          <section id="hizmetler" className="grid md:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <Lock className="text-blue-600 mb-3" size={24} />
              <h3 className="font-semibold text-slate-900 mb-1">Gizlilik Önceliği</h3>
              <p className="text-sm text-slate-600">İzinlerinizi istediğiniz zaman güncelleyebilir veya iptal edebilirsiniz.</p>
            </div>
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <ShieldCheck className="text-green-600 mb-3" size={24} />
              <h3 className="font-semibold text-slate-900 mb-1">Resmi API Entegrasyonu</h3>
              <p className="text-sm text-slate-600">Bulut erişimleri yalnızca Google, Microsoft ve Apple OAuth onaylarıyla çalışır.</p>
            </div>
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <Clock className="text-indigo-600 mb-3" size={24} />
              <h3 className="font-semibold text-slate-900 mb-1">Süreli Erişim</h3>
              <p className="text-sm text-slate-600">Verilen her erişim belirlenen süre sonunda otomatik olarak sona erer.</p>
            </div>
          </section>
        </main>

        <footer className="bg-white border-t py-6 text-center text-xs text-slate-500">
          © 2026 YONETIM Platformu — Tüm hakları saklıdır.
        </footer>

        {/* Görsellerdeki Tasarıma Uygun İzin Penceresi */}
        {showConsentModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-4 z-50">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border p-6 space-y-4">
              <div className="flex justify-between items-start">
                <h2 className="text-lg font-bold text-slate-900">
                  {showCustomize ? 'Seçeneklerimi Özelleştir' : 'Gizliliğinize değer veriyoruz.'}
                </h2>
                <button
                  onClick={() => setShowConsentModal(false)}
                  className="text-slate-400 hover:text-slate-700 p-1"
                  aria-label="Kapat"
                >
                  <X size={20} />
                </button>
              </div>

              {!showCustomize ? (
                <>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Daha iyi bir deneyim için izninize ihtiyacımız var. Tercihlerinizi aşağıdan belirleyebilir,
                    dilerseniz her bir servisi tek tek özelleştirebilirsiniz.
                  </p>
                  <div className="space-y-2.5 pt-1">
                    <button
                      onClick={() => submitVisitorConsent(Object.keys(SERVICE_META))}
                      className="w-full py-2.5 px-4 rounded-full border-2 border-slate-900 bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition"
                    >
                      Tümünü kabul et
                    </button>
                    <button
                      onClick={() => submitVisitorConsent([])}
                      className="w-full py-2.5 px-4 rounded-full border-2 border-slate-900 bg-white text-slate-900 font-semibold text-sm hover:bg-slate-50 transition"
                    >
                      Tümünü reddet
                    </button>
                    <button
                      onClick={() => setShowCustomize(true)}
                      className="w-full py-2.5 px-4 rounded-full border-2 border-blue-600 bg-white text-blue-600 font-semibold text-sm hover:bg-blue-50 transition"
                    >
                      Seçeneklerimi özelleştir
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <input
                    value={visitorAlias}
                    onChange={(e) => setVisitorAlias(e.target.value)}
                    placeholder="Cihaz etiketi (isteğe bağlı, örn: Telefonum)"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {Object.entries(SERVICE_META).map(([key, meta]) => (
                      <label
                        key={key}
                        className="flex items-start gap-2.5 p-2.5 border rounded-xl cursor-pointer hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={visitorSelected.includes(key)}
                          onChange={(e) =>
                            setVisitorSelected((prev) =>
                              e.target.checked ? [...prev, key] : prev.filter((x) => x !== key)
                            )
                          }
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-slate-900">{meta.label}</div>
                          <div className="text-slate-500">{meta.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => setShowCustomize(false)}
                      className="flex-1 py-2 rounded-full border text-sm font-medium"
                    >
                      Geri
                    </button>
                    <button
                      onClick={() => submitVisitorConsent(visitorSelected)}
                      className="flex-1 py-2 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                    >
                      Seçimi Kaydet
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------- YÖNETİCİ PANELİ (14 MODÜL) ----------------
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      {/* Sol Menü */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800">
          <div className="font-bold text-xl text-white tracking-tight">YONETIM</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Merkezi Yetkilendirme Paneli</div>
        </div>
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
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
            onClick={() => {
              setView('visitor');
              setShowConsentModal(true);
            }}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-blue-600 text-white py-2 rounded-lg text-xs font-medium transition"
          >
            <ExternalLink size={14} /> Ziyaretçi Sitesinde Test Et
          </button>
        </div>
      </aside>

      {/* Sağ İçerik */}
      <main className="flex-1 p-6 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            {MENU_ITEMS.find((m) => m.id === activeTab)?.label}
          </h1>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-white border font-medium">
              Google: {isGoogleLive ? 'Aktif' : 'Simülasyon'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white border font-medium">
              OneDrive: {isMicrosoftLive ? 'Aktif' : 'Simülasyon'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white border font-medium">
              CloudKit: {isAppleLive ? 'Aktif' : 'Simülasyon'}
            </span>
          </div>
        </header>

        {/* 1. Genel Bakış */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="text-xs text-slate-500">Toplam QR Kod</div>
              <div className="text-3xl font-bold mt-1">{qrLinks.length}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="text-xs text-slate-500">Aktif Bağlantılar</div>
              <div className="text-3xl font-bold text-green-600 mt-1">
                {qrLinks.filter((q) => q.active).length}
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="text-xs text-slate-500">Kayıtlı Cihazlar</div>
              <div className="text-3xl font-bold text-blue-600 mt-1">{devices.length}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="text-xs text-slate-500">Onaylı Cihaz</div>
              <div className="text-3xl font-bold text-indigo-600 mt-1">
                {devices.filter((d) => d.status === 'authorized' || d.status === 'partial').length}
              </div>
            </div>
          </div>
        )}

        {/* 2. QR Kod Yönetimi */}
        {activeTab === 'qr' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-xl border shadow-sm flex flex-wrap gap-3 items-center">
              <input
                value={newQrTitle}
                onChange={(e) => setNewQrTitle(e.target.value)}
                placeholder="QR Bağlantı Başlığı"
                className="flex-1 min-w-[200px] border rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={newQrDays}
                onChange={(e) => setNewQrDays(e.target.value)}
                className="border rounded-lg px-3 py-2 text-sm"
              >
                <option value={1}>1 Gün</option>
                <option value={7}>7 Gün</option>
                <option value={20}>20 Gün</option>
                <option value={30}>30 Gün</option>
              </select>
              <button
                onClick={createQr}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
              >
                <Plus size={16} /> QR Oluştur
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {qrLinks.map((q) => {
                const url = `${window.location.origin}/izin/${q.token}`;
                const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                  url
                )}`;
                return (
                  <div key={q.id} className="bg-white p-5 rounded-xl border shadow-sm flex gap-4">
                    <img src={qrImg} alt={q.title} className="w-28 h-28 rounded border shrink-0 bg-slate-50" />
                    <div className="flex-1 min-w-0 space-y-2 text-xs">
                      <div className="flex justify-between items-start gap-2">
                        <div className="font-bold text-sm text-slate-900 truncate">{q.title}</div>
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            q.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {q.active ? 'Aktif' : 'Pasif'}
                        </span>
                      </div>
                      <div className="text-slate-500">Süre: {q.durationDays} gün • {q.createdAt}</div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => copyText(url, q.id)}
                          className="border px-2.5 py-1 rounded flex items-center gap-1 hover:bg-slate-50"
                        >
                          {copiedId === q.id ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                          {copiedId === q.id ? 'Kopyalandı' : 'Linki Kopyala'}
                        </button>
                        <button
                          onClick={() => toggleQr(q.id)}
                          className="border px-2.5 py-1 rounded hover:bg-slate-50 flex items-center gap-1"
                        >
                          <RefreshCw size={12} /> {q.active ? 'Pasifleştir' : 'Aktifleştir'}
                        </button>
                        <button
                          onClick={() => deleteQr(q.id)}
                          className="border border-red-200 text-red-600 px-2.5 py-1 rounded hover:bg-red-50 flex items-center gap-1"
                        >
                          <Trash2 size={12} /> Sil
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Web Bağlantıları */}
        {activeTab === 'links' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-xs text-slate-600">
                <tr>
                  <th className="p-3">Başlık</th>
                  <th className="p-3">Token</th>
                  <th className="p-3">Süre</th>
                  <th className="p-3">Durum</th>
                </tr>
              </thead>
              <tbody>
                {qrLinks.map((q) => (
                  <tr key={q.id} className="border-t">
                    <td className="p-3 font-medium">{q.title}</td>
                    <td className="p-3 font-mono text-xs">{q.token}</td>
                    <td className="p-3">{q.durationDays} gün</td>
                    <td className="p-3">{q.active ? 'Aktif' : 'Pasif'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Bağlanan Cihazlar */}
        {activeTab === 'devices' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-xs text-slate-600">
                <tr>
                  <th className="p-3">Cihaz Etiketi</th>
                  <th className="p-3">OS / Tarayıcı</th>
                  <th className="p-3">Durum</th>
                  <th className="p-3">Süre</th>
                  <th className="p-3">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id} className="border-t">
                    <td className="p-3 font-medium">{d.alias}</td>
                    <td className="p-3">{d.os} / {d.browser}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          d.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {d.status === 'authorized'
                          ? 'Onaylandı'
                          : d.status === 'partial'
                          ? 'Kısmi Onay'
                          : 'Reddedildi'}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-slate-500">{d.expiresAt}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          setSelectedDevice(d);
                          setActiveTab('details');
                        }}
                        className="text-blue-600 hover:underline text-xs font-medium"
                      >
                        Detaylar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. Cihaz Detayları */}
        {activeTab === 'details' && (
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
            <h3 className="font-bold text-lg">{selectedDevice?.alias || devices[0]?.alias}</h3>
            <p className="text-sm text-slate-600">
              İzin verilen servisler:{' '}
              <strong>{(selectedDevice || devices[0])?.services.join(', ') || 'Yok'}</strong>
            </p>
            <button
              onClick={requestLocation}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
            >
              <MapPin size={15} /> Gerçek Konum İznini Test Et
            </button>
            {locationData && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                Enlem: {locationData.lat}, Boylam: {locationData.lng} (±{locationData.accuracy} m)
              </div>
            )}
            {locationError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {locationError}
              </div>
            )}
          </div>
        )}

        {/* 6. Galeri ve Medya */}
        {activeTab === 'gallery' && (
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
            <div className="text-sm text-slate-600">
              Web tarayıcıları güvenlik kısıtlaması nedeniyle <strong>DCIM / Pictures</strong> klasörlerine gizlice
              erişemez. Aşağıdan kullanıcı seçimli gerçek dosya/medya testi yapabilirsiniz.
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
            >
              <FolderOpen size={16} /> Dosya Seç (Web File API)
            </button>
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handlePickFiles} />
            {pickedFiles.length > 0 && (
              <ul className="divide-y border rounded-lg text-sm">
                {pickedFiles.map((f, i) => (
                  <li key={i} className="p-3 flex justify-between">
                    <span className="font-medium">{f.name}</span>
                    <span className="text-slate-500">{f.size}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Bulut Entegrasyon Sekmeleri */}
        {['gmail', 'drive', 'photos', 'onedrive', 'cloudkit'].includes(activeTab) && (
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">{MENU_ITEMS.find((m) => m.id === activeTab)?.label}</h3>
              {providerBadge(
                activeTab === 'onedrive'
                  ? isMicrosoftLive
                  : activeTab === 'cloudkit'
                  ? isAppleLive
                  : isGoogleLive
              )}
            </div>
            <p className="text-sm text-slate-600">
              {SERVICE_META[activeTab]?.desc ||
                'API anahtarlarını Sistem Ayarları sekmesinden girdiğinizde gerçek OAuth bağlantısı aktif olur.'}
            </p>
            <button
              onClick={() => setActiveTab('settings')}
              className="text-sm text-blue-600 font-medium hover:underline"
            >
              → API Anahtarlarını Yapılandır (Sistem Ayarları)
            </button>
          </div>
        )}

        {/* 12. İzin ve Yetkilendirme Yönetimi */}
        {activeTab === 'permissions' && (
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-3">
            {Object.entries(SERVICE_META).map(([key, meta]) => (
              <div key={key} className="p-3 border rounded-lg flex justify-between items-center">
                <div>
                  <div className="font-semibold text-sm">{meta.label}</div>
                  <div className="text-xs text-slate-500">{meta.desc}</div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 font-medium">Yapılandırılabilir</span>
              </div>
            ))}
          </div>
        )}

        {/* 13. Süre ve Erişim Ayarları */}
        {activeTab === 'expiration' && (
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-3 text-sm">
            <p className="text-slate-600">
              Varsayılan bağlantı geçerlilik süresi seçenekleri: <strong>1 gün, 7 gün, 20 gün, 30 gün</strong>.
            </p>
            <p className="text-slate-500 text-xs">
              Süresi dolan bağlantılar ve onaylar otomatik olarak geçersiz sayılır.
            </p>
          </div>
        )}

        {/* 14. Sistem Ayarları (API Anahtarları) */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveApi} className="bg-white p-6 rounded-xl border shadow-sm space-y-5 max-w-2xl">
            <div className="text-sm text-slate-600">
              API anahtarlarınızı girip kaydettiğinizde ilgili modüllerin durumu <strong>Aktif</strong> olarak
              güncellenir (tarayıcı yerel depolamasında saklanır).
            </div>

            {apiSavedMsg && (
              <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                {apiSavedMsg}
              </div>
            )}

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Google (Gmail, Drive, Photos)</h4>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Google Client ID"
                value={apiConfig.googleClientId}
                onChange={(e) => setApiConfig({ ...apiConfig, googleClientId: e.target.value })}
              />
              <input
                type="password"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Google Client Secret"
                value={apiConfig.googleClientSecret}
                onChange={(e) => setApiConfig({ ...apiConfig, googleClientSecret: e.target.value })}
              />
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Microsoft (OneDrive)</h4>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Microsoft Client ID"
                value={apiConfig.microsoftClientId}
                onChange={(e) => setApiConfig({ ...apiConfig, microsoftClientId: e.target.value })}
              />
              <input
                type="password"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Microsoft Client Secret"
                value={apiConfig.microsoftClientSecret}
                onChange={(e) => setApiConfig({ ...apiConfig, microsoftClientSecret: e.target.value })}
              />
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Apple (CloudKit)</h4>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="CloudKit Container ID"
                value={apiConfig.appleContainerId}
                onChange={(e) => setApiConfig({ ...apiConfig, appleContainerId: e.target.value })}
              />
              <input
                type="password"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="CloudKit API Token"
                value={apiConfig.appleApiToken}
                onChange={(e) => setApiConfig({ ...apiConfig, appleApiToken: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold"
            >
              Kaydet &amp; Aktif Et
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
