# CloudChess — Üçüncü Taraf Açık Kaynak Lisansları ve Atıflar

CloudChess projesi, Stockfish ve Chessground bileşenleri nedeniyle **GNU General Public License v3.0 (GPL-3.0)** altında dağıtılmaktadır. Tam lisans metni için kök dizindeki [LICENSE](../../LICENSE) dosyasına bakınız.

## 1. Motorlar, Yapay Zeka ve Tahta Bileşenleri

| Bileşen | Yazar / Kurum | Lisans | Kaynak |
| :--- | :--- | :--- | :--- |
| **Stockfish (WASM)** | Stockfish Developers | GPL-3.0 | https://github.com/official-stockfish/Stockfish |
| **Chessground** | Lichess (`@lichess-org/chessground`) | GPL-3.0 | https://github.com/lichess-org/chessground |
| **Maia-3 referans kodu** | CSSLab | AGPL-3.0 | https://github.com/CSSLab/maia3/blob/main/LICENSE |
| **maia3-js** | Cem Unuvar | MIT | https://www.npmjs.com/package/maia3-js |
| **Maia-3 5M ONNX ağırlıkları** | cemoss17 (`web/public/models/maia3_5m.onnx`, 22.550.022 bayt, SHA-256: `f7bd01b3e41dceb5e93eb9f4c61e9c4db8b35411effd1d8c984b006cd74bb804`) | Model kartında ayrı bir lisans etiketi bulunmuyor | https://huggingface.co/cemoss17/maia3-onnx |
| **ts-fsrs** | Open Spaced Repetition | MIT | https://github.com/open-spaced-repetition/ts-fsrs |
| **ONNX Runtime Web** | Microsoft Corporation | MIT | https://onnxruntime.ai/ |
| **chess.js** | Jeff Hlywa | BSD-2-Clause | https://github.com/jhlywa/chess.js |

> **Maia-3 şeffaflık ve doğrulama notu:** CloudChess, yukarı akış AGPL-3.0 `CSSLab/maia3` sunucu kodunu dağıtmaz; yalnızca tarayıcı içinde bağımsız **ONNX Runtime Web** çıkarımı çalıştırır. Yerel `web/public/models/maia3_5m.onnx` dosyasının boyutu (`22,550,022` bayt), SHA-256 özeti (`f7bd01b3e41dceb5e93eb9f4c61e9c4db8b35411effd1d8c984b006cd74bb804`) ve `maiaPolicy.ts` arayüz uyumluluğu `node scripts/verify-maia-onnx.mjs` komutuyla doğrulanır.

## 2. Açık Veritabanları

| Veri Seti | Kaynak | Lisans |
| :--- | :--- | :--- |
| **Lichess değerlendirmeleri ve standart maç arşivleri** | https://database.lichess.org/ | CC0 1.0 Universal |
| **Lichess Açık Bulmaca Veritabanı** (12.000 doğrulanmış bulmaca) | https://database.lichess.org/#puzzles | CC0 1.0 Universal |
| **Lichess Satranç Açılışları (ECO)** | https://github.com/lichess-org/chess-openings | CC0 1.0 Universal |
| **Lichess Canlı TV / Açılış Kaşifi / Syzygy API** | https://lichess.org/api | AGPL-3.0 / Açık API |

## 3. Satranç Taş Setleri (`web/public/pieces/`)

Kaynak: https://github.com/lichess-org/lila/tree/master/public/piece

- **cburnett** (`@lichess-org/chessground` varsayılan) — Colin M.L. Burnett — **GPLv2+**
- **merida** — Armando Hernandez Marroquin — **GPLv2+**
- **chessnut** — Alexis Luengas — **Apache-2.0**
- **fantasy** — Maurizio Monge — **MIT**
- **celtic** — Maurizio Monge — **MIT**
- **spatial** — Maurizio Monge — **MIT**
- **kiwen-suwi** — neverRare — **CC BY 4.0**
- **rhosgfx** — RhosGFX — **CC0 1.0**
- **shapes** — flugsio — **CC BY-SA 4.0**

## 4. Arayüz, Yazı Tipleri & Derleme Araçları

- **React & React DOM** — Meta Platforms, Inc. — **MIT**
- **Tailwind CSS** — Tailwind Labs, Inc. — **MIT**
- **Vite & vite-plugin-pwa** — Evan You & Vite Contributors — **MIT**
- **Lucide Icons** — Lucide Contributors — **ISC**
- **Montserrat, Figtree & Martian Mono (`@fontsource`)** — ATELIER ANCHOR, Erik Kennedy & Evil Martians — **OFL-1.1** (https://fontsource.org)
- **Cloudflare Workers & Wrangler** — Cloudflare, Inc. — **MIT / Apache-2.0** (https://github.com/cloudflare/workers-sdk)
