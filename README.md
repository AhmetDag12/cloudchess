# CloudChess

Cloudflare Workers, Durable Objects, React, Chessground, Stockfish WASM ve Maia-3 ONNX tabanlı modern, tam özellikli çevrimiçi ve çevrimdışı satranç platformu.

## Öne Çıkan Özellikler

- **Nane Açık / Koyu / Sistem Teması:** `web/src/storage/tema.ts` ve CSS değişkenleri ile Porselen Açık (`#f5f6f0` / `#ffffff`) ve Orman Koyu (`#0f1411` / `#161d18`) görünümleri, varsayılan **`nane`** tahtası dahil **9 tahta teması** ve **9 SVG taş seti**.
- **Gelişmiş Tipografi ve Erişilebilirlik:** Yerel paketlenen `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/figtree` ve `@fontsource/martian-mono` yazı tipleri (`OFL-1.1`), `.saat` tabular saat rakamları ve yüksek kontrastlı SVG hamle rozetleri (`MoveBadge.tsx`: `!!`, `!`, `!?`, `?!`, `?`, `??`, kitap).
- **Gerçek Zamanlı Çok Oyunculu & Sosyal:** Cloudflare Durable Objects (`LobbyHub`, `ChessRoom`) üzerinde WebSocket ile anlık oyun, Glicko-2 tek reyting (`worker/src/glicko2.ts`) ile eşleştirme, izleyici modu, canlı sohbet, arkadaşlık, kullanıcı engelleme, şikayet sistemi ve GM moderasyon paneli.
- **Güvenlik ve Oturum Yönetimi:** Çoklu oturum tokenları (7 gün rotasyon, 30 gün yaşam süresi), diğer cihazları kapatma / **"Tüm Cihazlardan Çık"** (`logout-all`), kalıcı Durable Object tabanlı hız sınırları, WS kimlik doğrulaması (`sec-websocket-protocol` / ilk auth mesajı) ve gizli oda kodu sızdırmayan `/api/users/:id/games` gizlilik politikası.
- **Botlar, Analiz ve Antrenman:** Tarayıcıda çalışan **Maia-3** (`maia3-js` + `onnxruntime-web`) insan-benzeri bot kişilikleri, **Stockfish WASM** motor analizi, doğruluk/CP değerlendirme grafiği, Lichess açık bulmaca veritabanı, Hata Antrenörü, Koordinat Hızı ve Lichess Canlı TV.
- **PWA & Tek Tıkla Davet:** `vite-plugin-pwa` önbellekleme, çevrimdışı bot/analiz ve tek tıkla kopyalanabilir veya WhatsApp üzerinden paylaşılabilir davet bağlantıları.

## Proje Yapısı

- `web/` — React 18, TypeScript, Tailwind CSS v4, Chessground ve PWA ön yüzü.
- `worker/` — Cloudflare Workers API ve Durable Objects (`LobbyHub`, `ChessRoom`).
- `shared/` — İstemci ve sunucu arasında paylaşılan WebSocket/API protokol tipleri (`shared/protocol.ts`).
- `scripts/` — Taş seti (`setup-pieces.mjs`), bulmaca veri hazırlama (`build-puzzles.mjs`) ve asset doğrulama (`ensure-web-assets.mjs`) betikleri.

## Geliştirme ve Doğrulama

```bash
# Worker TypeScript kontrolü
npm --workspace=worker run typecheck

# Web TypeScript kontrolü ve üretim derlemesi (PWA dahil)
npm --workspace=web run build

# Yerel geliştirme
npm --workspace=worker run dev
npm --workspace=web run dev
```

## Lisanslar

Üçüncü taraf bileşen, motor, taş seti, bulmaca verisi ve yazı tipi lisansları [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) dosyasında ve uygulama içi **Hakkında & Lisanslar** penceresinde (`AboutLicensesModal.tsx`) belgelenmiştir.
