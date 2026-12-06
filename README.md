# CloudChess

Cloudflare Workers, Durable Objects, React, Chessground, Stockfish WASM ve Maia-3 ONNX tabanlı modern, tam özellikli çevrimiçi ve çevrimdışı satranç platformu.

## Öne Çıkan Özellikler

- **Nane Açık / Koyu / Sistem Teması:** `web/src/storage/tema.ts` ve CSS değişkenleri ile Porselen Açık (`#f5f6f0` / `#ffffff`) ve Orman Koyu (`#0f1411` / `#161d18`) görünümleri, varsayılan **`nane`** tahtası dahil **9 tahta teması** ve **9 SVG taş seti**.
- **Gelişmiş Tipografi ve Erişilebilirlik:** Yerel paketlenen `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/figtree` ve `@fontsource/martian-mono` yazı tipleri (`OFL-1.1`), `.saat` tabular saat rakamları ve yüksek kontrastlı SVG hamle rozetleri (`MoveBadge.tsx`: `!!`, `!`, `!?`, `?!`, `?`, `??`, kitap).
- **Gerçek Zamanlı Çok Oyunculu & Sosyal:** Cloudflare Durable Objects (`LobbyHub`, `ChessRoom`) üzerinde WebSocket ile anlık oyun, Glicko-2 tek reyting (`worker/src/glicko2.ts`) ile eşleştirme, izleyici modu, canlı sohbet, arkadaşlık, kullanıcı engelleme, şikayet sistemi ve GM moderasyon paneli.
- **Güvenlik ve Oturum Yönetimi:** Geçici sunucu/ağ hatalarında (`5xx`/`429`) oturum koruma, eşleştirme sırasında tembel (lazy) anonim hesap kaydı, çoklu oturum tokenları (7 gün rotasyon, 30 gün TTL, `logout-all`), tüm RPC uçlarında birleşik `requireUser()` ban/rol denetimi, 32 parçalı (`rl-shard-0..31`) kalıcı hız sınırları, `?token=`/`?ticket=`/`?authToken=` sorgu parametrelerinin reddi (`401`) ile ilk-mesaj WebSocket kimlik doğrulaması & `X-Room-Token` başlığı, sunucu tarafı `normalizeTimeControl` ve `lagQuotaMs` saat koruması, misafir taklit önleme (`#` & rezerve ad engeli) ve sıkı `_headers` CSP/güvenlik başlıkları.
- **Yönetici Sırrı (Admin Code):** Yönetici kodları hiçbir zaman `wrangler.toml` veya depoda tutulmaz; `ADMIN_ACCOUNT_CODES` yalnızca Cloudflare Worker Secret (`wrangler secret put ADMIN_ACCOUNT_CODES`) üzerinden sabit-zamanlı karşılaştırma (`timingSafeEqualStr`) ile okunur.
- **Botlar, Analiz ve Antrenman:** Tarayıcıda çalışan **Maia-3** (`maia3-js` + `onnxruntime-web`) insan-benzeri bot kişilikleri, **Stockfish WASM** motor analizi, doğruluk/CP değerlendirme grafiği, Lichess açık bulmaca veritabanı, Hata Antrenörü, Koordinat Hızı ve Lichess Canlı TV.
- **PWA & Tek Tıkla Davet:** `vite-plugin-pwa` önbellekleme, çevrimdışı bot/analiz ve tek tıkla kopyalanabilir veya WhatsApp üzerinden paylaşılabilir davet bağlantıları.

## Proje Yapısı

- `web/` — React 18, TypeScript, Tailwind CSS v4, Chessground ve PWA ön yüzü (`web/public/_headers` CSP ve önbellek kuralları dahil).
- `worker/` — Cloudflare Workers API ve Durable Objects (`LobbyHub`, `ChessRoom`).
- `shared/` — İstemci ve sunucu arasında paylaşılan WebSocket/API protokol tipleri (`shared/protocol.ts`).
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
