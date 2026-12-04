# CloudChess v3 — Proje Rehberi

Bu proje Cloudflare Workers (Durable Objects: `ChessRoom` + `LobbyHub`) + Statik Web (Vite + React + TypeScript + Tailwind v4 + PWA) mimarisiyle çalışan gerçek zamanlı çok oyunculu satranç ve analiz uygulamasıdır.

## Klasör Yapısı
- `shared/protocol.ts`: Client <-> Worker WebSocket (`ChessRoom` ve `LobbyHub`) ile HTTP protokol tipleri.
- `worker/src/index.ts`: Oda, şifresiz hesap/giriş kodu, arkadaşlık, bulut maç geçmişi ve açık oda HTTP uç noktaları ile WebSocket yönlendirme (`/ws/hub`, `/ws/:code`).
- `worker/src/LobbyHub.ts`: Merkezi Durable Object — şifresiz kod tabanlı hesaplar (`CC-XXXX-XXXX`), `Ad#Etiket` arkadaşlık sistemi, çevrimiçi durum, doğrudan maça davet, hızlı eşleştirme kuyruğu, açık odalar ve bulut maç geçmişi.
- `worker/src/ChessRoom.ts`: Maç odası Durable Object — Bronstein tarzı lag telafisi, renk seçimi, özel FEN başlangıcı, tam PGN başlıkları, Takeback, `+15s` süre ekleme, yetersiz materyalde bayrak düşmesi koruması ve otomatik TTL temizliği.
- `web/src/engine/stockfish.ts` & `analyzer.ts`: Tarayıcı Web Worker içi Stockfish WASM, 5 seviyeli Bot modu, Lichess volatilite ağırlıklı + harmonik ortalama doğruluk, ACPL, ELO tahmini, PV devam yolları ve kitap/kaçan fırsat sınıflandırması.
- `web/src/components/`: Modüler bileşenler (`Lobby`, `RoomView`, `BotGameView`, `AnalysisSandboxView`, `EvalGraph`, `SummaryCard`, `AnalysisPanel`, `MistakeTrainer`, `AccountFriendsDrawer`, `FriendProfileModal`, `InviteToast`, `InstallPwaModal`, `Board`, `PlayerBar`, `EvalBar`, `HistoryDrawer`, `SettingsModal`).
- `scripts/`:
  - `generate-assets.mjs`: Kodla `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` ve `apple-touch-icon.png` üretir.
  - `build-openings.mjs`: Lichess CC0 (`lichess-org/chess-openings`) TSV dosyalarından `web/public/openings.json` üretir.
  - `setup-stockfish.mjs`: `node_modules/stockfish` içinden uygun single-thread lite `.js`/`.wasm` dosyalarını `web/public/stockfish/` altına kopyalar.

## Cloudflare Dağıtım Komutları
- **Worker (`cloudchess`)**: Root `worker`, Deploy: `bunx wrangler deploy` (ilk dağıtımda `v2` `LobbyHub` SQLite migration'ını otomatik uygular).
- **Web (`cloudchess-web`)**: Root boş,
  - Build: `export VITE_WORKER_API_URL=https://cloudchess.dagahmett1221.workers.dev VITE_WORKER_WS_URL=wss://cloudchess.dagahmett1221.workers.dev && npm run build:all`
  - Deploy: `bunx wrangler deploy --assets=web/dist --name cloudchess-web --compatibility-date 2025-01-01`
