# CloudChess performans ve doğrulama notları

Ölçümler bulut ortamındaki başsız Chromium'da, geçici tarayıcı profilleriyle yapıldı. Süreler aksi belirtilmedikçe beş çalıştırmanın ortancasıdır. Canlı site ve fiziksel mobil cihazlar ölçülmedi.

## Oyun geçmişi

Önceki sürüm, 40 oyun istendiğinde bile arşivin tamamını belleğe alıp sıralıyordu. IndexedDB sürüm 2, tarih damgasının negatifini indeksler. Böylece tek bir sınırlı sorgu önce en yeni oyunları, eşit tarihlerde de eski sıralamayla aynı kimlikleri döndürür. Eksik veya geçersiz tarihler önceki sürümde olduğu gibi 0 kabul edilir.

| Yerel Vite sunucusunda 5.000 kayıt | İstenen oyun | Önce | Sonra |
|---|---:|---:|---:|
| Kısa PGN | 40 | 145 ms | 2 ms |
| Uzun metin ve 15 örnek analiz girdisi | 40 | 870 ms¹ | 5 ms |
| Aynı analizli arşiv | 200 | — | 30 ms |
| Aynı analizli arşiv | 500 | — | 106 ms |

¹ Analizli arşivde eski tam okuma ve sıralama yöntemi bir kez çalıştırıldı. Arşivin JSON karşılığı yaklaşık 18,3 milyon karakter, ilk 40 kaydınki 147 bin karakterdi. Bu değerler sonuç kümesinin büyüklüğünü gösterir. Tarayıcının bellek tüketimi ayrıca ölçülmedi.

İlk açılışta eski kayıtlar tek bir yükseltme işlemi içinde indekslenir. Bu tek seferlik süre tabloya dahil değildir. Eski bir sekme geçişi engelliyorsa sekmeyi kapatıp geçmişi tekrar açın. Geçiş testi 1.003 kayıtta tarih eşitliği, saat dilimi farkı, eksik ve geçersiz tarih ile analiz bilgilerini kapsadı. 0, 40, 200, 500 ve tüm kayıtlar için dönen kimlikler eski yöntemle eşleşti.

## Toplu PGN aktarımı

128 karakterden uzun girdiler desteklenen tarayıcılarda ayrı bir Web Worker içinde ayrıştırılır. Daha kısa girdiler ve Worker desteği olmayan tarayıcılar mevcut eşzamanlı ayrıştırıcıyı kullanır. Ayrıştırma sırasında iptal, çalışanı sonlandırır. Kayıt aşamasında iptal düğmesi kaldırılır. Veritabanına yazma başarısız olursa giriş korunur.

Aynı 11 yarım hamlelik oyunun 100 kopyasında geliştirme sürümünün önceki eşzamanlı süresi 266 ms idi. Ayrı iş parçacığıyla ilk geliştirme ölçümünde 449 ms görüldü. Üretim paketindeki çalışanla 100 oyun 430 ms, 1.000 oyun tek denemede 2.555 ms sürdü. Sürelere çalışanın başlatılması ve sonuç aktarımı dahil, veritabanına yazma hariçtir. Toplam süre arttı. Kazanım arayüzün yanıt verebilmesidir. Chromium PerformanceObserver ölçümünde ayrıştırma sırasında ana iş parçacığında 50 ms veya daha uzun görev kaydedilmedi.

## Maia ve ağ kullanımı

Model ve ONNX çalışma zamanı diskte yaklaşık 37 MB tutar. Bot ekranında isteğe bağlı ön yükleme vardır. Tarayıcı veri tasarrufu bildirdiğinde seçenek gizlenir. Oyun başlarken devam eden yükleme paylaşılır. Boyutu bilinen, sıkıştırılmamış model tek bir hedef tamponda biriktirilir. Ağ hatası önbelleği silmez. Model yüklenemezse oyun boyunca Stockfish kullanılır.

Yerel üretim paketinde ön yükleme, yeniden başlatma, önbellekten çevrimdışı ilk hamle ve model isteği engellendiğinde Stockfish ile iki bot hamlesi denendi. Aynı maçta başarısız model isteği tekrarlanmadı. Çevrimdışı Maia kullanımı için varlıkların önceden başarıyla yüklenmesi gerekir.

## Tekrar kontrol

- `npm run lint`, `npm run typecheck`, `npm test` ve `npm run build:web` çalıştırın.
- Aynı ilk 10 yarım hamleye sahip iki farklı PGN'yi yükleyin. Tekrar içe aktarınca kopya oluşmadığını ve eski kaydın analiz puanının korunduğunu doğrulayın.
- Büyük bir PGN aktarımını iptal edip tekrar başlatın. IndexedDB kapalıyken kaydın hata gösterdiğini ve metnin kaldığını kontrol edin.
- Beyazla e4 oynayıp terk edin. Geçmiş ve PGN sonucu 0-1 olmalı. Siyahla ilk bot hamlesinden önce yeniden başlatın. Bot oynadıktan sonra terk edildiğinde sonuç 1-0 olmalı.

