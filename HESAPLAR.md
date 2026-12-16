# CloudChess hesapları

## Google ile giriş

Google Identity Services için bir web istemci kimliği yeterlidir. [Google Cloud Console](https://console.cloud.google.com/auth/clients) içinde web uygulaması oluştur. İzin verilen JavaScript kaynaklarına `https://cloudchess.online` ve `https://www.cloudchess.online` ekle. Uygulamanın hedef kitlesini ayarla. Test modunda yalnızca izin verilen hesaplar giriş yapabilir.

**Yönetim → Site Ayarları → Google ile giriş** alanına `.apps.googleusercontent.com` ile biten istemci kimliğini girip kaydet. Bu alan herkese açıktır. Gizli anahtar girme. Kimliği kaldırmak Google ile açılan hesapların tekrar girişini engeller.

## İsteğe bağlı yönlendirmeli OAuth yöntemi

Worker ortamındaki istemci kimliği panel ayarından önceliklidir. Aşağıdaki yöntem yalnızca hem kimlik hem gizli anahtar verildiğinde kullanılır.

1. [Google Cloud Console](https://console.cloud.google.com/auth/clients) içinde CloudChess projesini seç. Google Auth Platform üzerinden uygulama adını, alan adını, destek adresini ve hedef kitleyi ayarla. Test modunda deneyecek hesapları test kullanıcısı olarak ekle.
2. Web uygulaması türünde bir OAuth 2.0 istemcisi oluştur. Yetkili yönlendirme adresine `https://cloudchess.online/` ekle. www alan adından da giriş yapılacaksa `https://www.cloudchess.online/` adresini ayrıca ekle. Son eğik çizgi gereklidir. Yerel test için ayrı bir istemci ve `http://127.0.0.1:5173/` kullan.
3. API Worker için aşağıdaki komutlarla istemci kimliğini ve sırrını ayrı ayrı kaydet. Canlı Worker'da bu komutlar yapılandırmayı değiştirir. Yerel testte aynı isimlerle `worker/.dev.vars` kullan. Gizli değerleri depoya, tarayıcıya veya sohbete koyma.

```sh
cd worker
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

4. Worker içindeki `ALLOWED_ORIGINS` listesinde site adresi son eğik çizgi olmadan bulunmalı. Google düğmesi iki ayar da tanımlanınca görünür. Google hesabını kayıt sekmesinden oluştur, çıkış yap ve giriş sekmesinden tekrar gir. Aynı oyuncu kimliğini ve reytingi doğrula. Gerçek kullanıcı erişimi için Google uygulamasını test modundan çıkar.
5. Web ve API sürümlerini birlikte yayınla. Önceki web sürümünün anonim kayıt isteği yeni API tarafından reddedilir. Cloudflare CPU limitlerini şifreli kayıt ve giriş yüküyle ölç.

## Geçiş

Giriş yapmış eski kullanıcılar lobiden **Giriş yöntemi ekle** seçeneğini açabilir. Diğerleri **Eski hesabımı taşı** ile kodunu girer. Yeni yöntemi seçince mevcut kullanıcı kimliği, unvanı, maçları ve arkadaşları korunur. Kod o anda devre dışı kalır. Yeni bir hesap açmak eski hesabı birleştirmez.

Her hesaba tek yöntem bağlanır. Google bağlantısı Google'ın sabit kullanıcı kimliğine dayanır. E-posta adresleriyle otomatik birleşme yapılmaz. Google profilinden ilk kayıt için ad alınır. Google erişim anahtarı saklanmaz. Şifreli üyelikte giriş adı sabittir, görünen ad değişebilir. Şifre sıfırlama ve yöntem değiştirme henüz desteklenmiyor.

Unvanlar yönetim panelinden atanır. Renk ve simge unvan türünü gösterir. Otomatik FIDE doğrulaması yapılmaz.
