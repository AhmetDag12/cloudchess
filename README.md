# CloudChess v3

Cloudflare Workers (Durable Objects) + React + Lichess Chessground + Stockfish WASM ile geliştirilmiş, kurulabilir (PWA) çok oyunculu satranç, taktik bulmaca ve analiz platformu.

## Öne Çıkan Özellikler
- **Şifresiz Kod Tabanlı Hesap & Sosyal Sistem:** Tek tıkla otomatik profil (`Ad#1234`), cihazlar arası senkronizasyon için şifresiz hesap kodu (`CC-XXXX-XXXX`), arkadaş ekleme, canlı çevrimiçi durumu, arkadaşa doğrudan maça davet, canlı maç izleme ve arkadaşın maç geçmişini görüntüleyip Stockfish ile analiz etme
- **Çok Oyunculu Modlar:** 6 karakterlik özel oda kodu (şifresiz), oda kurarken taş rengi seçimi (`Beyaz / Rastgele / Siyah`), **Hızlı Eşleştirme (Matchmaking)** kuyruğu, **Açık Odalar & Canlı Maçlar** vitrini, izleyici modu ve oyun içi sohbet
- **Gelişmiş Oyun Kontrolleri:** Arka planda Bronstein tarzı gecikme telafisi, premove, piyon terfi seçici, çift onaylı terk etme, geri çekilebilir beraberlik teklifi, karşılıklı onaylı **Hamle Geri Alma (Takeback)**, rakibe **+15 sn süre ekleme**, ilk hamle & bağlantı kopma canlı geri sayımları, **Zen Modu (`Z`)** ve tam klavye kısayolları (`←/→/↑/↓`, `F`, `Z`, `M`, `?`)
- **Lichess Açık Kaynak Entegrasyonları:**
  - **Taktik Bulmacalar & Günün Bulmacası:** Canlı Lichess `/api/puzzle/daily` ve temalı `/api/puzzle/next` entegrasyonu, **çevrimdışı 25 doğrulanmış taktik bulmaca yedeği** (`puzzles.json`), yerel Bulmaca ELO puanı & seri takibi, kademeli ipucu ve tek tıkla Stockfish'te analiz
  - **Koordinat Antrenörü:** 30 saniyelik tahta görüşü hız testi (`Beyaz / Siyah / Rastgele` kişisel rekorları)
  - **Lichess Canlı TV:** GM & IM ustaların maçlarını canlı NDJSON akışıyla (Bullet, Blitz, Rapid, Klasik, UltraBullet, Chess960) izleme ve tek tıkla konumu Stockfish'te analiz etme
  - **9 Açık Kaynak Taş Seti & 8 Tahta Teması:** `cburnett`, `merida`, `chessnut`, `fantasy`, `celtic`, `spatial`, `kiwen-suwi`, `rhosgfx`, `shapes` (Workbox CacheFirst ile talep üzerine çevrimdışı önbellekleme)
- **Bilgisayara Karşı (Stockfish Bot):** 5 zorluk seviyesi (`~800` – `~2400` ELO), çevrimdışı çalışabilir tarayıcı içi Stockfish WASM
- **Lichess Kalitesinde Analiz:**
  - Lichess volatilite ağırlıklı + harmonik ortalama doğruluk hesabı, ACPL, tahmini ELO, Açılış/Oyun Ortası/Oyun Sonu doğrulukları
  - Tıklanabilir **Değerlendirme Grafiği (Eval Graph)** ve Beyaz/Siyah hamle sınıfı tablosu (`!!`, `!`, `★`, `📖`, `✓`, `⊘`, `?!`, `?`, `??`)
  - **Hatalarımı Çöz** interaktif bulmaca modu, **Lichess Usta Açılış Kaşifi** ve **Syzygy 7-Taş Oyunsonu Veritabanı**
- **Gerçekçi Katmanlı Ses Motoru:** Web Audio ile prosedürel sentezlenen 3 ses paketi (**Klasik Ahşap**, **Turnuva**, **Sakin**), ses seviyesi ayarı ve hamle/taş alma/rok/şah/terfi/galibiyet/yenilgi/beraberlik/bulmaca sesleri
- **PWA ("Ana Ekrana Ekle"):** Özel vektör/PNG uygulama ikonları, iOS ve Android kurulum rehberi ve kod bölmeli (code-split) hızlı yükleme

## Kurulum & Geliştirme
```bash
npm install
npm run prepare:web      # Stockfish WASM, açılış kitabı, çevrimdışı bulmacalar ve ikonlar
npm run worker:dev       # Terminal 1: Cloudflare Worker (http://127.0.0.1:8787)
npm run dev:web          # Terminal 2: Vite Web Arayüzü
```
