# QWEROSY V4 — PHP → Netlify dosya bazlı geçiş denetimi

## Kapsam ve yöntem

Kaynak: `d.zip` (92 dosya; 53 PHP dosyası)  
Hedef: `QWEROSY_V4_FULL_NETLIFY.zip` (Netlify statik web + Functions)  
Netlify hedefindeki mevcut `public/`, CSS/JS ve araç HTML dosyaları temel alınmış; var olan araç arayüzleri yeniden tasarlanmadan korunmuştur.

**Durum kodları**
- **Statik eşdeğer:** PHP ile üretilen HTML, hedefte mevcut statik HTML olarak korunur.
- **Function:** PHP backend mantığı Node.js Netlify Function'a taşınır.
- **Shared:** Ortak PHP yardımcılarının karşılığı `_shared.mjs` ve ilgili function kodudur.
- **Devre dışı / platform:** Yerel dosya veya PHP runtime gerektirdiği için public deploy'a taşınmaz; güvenli platform karşılığı kullanılır.

## 1. Her PHP dosyası için dosya/bağımlılık matrisi

| Kaynak PHP | Amaç, girdi ve çıktı | Auth / session / CSRF | Dosya / DB I/O | Netlify karşılığı |
|---|---|---|---|---|
| `index.php` | Ana sayfayı üretir; `storage/cards.json` kartlarını yerleşik kartlarla birleştirip kategori HTML'i döndürür. | Yok | `storage/cards.json` okur. | `public/index.html`; özel kartlar `admin-api` içindeki `cards.public` aksiyonuyla Blobs'tan yüklenir. |
| `admin/index.php` | Yönetim giriş/kurulum/yönlendirme kararı. | Admin session | `storage/admin.json` okur. | `public/admin/index.html`; `admin-api` status kontrolü. |
| `admin/login.php` | Şifre formu; POST `password`; başarılı girişte dashboard'a yönlendirir. | Session, CSRF token, 5 başarısız denemede 5 dk bekleme. | `storage/admin.json` okur; session yazar. | `public/admin/login/index.html`; `admin-api` `login`; imzalı HttpOnly cookie, Blob tabanlı rate limit. |
| `admin/install.php` | İlk admin hesabını kurar; `password`, `confirm`. | Session + CSRF; mevcut hesap varsa kurulum kapalı. | `storage/admin.json` yazar. | `public/admin/install/index.html`; `admin-api` `setup`; `QWEROSY_SETUP_KEY` ile tek seferlik kurulum, bcrypt hash Blobs'ta. |
| `admin/dashboard.php` | Yönetim ana ekranı ve bağlantılar. | `require_admin()` | Yok. | `public/admin/dashboard/index.html`; status/session kontrolü. |
| `admin/cards.php` | Kart CRUD; ad, slug, açıklama, kategori, logo, ZIP yükleme/silme. | Admin session + CSRF. | `storage/cards.json` okur/yazar; ZIP'i web köküne çıkarır. | `admin-api` `cards.list/add/delete`, Blobs. **ZIP açma/çalıştırma taşınmadı:** Netlify deploy edilen statik dosyaları Function içinden değiştiremez; proje dosyası Git ile deploy edilir, kart bağlantısı panelden yönetilir. |
| `admin/events.php` | Son 500 audit olayını görüntüler. | Admin session. | MySQL `site_audit_events` SELECT. | `admin-api` `events.list`; Blobs `audit/events/<timestamp>-<uuid>`; event bazında ayrı Blob. |
| `admin/logout.php` | Session ve cookie temizler. | Admin session. | Session siler. | `admin-api` `logout`; imzalı cookie iptali. |
| `api/audit.php` | `status`, `consent`, `page_view/navigation/tool_query/game_action`; IP'yi HMAC ile özetler. | Session consent; consent yoksa olay reddedilir. | MySQL INSERT; db config'ten HMAC secret. | `audit.mjs`; imzalı oturum consent cookie, Blobs olay listesi, ham IP saklanmaz. |
| `app/auth.php` | `config.php` yükler ve PHP session başlatır. | PHP session. | Session cookie. | `_shared.mjs` `session()` / imzalı `qwerosy_admin` cookie. |
| `app/config.php` | App sabitleri, CSRF, admin kontrolü, güvenlik header'ları. | CSRF token, admin session. | `storage/` dizinini oluşturur; `admin.json` yolu. | `_shared.mjs`; `admin-api` status/login/setup; `_headers`. |
| `app/csrf.php` | Auth/config yükleyen ince uyumluluk katmanı. | Session/CSRF. | Yok. | `_shared.mjs` `csrfValid`; `x-csrf-token` başlığı. |
| `app/db.php` | PDO MySQL bağlantısı. | Yok; çağıran admin/audit yetkilendirir. | `storage/db-config.php` okur; MySQL bağlantısı açar. | PDO kaldırıldı; `@netlify/blobs` veri katmanı. |
| `app/dns_compat.php` | Eski DNS helper'a geriye dönük include. | Yok. | DNS resolver. | `dns-lookup.mjs` ve `url-analyze.mjs`; Cloudflare DoH + Node DNS. |
| `core/bootstrap.php` | Session, HTML escape, JSON read/write-lock helper'ları. | Session başlatma. | JSON dosyası okur/yazar, flock. | `_shared.mjs` JSON/Blob yardımcıları; statik HTML; Blobs `get/setJSON`. |
| `core/debug.php` | PHP hata loglama ve log dosyası helper'ları. | Yok. | `core/logs/php-error.log` yazar. | PHP debug endpoint/log dosyası deploy edilmez; Netlify Function `console`/platform logları. Hassas veriler loglanmaz. |
| `core/dns_compat.php` | DNS-over-HTTPS ve PHP DNS fallback helper'ları. | Yok. | Harici DNS HTTPS isteği. | `dns-lookup.mjs`, `url-analyze.mjs`; Cloudflare DoH, Node `dns/promises`. |
| `storage/db-config.php` | MySQL host/db/user/password ve IP HMAC secret. | Yok. | Hassas DB kimlik bilgisi içerir. | **Pakete taşınmaz.** `QWEROSY_SESSION_SECRET` ve `QWEROSY_SETUP_KEY`; audit HMAC aynı session secret ile türetilir. Kaynak DB parolası yenilenmeli. |
| `debug.php` | PHP ortamı, uzantı ve sistem kontrolleri. | Kaynakta admin koruması yok / doğrudan erişim riski. | Dosya sistemi ve PHP runtime bilgisi okur. | `410 Gone`; PHP debug bilgisi yayımlanmaz. |
| `dnslookup/api.php` | POST `domain`; A/AAAA/MX/NS/TXT/CAA/SOA DNS kayıtları JSON. | PHP session başına 12/dk rate limit; CSRF yok, oturum temelli limit. | DNS sorgusu; disk yazımı yok. | `dns-lookup.mjs`; aynı-origin kontrolü, IP bazlı 12/dk Blob rate limit, DoH. |
| `passguard/api_hash.php` | POST action `hash/verify`, password, algo/cost/hash; bcrypt/Argon2id JSON. | POST + same-origin; 15/dk rate limit. | Geçici bellek; parola kaydı yok. | `passguard-hash.mjs`; bcryptjs/hash-wasm, same-origin + Blob rate limit, no-store. |
| `passguard/api_cve.php` | POST `q`; NVD CVE search/detail ve EPSS. | POST + same-origin; 20/dk rate limit. | PHP temp dizininde 1 saat cache; NVD_API_KEY opsiyonel. | `passguard-cve.mjs`; Blobs 1 saat cache, `NVD_API_KEY` destekli, same-origin + rate limit. |
| `passguard/lib.php` | JSON header/response, POST, origin, rate limit, HTTPS GET helper'ları. | Same-origin; IP bazlı limit. | Temp dosya rate-limit/cache. | `_shared.mjs`; Function `fetch`, Blobs rate limit. |
| `urllogger/api_analyze.php` | POST URL; DNS A/AAAA/NS/MX/TXT, HTTP(S) HEAD/range, TLS, header, skor ve IP provider verisi. | POST; oturum/CSRF yok. | Harici DNS, hedef HTTP(S), ipwho.is. | `url-analyze.mjs`; Node DNS, genel IP doğrulama/pin, sadece HTTP/80 veya HTTPS/443, redirect takip etmez, same-origin + rate limit. |
| `urllogger/api_domain.php` | POST domain; IANA bootstrap ve yetkili RDAP, registrar/tarih/ns/status/redaction. | POST; oturum/CSRF yok. | IANA ve RDAP HTTPS. | `url-domain.mjs`; IANA/RDAP, redacted alanlar ve gizlilik notu; same-origin + rate limit. |
| `urllogger/net_helpers.php` | Alan adı doğrulama, public IP çözme, pinned HTTP, TLS sertifika parse/expiry. | Yok. | DNS ve hedefe ağ soketi/cURL. | `url-analyze.mjs`; Node `dns`, `https/http`, `ipaddr.js`; private/reserved IP engeli ve sabitlenmiş IP isteği. |
| `colorstudio/index.php` | HEX/RGB/HSL renk dönüşüm arayüzü. | Yok. | Tarayıcı belleği. | `public/colorstudio/index.html`; client-side JS. |
| `cyberencoder/index.php` | Base64/Hex/Binary/URL ve hash dönüştürücü. | Yok. | Tarayıcı belleği/Web Crypto. | `public/cyberencoder/index.html`; client-side JS. |
| `diff-studio/index.php` | İki metni satır bazında karşılaştırma. | Yok. | Tarayıcı belleği. | `public/diff-studio/index.html`; client-side JS. |
| `dnslookup/index.php` | DNS sorgu formu ve sonuç tablosu. | Ziyaretçi. | `api.php` çağrısı. | `public/dnslookup/index.html`; `/.netlify/functions/dns-lookup`. |
| `format-rehberi/index.php` | Dosya formatları rehber sayfası. | Yok. | Yok. | `public/format-rehberi/index.html`. |
| `hash-lab/index.php` | Metin/dosya SHA-256/384/512 hesaplama ve karşılaştırma. | Yok. | Tarayıcı belleği. | `public/hash-lab/index.html`; Web Crypto. |
| `header-inspector/index.php` | Yapıştırılan response header metnini analiz eder. | Yok. | Tarayıcı belleği. | `public/header-inspector/index.html`. |
| `jsonstudio/index.php` | JSON parse/format/minify/sıralama. | Yok. | Tarayıcı belleği. | `public/jsonstudio/index.html`. |
| `jwt-inspector/index.php` | JWT header/payload decode ve zaman claim gösterimi; imza doğrulamaz. | Yok. | Tarayıcı belleği. | `public/jwt-inspector/index.html`. |
| `notepad/index.php` | Not defteri arayüzü; kaynakta sayfa belleği. | Yok. | Tarayıcı belleği; sunucu dosyası yok. | `public/notepad/index.html`; client-side, kalıcı sunucu kaydı yok. |
| `passgen/index.php` | Web Crypto parola üretici. | Yok. | Tarayıcı belleği. | `public/passgen/index.html`. |
| `pomodoro/index.php` | Odak/mola zamanlayıcısı. | Yok. | Tarayıcı belleği. | `public/pomodoro/index.html`. |
| `privacy/index.php` | Veri işleme ve araç gizliliği sayfası. | Yok. | Yok. | `public/privacy/index.html`; audit onayı metni de güncellendi. |
| `pulse/index.php` | Ağ/performance teşhis arayüzü; tarayıcıdan test ve metrik gösterimi. | Yok. | Tarayıcı ağ istekleri/bellek; kaynak dosya yazımı yok. | `public/pulse/index.html`; client-side. |
| `qrstudio/index.php` | QR üretim ve PNG çıktı. | Yok. | Tarayıcı belleği/canvas. | `public/qrstudio/index.html`. |
| `regextester/index.php` | Regex eşleşme testi; worker kullanımı. | Yok. | Tarayıcı belleği/Worker. | `public/regextester/index.html` + `worker.js`. |
| `son-hesap/index.php` | Olasılık eğitim simülasyonu. | Yok. | Tarayıcı belleği. | `public/son-hesap/index.html`. |
| `subnetcalc/index.php` | IPv4/CIDR hesaplayıcı. | Yok. | Tarayıcı belleği. | `public/subnetcalc/index.html`. |
| `taskboard/index.php` | Görev panosu; sayfa açıkken bellek içi görevler. | Yok. | Kaynak sürümde browser state; server dosyası yok. | `public/taskboard/index.html`. |
| `timestamp/index.php` | Unix timestamp/tarih dönüşümü. | Yok. | Tarayıcı belleği. | `public/timestamp/index.html`. |
| `url-check/index.php` | URL risk işaretlerini yerel sezgisel kontrol eder. | Yok. | Tarayıcı belleği; hedefe bağlanmaz. | `public/url-check/index.html`. |
| `uuid-lab/index.php` | UUID v4 üretici. | Yok. | Web Crypto. | `public/uuid-lab/index.html`. |
| `Deneme/index.php` | Animasyon sayfası bağlantıları. | Yok. | Yok. | `public/Deneme/index.html`. |
| `Deneme/page.php` | Canvas animasyonları için ortak HTML iskeleti. | Yok. | `engine.js` ve seçilen animasyon JS dosyasını yükler. | `public/Deneme/page.html` ve özel statik animasyon HTML sayfaları. |
| `Deneme/diamond_ring.php` | Pırlanta yüzük animasyonu wrapper'ı. | Yok. | `diamond_ring.js` yükler. | `public/Deneme/diamond_ring.html` + `diamond_ring.js`. |
| `Deneme/lily_bouquet.php` | Lilyum buketi animasyonu wrapper'ı. | Yok. | `lily_bouquet.js` yükler. | `public/Deneme/lily_bouquet.html` + JS. |
| `Deneme/love_heart.php` | Dönen kalp animasyonu wrapper'ı. | Yok. | `love_heart.js` yükler. | `public/Deneme/love_heart.html` + JS. |

