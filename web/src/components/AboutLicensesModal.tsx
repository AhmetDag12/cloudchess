import { uiText } from '../i18n/language.ts';
import { ExternalLink, Scale, X } from 'lucide-react';

interface AboutLicensesModalProps {
  open: boolean;
  onClose: () => void;
}

const LIBRARIES: Array<{ name: string; author: string; license: string; url: string; note: string }> = [
  {
    name: 'Stockfish WASM',
    author: 'Stockfish Developers',
    license: 'GPL-3.0',
    url: 'https://github.com/official-stockfish/Stockfish',
    get note() { return uiText("Maç sonu konum ve tam PGN analiz motoru", "Game review and PGN analysis engine"); },
  },
  {
    name: 'Chessground',
    author: 'Lichess (@lichess-org/chessground)',
    license: 'GPL-3.0',
    url: 'https://github.com/lichess-org/chessground',
    get note() { return uiText("İnteraktif satranç tahtası, sürükle-bırak ve ok çizimi", "Interactive chessboard with drag-and-drop moves and arrows"); },
  },
  {
    name: 'Maia-3 & maia3-js',
    author: 'University of Toronto CSSLab',
    license: 'MIT',
    url: 'https://github.com/CSSLab/maia3',
    get note() { return uiText("Tarayıcı içi insan-benzeri kişilikli bot sinir ağı", "In-browser neural network for human-like chess opponents"); },
  },
  {
    name: 'ONNX Runtime Web',
    author: 'Microsoft Corporation',
    license: 'MIT',
    url: 'https://onnxruntime.ai/',
    get note() { return uiText("Tarayıcı WebAssembly yapay zeka çıkarım motoru", "In-browser WebAssembly inference engine"); },
  },
  {
    get name() { return uiText("Lichess Bulmaca & Açılış Veritabanı", "Lichess puzzles and openings"); },
    author: 'Lichess.org',
    license: 'CC0 1.0',
    url: 'https://database.lichess.org/',
    get note() { return uiText("12.000 doğrulanmış taktik bulmaca ve ECO açılış ansiklopedisi", "12,000 verified puzzles and the ECO opening encyclopedia"); },
  },
  {
    name: 'chess.js',
    author: 'Jeff Hlywa',
    license: 'BSD-2-Clause',
    url: 'https://github.com/jhlywa/chess.js',
    get note() { return uiText("Hamle kuralları, PGN ve FEN doğrulama", "Move legality, PGN and FEN validation"); },
  },
  {
    name: 'React, Vite, vite-plugin-pwa, Tailwind CSS & Lucide',
    get author() { return uiText("Açık Kaynak Topluluğu", "Open source community"); },
    license: 'MIT / ISC',
    url: 'https://github.com/vite-pwa/vite-plugin-pwa',
    get note() { return uiText("Kullanıcı arayüzü, PWA önbellekleme ve simgeler", "Interface, offline caching and icons"); },
  },
  {
    name: 'Montserrat, Figtree & Martian Mono (@fontsource)',
    author: 'ATELIER ANCHOR, Erik Kennedy & Evil Martians',
    license: 'OFL-1.1',
    url: 'https://fontsource.org',
    get note() { return uiText("Yerel sunulan Nane arayüz ve satranç saati yazı tipleri", "Locally hosted interface and chess clock fonts"); },
  },
  {
    name: 'Cloudflare Workers & Wrangler',
    author: 'Cloudflare, Inc.',
    license: 'MIT / Apache-2.0',
    url: 'https://github.com/cloudflare/workers-sdk',
    get note() { return uiText("Gerçek zamanlı satranç odaları, eşleştirme ve kenar sunucu (Durable Objects)", "Live chess rooms, matchmaking and Durable Objects"); },
  },
];

const PIECE_ATTRIBUTION: Array<{ name: string; author: string; license: string }> = [
  { get name() { return uiText("cburnett (Klasik)", "cburnett (Classic)"); }, author: 'Colin M.L. Burnett', license: 'GPLv2+' },
  { name: 'merida', author: 'Armando Hernandez Marroquin', license: 'GPLv2+' },
  { name: 'chessnut', author: 'Alexis Luengas', license: 'Apache-2.0' },
  { name: 'fantasy', author: 'Maurizio Monge', license: 'MIT' },
  { name: 'celtic', author: 'Maurizio Monge', license: 'MIT' },
  { name: 'spatial', author: 'Maurizio Monge', license: 'MIT' },
  { name: 'kiwen-suwi', author: 'neverRare', license: 'CC BY 4.0' },
  { name: 'rhosgfx', author: 'RhosGFX', license: 'CC0 1.0' },
  { name: 'shapes', author: 'flugsio', license: 'CC BY-SA 4.0' },
];

export function AboutLicensesModal({ open, onClose }: AboutLicensesModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Lisanslar ve Atıflar", "Licenses and credits")}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <Scale className="w-4 h-4 text-ana" />
            {uiText("Hakkında & Açık Kaynak Lisansları", "About and open source licenses")}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-zemin border border-cizgi space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/art/app-icon.webp"
                  alt="CloudChess"
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-lg object-cover object-center shrink-0 shadow-xs"
                />
                <span className="font-bold text-metin">CloudChess v5</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-safran/20 text-ana font-mono font-bold text-[11px]">
                GNU GPL-3.0
              </span>
            </div>
            <p className="text-metin-soluk leading-relaxed">
              {uiText("CloudChess, Stockfish ve Chessground bileşenleri nedeniyle GNU Genel Kamu Lisansı (GPL-3.0) altında özgür ve açık kaynaklı yazılım olarak sunulur.", "CloudChess includes Stockfish and Chessground and is distributed as free and open source software under the GNU General Public License (GPL-3.0).")}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-metin-soluk">
              {uiText("Motorlar, Yapay Zeka & Kütüphaneler", "Engines, AI and libraries")}
            </h3>
            <div className="space-y-1.5">
              {LIBRARIES.map((lib) => (
                <div
                  key={lib.name}
                  className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <a
                      href={lib.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-metin hover:text-ana"
                    >
                      {lib.name} <ExternalLink className="w-3 h-3" />
                    </a>
                    <div className="text-[11px] text-metin-soluk mt-0.5">{lib.note}</div>
                    <div className="text-[10px] text-metin-soluk mt-0.5">{lib.author}</div>
                  </div>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 text-ana shrink-0">
                    {lib.license}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-metin-soluk">
                {uiText("Taş Setleri Atıfları (Lichess Açık Kaynak)", "Piece set credits (Lichess open source)")}
              </h3>
              <a
                href="https://github.com/lichess-org/lila/tree/master/public/piece"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-ana hover:underline"
              >
                {uiText("Kaynak", "Source")} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="bg-zemin border border-cizgi rounded-xl divide-y divide-cizgi">
              {PIECE_ATTRIBUTION.map((p) => (
                <div key={p.name} className="px-3 py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium text-metin">{p.name}</span>
                    <span className="text-metin-soluk"> — {p.author}</span>
                  </div>
                  <span className="font-mono text-[10px] text-metin-soluk shrink-0">
                    {p.license}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