## Açılış paketi (Web Worker) ve giriş paketi bölme

- `practical-v1.json` (~9,8 MB) ve `opening-evals-v1.json` (~1,5 MB) artık ayrı bir Web Worker (`web/src/utils/practicalBook.worker.ts`) içinde indirilir, ayrıştırılır ve filtrelenir; ana iş parçacığına yalnızca o konumun hamle/değerlendirme özeti gönderilir (`practicalBookClient.ts`). Worker desteği veya yükleme başarısız olursa otomatik olarak ana iş parçacığı yedeği devreye girer.
- `StudyFocusStrip`, `OpenRoomsSection`, `BotPlaySection` ve `PositionalStudyPanel` `React.lazy` ile ayrıldı. Yeni misafirler `hasStoredGamesOrRepertoire()` (`IDBObjectStore.count()`) boş döndüğünde çalışma şeridini indirmez.
- Ana giriş paketi (`index-*.js`) **359,66 kB → 241,84 kB** ham (**109,88 kB → 69,40 kB** gzip, −%37) seviyesine indi ve Vite chunk uyarısı sıfırlandı.

## Çevrimdışı önbellek yönetimi ve yatay ekran uyumu

- `web/src/utils/offlineCache.ts` büyük ONNX/WASM dosyalarını belleğe `Blob` olarak almadan `Content-Length` başlığı ve boyut tahminleriyle denetler; yalnızca `SettingsModal` içindeki önbellek bölümü açıldığında çalışır.
- `scripts/check-responsive-offline.py` 6 ekran boyutunda (`320×680`–`1280×720`) yatay taşma ve kısa yatay ekranlarda (`667×375`, `844×390`) tahta yüksekliği sınırını, klavye hamle girişini, erişilebilir `role="switch"` anahtarlarını ve çevrimdışı durum şeridini başsız Chromium'da doğrular.

## Koç yanıtları tembel yükleme ve MoveNote kapsamı

- `web/src/utils/coachRepliesLoader.ts` ile `coachReplies.ts` ana `MoveNote` paketinden ayrıldı: **`coachReplies-*.js` `90,72 kB` ham (`17,50 kB` gzip)** ayrı tembel parça olarak üretiliyor; `MoveNote-*.js` `49,56 kB` ham (`16,92 kB` gzip), ana giriş **`index-*.js` `243,31 kB` ham (`69,90 kB` gzip)** seviyesinde kaldı.
- `strategyNote.ts` içine Dalga 2 (8 motif) ve Dalga 3 (yalnızca `null` dönen durumlarda devreye giren şah çıkışı/vezir tahtada şah, açık/yarı açık hatta kale, arka sıra kale kaydırma, kenar/merkez at, vezir yeniden konumlama, fil geri çekme, sakin `g`/`b` piyon sürüşü) motifleri eklendi; benzersiz `MoveNote` kapsamı **`%82,2 → %98,1 → %99,8`** (`8.174 / 8.192`, `partial: 3865/3865`, `full: 3836/3865`, `rule: 8108`, `authored: 66`, `none: 18`) seviyesine yükseldi.

## Dalga 4 paket ve doğrulama metrikleri

- `npm run build:web` (`7,05 s`): `index-B1-OiXAy.js` **243,44 kB** ham (**69,97 kB** gzip), `MoveNote` **49,56 kB**, `coachReplies` **90,72 kB**, `PositionalStudyPanel` **12,08 kB**, `InsightsView` **34,01 kB**, `AnalysisSandboxView` **40,18 kB**.
- Modülerleşme satır sayıları: `worker/src/index.ts` **1719 → 1045** (`routes/{http,admin,community}.ts`), `web/src/components/AnalysisSandboxView.tsx` **1208 → 931** (`components/analysis/*`).
- Test kapsamı: **121/121** birim + **13/13** Worker E2E; `check-responsive-offline.py` 6 ekran boyutunda ve `1/20` / `0/20` + `Endgame (3)` filtre kontrolleriyle geçti.

## Dalga 5 paket ve doğrulama metrikleri

- `npm run build:web` (`7,46 s`): `index-BaZjkYyF.js` **243,49 kB** ham (**69,99 kB** gzip), `coachReplies-DkJO-KUy.js` **91,63 kB** (**17,80 kB** gzip), `annotatedPgn-amzNMCcO.js` **2,41 kB** (**1,24 kB** gzip), `HistoryDrawer-DbZzF3HA.js` **13,32 kB** (**4,21 kB** gzip), `OpeningsRepertoireView-aGsInM2H.js` **81,52 kB** (**27,43 kB** gzip), `MoveNote-CLAsEmpZ.js` **53,55 kB** (**18,50 kB** gzip), `PostGameAnalysisSection-pMQVxT7E.js` **49,41 kB** (**14,17 kB** gzip), `AnalysisSandboxView-D0C71Ofz.js` **40,95 kB** (**13,93 kB** gzip).
- Test ve veri kapsamı: `lint` (**266** dosya), **125/125** birim + **13/13** Worker E2E, `coachReplies` `989` konum / `20` karar tuzağı, `measure-move-notes.mjs` **8.174/8.192** (`%99,8`), `verify-practical.mjs` (`12.451` arşiv, `573.237` maç); başsız Chromium kontrollerinin tümü geçti.