## 2. PHP olmayan kaynaklar ve dönüşümleri

| Kaynak | İşlev | Netlify hedefi |
|---|---|---|
| `.htaccess` | Gizli klasörleri engelleme, log/SQL/config koruma, 404/403, güvenlik başlıkları, sıkıştırma/cache, eski yolları kapatma. | `netlify.toml` redirects + `public/_headers`; `app/`, `core/`, `storage/`, `database/` kaynakları `public/` içine kopyalanmaz. InfinityFree tarafından eklenmiş `/yönetim/` dış yönlendirmesi hosting yönetimli kural olduğu için Netlify’a taşınmadı. |
| `app/.htaccess`, `core/.htaccess`, `storage/.htaccess` | Kaynak PHP/config klasörlerine HTTP erişimini kapatır. | Bu klasörler yayımlanan `public/` altında bulunmaz; yalnızca gereken JS/HTML dosyaları public'e alınır. |
| `core/logs/.htaccess`, `core/logs/php-error.log` | PHP loglarını korur. | Log dosyası dağıtılmaz; Netlify platform logs. |
| `son-hesap/.htaccess` | DB config ve debug log erişimini kapatır. | DB/debug dosyaları public'e alınmaz. |
| `database/schema.sql` | `site_audit_events` tablosu: created_at, ip_hash, event_type, page_path, target, query_value, user_agent ve indeksler. | Blobs `audit/events/<timestamp>-<uuid>` anahtarlarında her kayıt aynı alanları JSON nesnesi olarak taşır; son 500 kayıt tutulur. |
| `storage/admin.json` | bcrypt password_hash ve created_at. | Blobs `admin/account`; istenirse eski `password_hash` değeri `QWEROSY_ADMIN_PASSWORD_HASH` env değişkenine elle taşınabilir. |
| `storage/cards.json` | Özel kart dizisi. | `netlify/data/cards.seed.mjs` ilk seed; Blobs `site/cards` kalıcı kaydı. |
| `assets/css/admin.css` | Yönetim arayüzü görünümü. | `public/assets/css/admin.css`. |
| `assets/js/audit.js` | Consent ve event tracking istemcisi. | `public/assets/js/audit.js`; endpoint `/.netlify/functions/audit`. |
| `assets/js/app.js`, `home.js`, `qwerosy.js` | Ana sayfa ve ortak UI. | Netlify'daki mevcut JS korunur; `qwerosy.js` Blobs özel kartlarını yükleyecek şekilde genişletilir. |
| `assets/css/*` | Ana site ve araç stilleri. | Mevcut Netlify V4 CSS dosyaları korunur. |
| `database/schema.sql` | MySQL şeması. | Netlify Blobs veri modeli; harici SQL sunucusu zorunlu değil. |

