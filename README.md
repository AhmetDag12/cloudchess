# CloudChess

Cloudflare Workers, Durable Objects, React, Chessground, Stockfish WASM ve Maia-3 ONNX tabanlı modern, tam özellikli çevrimiçi ve çevrimdışı satranç platformu.

**Canlı Site:** https://cloudchess.online

## Öne Çıkan Özellikler

- **Sıcak Kömür & Sıcak Keten Temaları + TR/EN Dil Desteği:** `web/src/storage/tema.ts` ile Açık, Koyu ve Sistem görünümleri; **9 tahta teması**, **9 SVG taş seti** ve tam Türkçe / İngilizce arayüz (`web/src/i18n/index.tsx`).
- **Gelişmiş Tipografi, Hissiyat ve Erişilebilirlik:** Yerel paketlenen `@fontsource-variable/montserrat`, `@fontsource-variable/figtree` ve `@fontsource/martian-mono` yazı tipleri (`OFL-1.1`), dokunsal titreşim, `<10s` sakin saat nabzı, `prefers-reduced-motion` desteği, **`K` kısayoluyla SAN/UCI klavye hamle girişi** (`KeyboardMoveInput.tsx`) ve `aria-live` anonsları.
- **Oyun Modları, Turnuvalar & Topluluk:** Canlı eşleştirme (Glicko-2), **Yazışmalı satranç** (1–3 gün/hamle + DO alarmları), **Chess960** (`shared/chess960.ts`), **Arena & İsviçre (Swiss / Buchholz)** turnuvaları, **Kulüpler & Takımlar** (`ClubsView.tsx`), arkadaşlık/sohbet, izleyici modu ve pasif yönetici **Fair Play** inceleme sırası.
- **Güvenlik, Dayanıklılık ve Cloudflare Altyapısı:** `ErrorBoundary` (`vite:preloadError`), opsiyonel **Cloudflare Turnstile**, **Web Push (VAPID + RFC 8291)**, günlük Cron bakımı (`0 3 * * *`), çerezsiz Web Analytics, ilk-mesaj WS kimlik doğrulaması, 32 parçalı kalıcı hız sınırı, sunucu saat otoritesi, `ADMIN_ACCOUNT_CODES` Worker Secret ve sıkı CSP başlıkları.
- **Botlar, Analiz ve Antrenman:** **Maia-3** bot kişilikleri, **Stockfish WASM** analizi + **Kilit Anlar** & **PNG/SVG maç paylaşım kartları** (`/api/share/board.svg`), Lichess bulmacaları + **Günlük Seri** + **10 Başarım Rozeti**, Hata Antrenörü, Koordinat Hızı ve Canlı TV.
- **PWA & Tek Tıkla Davet:** `vite-plugin-pwa` + `push-sw.js`, WebP hero önbellekleme, çevrimdışı bot/analiz ve tek tıkla kopyalanabilir veya WhatsApp üzerinden paylaşılabilir davet bağlantıları.

## Proje Yapısı

- `web/` — React 18, TypeScript, Tailwind CSS v4, Chessground ve PWA ön yüzü (`web/public/_headers` CSP ve önbellek kuralları dahil).
- `worker/` — Cloudflare Workers API, Web Push, SVG kart, Swiss/Fair Play modülleri ve Durable Objects (`LobbyHub`, `ChessRoom`).
- `shared/` — İstemci ve sunucu arasında paylaşılan protokol (`protocol.ts`) ve Chess960 (`chess960.ts`).
- `scripts/` — Taş seti (`setup-pieces.mjs`), bulmaca veri hazırlama (`build-puzzles.mjs`), asset doğrulama (`ensure-web-assets.mjs`) ve güvenlik/CSP lint (`lint.mjs`).
- `tests/` — Birim testleri (`unit.test.mjs`) ve Worker uçtan uca güvenlik testleri (`worker-security.test.mjs`).

## Geliştirme, Güvenlik Kontrolü ve Test

```bash
# Güvenlik & CSP politika lint kontrolü
npm run lint

# Tüm çalışma alanı TypeScript kontrolü
npm run typecheck

# Birim testleri ve Wrangler Worker güvenlik E2E testleri
npm test

# Web üretim derlemesi (PWA dahil)
npm run build:web

# Yönetici sırrını Cloudflare Worker Secret olarak güncelleme
cd worker && npx wrangler secret put ADMIN_ACCOUNT_CODES

# Yerel geliştirme
npm --workspace=worker run dev
npm --workspace=web run dev
```

## Lisanslar

Üçüncü taraf bileşen, motor, taş seti, bulmaca verisi ve yazı tipi lisansları [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) dosyasında ve uygulama içi **Hakkında & Lisanslar** penceresinde (`AboutLicensesModal.tsx`) belgelenmiştir.
