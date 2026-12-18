# QWEROSY V4 — Netlify dağıtımı (statik + Functions + Blobs)

Bu paket `QWEROSY_V4_FULL_NETLIFY.zip` içindeki V4 statik arayüzü korur ve `d.zip` içindeki PHP backend işlevlerini Netlify Functions + Netlify Blobs'a taşır.

## Proje yapısı

```text
public/                         Statik HTML/CSS/JS; Netlify publish directory
  admin/                        Statik yönetim arayüzü
  assets/css/admin.css          Admin görünümü
  assets/js/admin.js            Admin API istemcisi
  assets/js/audit.js            Açık rıza ile audit istemcisi
netlify/
  functions/
    admin-api.mjs               Login/setup/logout/cards/events
    audit.mjs                   Consent ve audit event API
    dns-lookup.mjs              DNS Lookup
    passguard-hash.mjs          bcrypt / Argon2id
    passguard-cve.mjs           NVD / EPSS
    url-analyze.mjs             URLLogger DNS/HTTP/TLS/header analizi
    url-domain.mjs              RDAP
  lib/shared.mjs                Signed cookies, CSRF, rate limit, Blobs
  data/cards.seed.mjs           storage/cards.json ilk seed
netlify.toml                    Build, eski PHP API uyumluluk yönleri ve 404
package.json                    Bağımlılıklar ve komutlar
MIGRATION_AUDIT_TR.md           53 PHP dosyasının ve kaynak konfigürasyonlarının matrisi
```

## Mimari eşleştirmesi

| PHP / InfinityFree | Netlify |
|---|---|
| `index.php` + `storage/cards.json` | `public/index.html` + `site/cards` Blobs |
| `storage/admin.json` | `admin/account` Blobs |
| PHP session | İmzalı HttpOnly/Secure/SameSite cookie |
| CSRF session token | Session içindeki token + `x-csrf-token` |
| JSON `flock()` dosya yazımı | Netlify Blobs `get/setJSON` |
| `database/schema.sql` / MySQL `site_audit_events` | `audit/events/<timestamp>-<uuid>` Blobs kayıtları |
| PHP temp dosya rate limit / cache | Blobs `ratelimit/*` ve `cache/cve/*` |
| `dnslookup/api.php` | `dns-lookup.mjs` |
| `passguard/api_hash.php` | `passguard-hash.mjs` |
| `passguard/api_cve.php` | `passguard-cve.mjs` |
| `urllogger/api_analyze.php` + `net_helpers.php` | `url-analyze.mjs` |
| `urllogger/api_domain.php` | `url-domain.mjs` |
| `api/audit.php` | `audit.mjs` |
| `.htaccess` | `netlify.toml` + `public/_headers` |

## 1. Sıfırdan yerel kurulum (Windows PowerShell)

ZIP'i aç ve proje kök klasörüne geç. Kök klasörde `netlify.toml`, `package.json`, `public` ve `netlify` görünmelidir.

```powershell
node --version
npm --version
npm install
Copy-Item .env.example .env
```

`.env` dosyasına aşağıdaki değerleri gir. Gizli anahtarları üretmek için PowerShell'de:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

İlk çıktı `QWEROSY_SESSION_SECRET`, ikinci çıktı `QWEROSY_SETUP_KEY` için kullanılabilir. İkisi de ayrı ve benzersiz olmalıdır. `.env` Git'e gönderilmez.

Örnek:

```dotenv
QWEROSY_SESSION_SECRET=64_HEX_KARAKTERLIK_RASTGELE_DEGER
QWEROSY_SETUP_KEY=UZUN_RASTGELE_TEK_KULLANIMLIK_DEGER
NVD_API_KEY=
```

Eski admin parolasını korumak istiyorsan, `d.zip` içindeki `storage/admin.json` dosyasının `password_hash` değerini Netlify env `QWEROSY_ADMIN_PASSWORD_HASH` olarak güvenli şekilde ekle. Hash'i kaynak koda, Git'e veya herkese açık yere koyma. Bu env ayarı yoksa yeni admin hesabı kurulur.

> `storage/db-config.php` içindeki eski MySQL bağlantı parolasını kullanma. Bu kaynak dosyada gerçek görünümlü erişim bilgileri vardı; hosting panelinden parolayı yenile.

## 2. Yerel çalıştırma

```powershell
npm run dev
```

Netlify CLI yerel web sunucusunu ve Functions'ı başlatır. Tarayıcıda CLI'nin verdiği `http://localhost:8888` adresini aç.

İlk kurulum:
1. `/admin/install/` sayfasını aç.
2. `.env` içindeki `QWEROSY_SETUP_KEY` değerini gir.
3. En az 12 karakterlik yönetici parolası oluştur.
4. Dashboard'a yönlendirilince `Kart yönetimi` ve `Denetim kayıtları` sayfalarını kontrol et.
5. Kurulumdan sonra `.env` içindeki `QWEROSY_SETUP_KEY` değerini kaldır. Netlify ortam değişkeninden de sil.

Admin session 8 saatlik imzalı cookie'dir. Korunan admin API işlemleri `x-csrf-token` başlığı ister. Giriş denemeleri Blobs tabanlı IP rate limit'e tabidir.

## 3. Build doğrulama

```powershell
npm run build
```

Bu komut Netlify build'i çalıştırır. Başarılı build'de yayın klasörü `public`, Functions klasörü `netlify/functions` olmalıdır.