## 3. Netlify Function / istemci sözleşmeleri

| Function | HTTP / input | Output / koruma |
|---|---|---|
| `dns-lookup.mjs` | POST form-data veya URL-encoded `domain` | `{ok,domain,records,message}`; 12 istek/dk/IP, same-origin. |
| `passguard-hash.mjs` | POST `action=hash|verify`, `password`, `algo`, `cost`, `hash` | bcrypt/Argon2id JSON; 15 istek/dk/IP, same-origin, no-store. |
| `passguard-cve.mjs` | POST `q` | `{ok,mode,nvd,epss,cached}`; 20 istek/dk/IP, NVD API key, Blobs cache. |
| `url-analyze.mjs` | POST `url` | DNS, public IP, tek pinned HEAD, TLS/header/skor/ISP verileri; private/reserved IP reddi, 12 istek/dk/IP. |
| `url-domain.mjs` | POST `domain` | RDAP alanları, redaction ve gizlilik notu; 20 istek/dk/IP. |
| `audit.mjs` | POST JSON `action=status|consent` veya event payload | Consent cookie, `page_view/navigation/tool_query/game_action`; ham IP yerine HMAC-SHA256. |
| `admin-api.mjs` | POST JSON `action=status|setup|login|logout|cards.public|cards.list|cards.add|cards.delete|events.list` | Signed HttpOnly admin cookie, CSRF header, rate limit, Blobs. |
| `_shared.mjs` | Function ortak modülü | Blobs store, imzalı cookie, CSRF, origin, rate limit, input sanitization, cards/events helper. |

