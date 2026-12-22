# Third-party software, data and credits

CloudChess is distributed under the [GNU General Public License v3.0](LICENSE). The following components and datasets retain their respective licenses.

## Chess engines, boards and training

| Component | Author / organization | License | Source |
| :--- | :--- | :--- | :--- |
| **Stockfish (WASM)** | Stockfish Developers | GPL-3.0 | https://github.com/official-stockfish/Stockfish |
| **Chessground** | Lichess (`@lichess-org/chessground`) | GPL-3.0 | https://github.com/lichess-org/chessground |
| **Maia-3 reference implementation** | CSSLab | AGPL-3.0 | https://github.com/CSSLab/maia3/blob/main/LICENSE |
| **maia3-js** | Cem Unuvar | MIT | https://www.npmjs.com/package/maia3-js |
| **Maia-3 5M ONNX weights** | cemoss17 (`web/public/models/maia3_5m.onnx`, 22.550.022 bytes, SHA-256: `f7bd01b3e41dceb5e93eb9f4c61e9c4db8b35411effd1d8c984b006cd74bb804`) | The model card has no separate license label | https://huggingface.co/cemoss17/maia3-onnx |
| **ts-fsrs** | Open Spaced Repetition | MIT | https://github.com/open-spaced-repetition/ts-fsrs |
| **ONNX Runtime Web** | Microsoft Corporation | MIT | https://onnxruntime.ai/ |
| **chess.js** | Jeff Hlywa | BSD-2-Clause | https://github.com/jhlywa/chess.js |

The [Stockfish.js port](https://github.com/nmrugg/stockfish.js) supplies the single-threaded WebAssembly build. The npm lockfile records the version. The [CloudChess repository](https://github.com/AhmetDag12/cloudchess) includes the app sources and build instructions.

The client uses ONNX Runtime Web for inference. The upstream AGPL server is separate. Run `node scripts/verify-maia-onnx.mjs` to check model size, digest and compatibility. The Android package excludes the ONNX weights. The app requests them on demand from CloudChess and checks the pinned digest before use.

## Open datasets

| Dataset | Source | License |
| :--- | :--- | :--- |
| **Lichess evaluations and standard game archives** | https://database.lichess.org/ | CC0 1.0 Universal |
| **Lichess puzzle database** (12,000 validated puzzles) | https://database.lichess.org/#puzzles | CC0 1.0 Universal |
| **Lichess chess openings (ECO)** | https://github.com/lichess-org/chess-openings | CC0 1.0 Universal |
| **Lichess TV / Opening Explorer / Syzygy API** | https://lichess.org/api | AGPL-3.0 / public API |

## Chess piece sets (`web/public/pieces/`)

Source: https://github.com/lichess-org/lila/tree/master/public/piece

- **cburnett** (`@lichess-org/chessground` default) — Colin M.L. Burnett — **GPLv2+**
- **merida** — Armando Hernandez Marroquin — **GPLv2+**
- **chessnut** — Alexis Luengas — **Apache-2.0**
- **fantasy** — Maurizio Monge — **MIT**
- **celtic** — Maurizio Monge — **MIT**
- **spatial** — Maurizio Monge — **MIT**
- **kiwen-suwi** — neverRare — **CC BY 4.0**
- **rhosgfx** — RhosGFX — **CC0 1.0**
- **shapes** — flugsio — **CC BY-SA 4.0**

## Interface, fonts and build tools

- **React & React DOM** — Meta Platforms, Inc. — **MIT**
- **Tailwind CSS** — Tailwind Labs, Inc. — **MIT**
- **Vite & vite-plugin-pwa** — Evan You & Vite Contributors — **MIT**
- **Lucide Icons** — Lucide Contributors — **ISC**
- **Montserrat, Figtree & Martian Mono (`@fontsource`)** — ATELIER ANCHOR, Erik Kennedy & Evil Martians — **OFL-1.1** (https://fontsource.org)
- **Cloudflare Workers & Wrangler** — Cloudflare, Inc. — **MIT / Apache-2.0** (https://github.com/cloudflare/workers-sdk)