## Dalga 6 paket ve doğrulama metrikleri

- `npm run build:web` (`7,25 s`): `index-B-AWZw3-.js` **243,49 kB** ham (**69,99 kB** gzip), `coachReplies-DkJO-KUy.js` **91,63 kB** (**17,80 kB** gzip), `OpeningsRepertoireView-2v-3_6e0.js` **100,86 kB** (**33,46 kB** gzip), `AnalysisSandboxView-BMW2h6GA.js` **47,95 kB** (**16,13 kB** gzip), `PostGameAnalysisSection-CYhMpeIO.js` **54,19 kB** (**15,54 kB** gzip), `repertoire-DN5fvyZF.js` **3,62 kB** (**1,71 kB** gzip).
- Test ve veri kapsamı: `lint` (**276** dosya), **131/131** birim + **13/13** Worker E2E, `30` açılış ailesi, `measure-move-notes.mjs` **8.174/8.192** (`%99,8`), `verify-practical.mjs` (`12.451` arşiv, `573.237` maç); başsız Chromium kontrollerinin tümü geçti.

## Dalga 7 paket ve doğrulama metrikleri

- `npm run build:web` (`7,53 s`): `index-CwtmTQae.js` **243,49 kB** ham (**69,99 kB** gzip — ilk giriş paketi artışı sıfır), `OpeningsRepertoireView-BPzk5zTE.js` **107,38 kB** (**35,17 kB** gzip), `MoveNote-B-uiwrYN.js` **59,12 kB** (**20,29 kB** gzip), `EndgameTrainerView-C4Rqklwv.js` **26,93 kB** (**8,77 kB** gzip), `positionGuide-Ca8XL1Wd.js` **11,94 kB** (**5,07 kB** gzip).
- Test ve veri kapsamı: `lint` (**278** dosya), **133/133** birim + **13/13** Worker E2E, `24` küratörlü açılış hattı, `90` iki dilli özel açılış notu (`authored: 86` katalog eşleşmesi, `measure-move-notes.mjs` **8.174/8.192**, `%99,8`), `110` oyunsonu dersi (`30` Syzygy doğrulamalı uzun ders + `80` teknik serisi), `verify-practical.mjs` (`12.451` arşiv, `573.237` maç); başsız Chromium kontrollerinin tümü (`check-navigation.py`, `check-maia.py`, `check-responsive-offline.py`) geçti.

## Dalga 8 (5.1.1) paket, modülerleşme ve doğrulama metrikleri

- `npm run build:web` (`7,23 s`): `index-DdMaODPn.js` **247,75 kB** ham (**71,29 kB** gzip), **15** önceden oluşturulmuş rota HTML'i + `sitemap.xml` (**16** URL), PWA ön önbellek **80** girdi (**1.896,91 KiB**).
- Başlıca tembel parçalar: `BoardEditorModal` **12,99 kB** (**4,71 kB** gzip), `StudyNotebookDrawer` **7,43 kB** (**2,58 kB** gzip), `SimulPanel` **13,44 kB** (**3,88 kB** gzip), `AnalysisSandboxView` **67,05 kB** (**21,89 kB** gzip), `TournamentsView` **41,68 kB** (**10,42 kB** gzip), `LichessPlayView` **68,85 kB** (**17,59 kB** gzip), `OpeningsRepertoireView` **107,38 kB** (**35,18 kB** gzip), `EndgameTrainerView` **26,93 kB** (**8,78 kB** gzip), `coachReplies` **91,63 kB** (**17,80 kB** gzip), `MoveNote` **59,12 kB** (**20,29 kB** gzip).
- Modülerleşme satır sayıları:
  - `worker/src/LobbyHub.ts`: **3.036 → 1.680** (`hub/{auth,games,realtime,simuls}.ts`)
  - `worker/src/ChessRoom.ts`: **1.910 → 1.001** (`room/wsHandlers.ts`)
  - `web/src/hooks/useAuthAndSocial.ts`: **1.915 → 1.296** (`utils/{adminApi,hubApi}.ts`)
  - `web/src/components/LichessPlayView.tsx`: **1.858 → 1.331** (`components/lichess/{LichessActiveGameBoard,LichessActiveGameView,LichessAccountCard,LichessConnectedLobbyView}.tsx`)
- Test ve doğrulama kapsamı: `lint` (**299** dosya), `typecheck` (0 hata), **137/137** birim + **17/17** Worker E2E (Dalga 5–7 + Berserk, Team Battle, Simul, Custom Time Odds dahil); `verify-maia-onnx.mjs`, `verify-practical.mjs` (`12.451` arşiv, `573.237` maç) ve `measure-move-notes.mjs` (**8.174 / 8.192**, `authored: 86`, `%99,8`) geçti.