## 4. Kaynakta bulunan ve Netlify'da birebir aynı şekilde sürdürülemeyen davranışlar

1. PHP ZIP upload: Netlify Function çalışma zamanı `public/` klasörünü deploy sonrası kalıcı olarak değiştiremez. Güvenilmeyen ZIP içeriğini çalıştırmak ayrıca risklidir. Kart paneli bu nedenle statik dosyası zaten deploy edilmiş bir yolu veya harici HTTPS URL'sini kaydeder. Yeni proje dosyası Git ile deploy edilmelidir.
2. PHP session: Netlify stateless Function olduğundan PHP session dosyası yoktur. Admin session imzalı, HttpOnly, Secure, SameSite=Lax cookie ile taşınır; CSRF token her session için ayrı üretilir.
3. MySQL audit tablosu: SQL bağlantı bilgisi ve PDO yoktur. Aynı alanlar Blobs JSON kayıtlarında tutulur; son 500 kayıt saklanır.
4. PHP temp-file rate limit ve CVE cache: Netlify yerel diskine yazılmaz; Blobs'a taşınır.
5. PHP debug ve log dosyaları: public'e taşınmaz. Netlify platform logları kullanılır.
6. PHP ile server-rendered HTML: kaynak sayfa yolları korunarak statik HTML'e çevrilmiştir; form/API davranışları ilgili Function URL'lerine bağlanmıştır.

## 5. Güvenlik ve dağıtım notları

- Kaynak ZIP'teki `storage/db-config.php` gerçek görünümlü veritabanı bilgileri içerir. Bu dosya yayımlanan pakete alınmamıştır. Bu bilgileri artık güvenli kabul etmeyin; hosting panelinden MySQL parolasını yenileyin.
- Eski admin hesabını korumak için kaynak `storage/admin.json` içindeki `password_hash` değerini Netlify `QWEROSY_ADMIN_PASSWORD_HASH` env değişkenine gizli olarak kopyalayabilirsiniz. Hash değerini Git'e/sohbete koymayın. Bu değişken yoksa `QWEROSY_SETUP_KEY` ile yeni admin kurulumu yapılır.
- `QWEROSY_SESSION_SECRET` en az 32 karakter olmalı; 64 hex karakter önerilir.
- `QWEROSY_SETUP_KEY` en az 24 karakter olmalı ve kurulumdan sonra Netlify env'den kaldırılmalıdır.
- Blobs ilk dağıtımda ilk çağrıda oluşturulur; Netlify site deploy'u ile Blobs içeriği birbirinden ayrıdır.