Fonksiyonların kaynak sözdizimini hızlı kontrol etmek için:

```powershell
Get-ChildItem .\netlify\functions\*.mjs | ForEach-Object { node --check $_.FullName }
Get-ChildItem .\netlify\lib\*.mjs | ForEach-Object { node --check $_.FullName }
```

## 4. Netlify'a Git ile canlı alma

1. Proje kökünü Git deposuna yükle. `.env`, `node_modules`, `.netlify` ve gizli anahtarları commit etme.
2. Netlify'da **Add new site → Import an existing project** ile Git deposunu bağla.
3. Build ayarları `netlify.toml` içinden gelir:
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
   - Node: `20`
4. Site configuration → Environment variables bölümünde şu değişkenleri ekle:
   - `QWEROSY_SESSION_SECRET` (zorunlu)
   - `QWEROSY_SETUP_KEY` (ilk kurulum için zorunlu; kurulumdan sonra kaldır)
   - `QWEROSY_ADMIN_PASSWORD_HASH` (isteğe bağlı; eski admin şifresini koruyacaksan)
   - `NVD_API_KEY` (isteğe bağlı; NVD kota desteği)
5. Deploy et. Git'e yeni commit gönderildiğinde Netlify yeniden build/deploy eder.

Netlify CLI ile:

```powershell
npx netlify-cli login
npx netlify-cli link
npx netlify-cli env:set QWEROSY_SESSION_SECRET "BURAYA_RASTGELE_64_HEX"
npx netlify-cli env:set QWEROSY_SETUP_KEY "BURAYA_UZUN_TEK_KULLANIMLIK_ANAHTAR"
# İsteğe bağlı:
npx netlify-cli env:set NVD_API_KEY "NVD_API_KEY_DEGERI"
npx netlify-cli deploy --build
npx netlify-cli deploy --prod --build
```

İlk komutlarda site bağlantısını tamamla. `QWEROSY_ADMIN_PASSWORD_HASH` kullanacaksan onu da `netlify env:set` ile ekle. Canlı deploy'dan sonra `/admin/install/` üzerinden admin oluştur.

## 5. Canlı test kontrol listesi

- `/` — ana sayfa, kategori filtreleri ve kartlar.
- `/admin/install/` — yalnızca admin hesabı yokken açılır.
- `/admin/login/` — hatalı şifre ve doğru şifre denemesi.
- `/admin/dashboard/`, `/admin/cards/`, `/admin/events/` — oturum/CSRF kontrolü.
- `/dnslookup/` — DNS A/AAAA/MX/NS/TXT/CAA/SOA.
- `/passguard/` — bcrypt, Argon2id, CVE ve EPSS.
- `/urllogger/` — genel alan adı analizi ve RDAP.
- `/privacy/` — audit onayı ve veri akışı açıklaması.
- Eski `.php` API adresleri `netlify.toml` üzerinden Function'lara rewrite edilir.

## 6. Önemli davranış ve sınırlar

- **Netlify Blobs kalıcı veri katmanıdır.** Admin hesabı, kartlar, rate limit kayıtları, CVE cache ve audit olayları Blobs'ta tutulur; yerel Function diski kullanılmaz.
- **Audit yalnızca açık rızayla başlar.** Kaydedilen olay türleri `page_view`, `navigation`, `tool_query`, `game_action`; IP ham olarak değil HMAC-SHA256 özeti olarak saklanır. Parola, token, not ve genel form içerikleri toplanmaz.
- **Admin kart ZIP yükleme yoktur.** PHP sürümündeki ZIP'i çalışma zamanında açma yaklaşımı Netlify statik deploy mimarisine uygun değildir. Yeni proje dosyalarını Git deposuna ekleyip deploy et; panelde kartı ve bağlantısını yönet.
- **MySQL yoktur.** `database/schema.sql` tablosunun alanları Blobs JSON kayıtlarına taşınmıştır. SQL dosyası Netlify public'e konmaz.
- **Debug/log dosyaları yayımlanmaz.** `debug.php` 410 olarak kapatılır; hata incelemesi Netlify Function loglarından yapılır.
- **URLLogger** sadece genel IP'lere çözümlenen alan adlarını kabul eder, HTTP/80 veya HTTPS/443 dışına çıkmaz, IP'yi DNS çözümlemesi sonrası sabitler ve redirect'i otomatik takip etmez. Port taraması yapmaz.
- **CVE cache** 1 saat; audit listesi son 500 kayıt; admin cookie 8 saat.
- Netlify Blobs erişimi, üçüncü taraf API erişimi ve gerçek canlı domain ancak deploy sonrası doğrulanabilir. Bu çalışma canlı Netlify hesabına deploy yapmaz.

## 7. Eski PHP URL uyumluluğu

Aşağıdaki yollar geçiş için rewrite/redirect olarak tanımlıdır:

- `/api/audit.php` → audit Function
- `/dnslookup/api.php` → DNS Function
- `/passguard/api_hash.php` → hash Function
- `/passguard/api_cve.php` → CVE Function
- `/urllogger/api_analyze.php` → URL analyze Function
- `/urllogger/api_domain.php` → RDAP Function
- `/admin/*.php` → statik admin rotaları
- `/debug.php` → 410 Gone

PHP runtime Netlify'da çalıştırılmaz; tüm kullanıcı arayüzleri statik HTML'dir.
