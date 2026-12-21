# CloudChess • analiz, açılış ve eğitim devri

## Nereden başlamalı?

Önce `git status -sb` ile çalışma ağacını ve `git log -3 --oneline` ile son sürümü kontrol et. Projenin dili Türkçe ve İngilizce. İlerleme kullanıcıya ait tarayıcıda tutuluyor. Mağaza, görev, ödül veya günlük giriş zorunluluğu ekleme.

| Ekran | Kullanıcı akışı | Uygulama |
| --- | --- | --- |
| [/analysis](https://cloudchess.online/analysis) | İnsansı analizi aç, Elo seç, önerilen hamleleri tahtada karşılaştır. Tam maç analizinde incelenecek hamleden önceki konuma dön. | MaiaAnalysis, maia.worker, mistakeExplainer |
| [/insights](https://cloudchess.online/insights) | Rengini belirttiğin analiz edilmiş maçları aç. Hatalarını yeniden oyna panelinde evre seç, hamle yap, gerekirse ipucu al. | RetryPositions, retryPositions, insightsEngine |
| [/openings](https://cloudchess.online/openings) | Tuzak seç, karar konumunu veya iki farklı devamı aç. Elo ağacında bant ve tempo seç. Varyantı kaydet ve FSRS tekrarına geç. | OpeningDecisions, PracticalTree, practicalBook, useOpeningReview |
| [/puzzles/training](https://cloudchess.online/puzzles/training) | Çalışma yolundaki 12 konudan birini seç. Bir soruyu ipucusuz doğru çöz. Sonuç bu cihazda saklanır. | PuzzleView, learningPath |
| [/lessons](https://cloudchess.online/lessons) | 30 uzun dersten ya da 80 teknik serisinden birini seç. Kategori ilerleme çubuğu, hedef/taraf filtreleri ve önerilen sıradaki ders ile çalış. | EndgameTrainerView, EndgameProgressStrip, endgameFilter, positionGuide |

## 2 • Analiz

- Maia, tüm yasal hamleler üzerindeki seçim olasılığını tahmin ediyor. Bu değer kazanma olasılığı değil. Stockfish puanı ayrı gösteriliyor. Varsayılan Elo iki taraf için 1500. Renklere göre Elo seçeneği ile beyaz ve siyah ayrı ayarlanabilir. Yanıtları karşılaştır bölümünde Maia, Stockfish, maçta oynanan ve işaretlenen adaylar için üçer olası cevap gösterilir. Seçilen dalda en fazla sekiz yarım hamle ilerlenebilir. Aynı panelde en fazla 32 konum bellekte tutulur. Model yalnızca talep edildiğinde yükleniyor.
- [CSSLab Maia3](https://github.com/CSSLab/maia3), [resmî 5M kontrol noktası](https://huggingface.co/UofTCSSLab/Maia3-5M) ve [kullanılan ONNX dönüşümü](https://huggingface.co/cemoss17/maia3-onnx/tree/2a8295492e802fdea829cc9d30d8ad42fc3c7f72) ayrı kaynaklar. Hugging Face LFS kaydını ve yerel dosyayı karşılaştırdım. Boyut 22.550.022 bayt, SHA-256 değeri `f7bd01b3e41dceb5e93eb9f4c61e9c4db8b35411effd1d8c984b006cd74bb804`. Bu kontrol dönüşümün resmî kontrol noktasıyla sayısal eşdeğerliğini veya Elo kalibrasyonunu kanıtlamaz. ONNX deposu ayrı bir ağırlık lisansı belirtmiyor. Yeni dağıtım seçenekleri için lisans koşullarını hak sahibiyle netleştir.
- [Stockfish](https://github.com/official-stockfish/Stockfish) ve [tarayıcı sürümü](https://github.com/nmrugg/stockfish.js) ile analiz yapılıyor. Somut taktikler önce kontrol ediliyor. Şah güvenliği, erken vezir hareketi ve üst üste piyonlar için gözlemlenebilir koşullar varsa ilgili açıklama seçiliyor.
- Son 500 kayıt içindeki kullanıcı hataları FEN’in ilk dört alanıyla gruplanıyor. Aynı maçtaki tekrarlar tek sayılıyor. Öncelik sırası farklı maçlarda tekrarlanma sayısı, motif sıklığı ve beklenen skor kaybı. Bir oturum en çok 12 konum getiriyor. Alıştırma kayıtlı motor hamlesini soruyor. Diğer yasal cevapları kayıp diye puanlamıyor.
- Evre doğruluğu, o evre için analiz verisi olan maçların ortalaması. Örneklem sayıları görünür. Eski kayıtlarda yeni sınıfların görünmesi için yeniden analiz gerekli.

## 3 • Açılış verileri

- [Lichess maç ve değerlendirme arşivleri](https://database.lichess.org/) ve [ECO sözlüğü](https://github.com/lichess-org/chess-openings) CC0. Mevcut örneklem 1 Ocak ve 1 Eylül 2025 tarihli 573.237 maçtan oluşuyor. 28.012 pozisyon, 213.141 konum-hamle çifti, sözlükle eşleşen 1.651 konum ve 355 ECO kodu var. İstatistikler tüm Lichess oyuncularını temsil etmiyor.
- Maç istatistiklerini yeniden üretmek için [practical-book.md](scripts/practical-book.md) kullan. [Lichess hazır değerlendirmelerinin](https://database.lichess.org/#evals) ilk 25.000.000 sıkıştırılmış baytında bulunan tam satırlar tarandı. Sıkıştırılmış kesitin SHA-256 değeri `980ef37ad7c91796800b9975710fd79666c49ac8a3c848fd331377569df4d225`. Kaynak düzenli yenilendiği için ileride sonuç değişebilir.
- `scripts/join-evals.py` sıkıştırması açılmış JSONL akışı okur. Sadece pratik havuzdaki pozisyonları tutar. En az 12 derinlikte, en az üç adaylı ve ilk adayları santipiyon cinsinden puanlanmış en derin kaydı seçer. Mat puanlarını santipiyona dönüştürmez. Şahın kaleye gittiği rok gösterimini standart UCI biçimine çevirir. Sonuç 12.451 konum ve yaklaşık 1,5 MB. İlk sayfa yüklenirken indirilmez.
- Yeni kesit oluştururken HTTP 206 yanıtını ve dosya boyutunu kontrol et. Kesitin yarıda bitmesi zstd hatası üretebilir. Tam arşiv işleniyorsa bu hatayı kabul etme. Eski çıktıyı doğrulanmamış veriyle değiştirme.
- Ağaçta hamle başına en az 15 oyun aranır. Rakipte en az %5 payı olan yanıtlar açılır. Öğrenci tarafında en iyi değerlendirmeden 50 cp içindeki adaylar arasından maç skoru en yüksek olan seçilir. Beraberlik yarım puan. Arşivde olmayan konumlarda cihazdaki Stockfish kullanılır. En çok 48 konum genişletilir.
- [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) tekrarları aynı konumun alternatif hedeflerini birlikte planlıyor. Yanlış kart iki kart sonrasına veya kısa kuyruğun sonuna eklenir. Güçlü alternatif için çalışan motor ve yeterli derinlik gerekir. Açılış sapmaları için `gamePractice.ts` kullanılıyor.

## 4 • Eğitim

- İlk 22 dersin kimlikleri korunuyor. Yeni 80 kısa alıştırma 10 teknik aileye ayrıldı. 40 beyaz ve 40 siyah konumu var. Syzygy WDL ile her yasal ilk hamle tarandı. Hedefi koruyan tek hamle kabul ediliyor. Devam ağacındaki 254 karar konumunda hedefi koruyan tüm hamleler kabul ediliyor. Savunma, sonucu koruyan hamleler arasında oyuncunun doğru seçeneklerini azaltacak şekilde seçiliyor. scripts/build-technique-tree.py ile köklerden yeniden üret. En hızlı mat iddiası yok.
- Üretim için Python 3.12 ve `chess==2.0.0` ile [python-chess örnek Syzygy dosyaları](https://github.com/niklasf/python-chess/tree/main/data/syzygy/regular) kullanıldı. Tablolar depoya eklenmedi. `python scripts/build-technique.py /tablo/dizini` deterministik seçim yapıyor. Yeniden üretirken eski kullanıcıların ilerlemesini korumak için konum sırasını karşılaştır.
- [Lichess bulmaca arşivindeki](https://database.lichess.org/#puzzles) yerel 12.000 soruya dayalı çalışma yolu üç bölümden oluşuyor. Temeller, oyun ortası, hesap ve oyun sonu. Konu başına bir başarılı soru ilerleme göstergesidir. Ustalık ölçümü değildir.
- Çevrimdışıyken kısa oyun sonları ve önceden önbelleğe alınmış bulmaca paketleri kullanılabilir. İlk ziyaret, indirilmeyen paketler, canlı kaynaklar ve bazı motor işlevleri ağ gerektirir.

## 5 • Kontrol ve devam

Yerel doğrulama sırası aşağıdadır. Cloudflare web dağıtımı ana dala gönderimle tetiklenir.

```sh
npm ci
node scripts/ensure-web-assets.mjs
npm run lint
npm run typecheck
npm test
npm run build:web
node scripts/verify-practical.mjs
node scripts/verify-maia-onnx.mjs
```

Yayın kontrolleri için `node scripts/check-production.mjs`, `python scripts/check-navigation.py` ve `python scripts/check-google-button.py` kullan. Bunlar gerçek hesap bilgisi gerektirmez.

### 5.1.1 Güncellemesi ile Eklenenler

- **Yerel Yedekleme & Geri Yükleme:** `SettingsModal` içinde kimlik doğrulama/Lichess anahtarlarını dışlayan JSON dışa/içe aktarım (`web/src/utils/backup.ts`, birleştir/değiştir modu).
- **Görsel Tahta Düzenleyici:** `/analysis` içinde tembel yüklenen `BoardEditorModal.tsx` ve `boardEditor.ts` (FEN doğrulama, rok otomatik budama, bot/oda başlatma).
- **Dallanan Varyant Ağacı & Çalışma Defteri:** `/analysis` içinde RAV, yorum, `$n`/sembol NAG destekli `variationTree.ts`, `VariationMoveTree.tsx` ve `StudyNotebookDrawer.tsx` (`web/src/storage/studies.ts`).
- **Canlı Maç & Turnuva Geliştirmeleri:** Özel saat handikapı (`clockOdds`, derecesiz zorunlu), Arena/Team Battle **Berserk**, Kulüp Takım Savaşları (`team_battle`, `tournamentScoring.ts`), Simultane Gösteriler (`worker/src/hub/simuls.ts`, `SimulPanel.tsx`).
- **Modülerleştirme & Doğrulama:** `LobbyHub.ts` (`1.680`), `ChessRoom.ts` (`1.001`), `useAuthAndSocial.ts` (`1.296`), `LichessPlayView.tsx` (`1.331`); `scripts/verify-maia-onnx.mjs` ve `scripts/practical-book.py --summary` eklendi. **137/137** birim ve **17/17** Worker E2E testi geçti.

### Sonraki ayrıntılı kontrol

1. ONNX ve resmî 5M modeli aynı FEN, hamle geçmişi, renk ve Elo değerlerinde çalıştır. Yasal hamle sıralaması ve olasılık farklarını raporla (`scripts/verify-maia-onnx.mjs` yerel bütünlük ve `maiaPolicy.ts` arayüzünü doğrular).
2. Ayrı bir diskli ortamda daha geniş tarih aralıklarıyla Elo tablosu oluştur (`scripts/practical-book.py --summary` ile `1000`/`2200` kuyruk gözlemlerini karşılaştır). Örneklem uçlarında seçimlerin kararlılığını ölç. Yeni veri yayımlanırsa sürümlü dosya ve önbellek adlarını birlikte güncelle.
3. Fiziksel Android cihazda bellek ve ilk Maia yükleme süresini, tablet ve yatay ekranlarda hamle girişini ölç. Kayıtlı hesap, parola e-postası ve gerçek OAuth testlerini ayrı tut.
4. Konumsal oyun yolunu uzun, birden fazla kabul edilebilir plan içeren açıklamalı maçlarla genişlet. 80 teknik serisi üç oyuncu hamlesi veya oyun sonu ile sınırlı.

## Kişisel antrenman turları

/insights ekranında kendi rengin belirlenmiş, analizli bir oyunla Hatalarını yeniden oyna bölümünü aç. İlk denemede çöz, ipucu kullan ve konum geç seçeneklerini ayrı ayrı dene. Tekrar turuna yalnızca yardımla veya yeniden deneyerek çözülenler ve geçilenler girer.
İlerleme tarayıcıda hesap ve evre bazında saklanır. Kart sırası, konumlar veya hedef hamleler değişince tur sıfırlanır. Yenileme ve analizden geri dönüşte aynı kartı kontrol et.

Yeni analizlerde hatalar için en fazla beş yarım hamle kaydedilir. Kişisel antrenman ilk hamle ile eşleşen yasal devamları oynatır. Eski kayıtlarda devam yoksa maçı tekrar analiz et.

## Birleşik çalışma akışı ve konumsal dersler

- Ana lobideki `StudyFocusStrip` (`web/src/utils/studyFocus.ts`) yalnızca yerel aktivitesi olan kullanıcılara en fazla üç öneri gösterir: zamanı gelen açılış FSRS kartları, tekrarlanan kişisel hatalar, yarım kalan oyunsonu dersi, çalışma yolundaki sıradaki konu ve konumsal plan dersleri. Yeni misafirde boş kalır.
- Bitmiş oda (`RoomView`) ve bot (`BotGameView`) oyunlarından doğrudan `AnalysisSandboxView` stüdyosuna (Maia + Stockfish) geçiş eklendi. `InsightsView` evre kartından ilgili açılış/oyunsonu/konumsal çalışma ekranına doğrudan gidilebilir.
- `MaiaReplies` içinde seçilen insansı devam yolu tek tıkla ana analiz tahtasına aktarılabilir (`Ana tahtada incele`).
- `RetryPositions` içinde ses geri bildirimi, 420 ms rakip yanıt gecikmesi, geçersiz hamle koruması ve alternatif mat kabulü (`evaluateRetryAttempt`) eklendi.
- `/lessons` ekranına 8 çok-planlı konumsal çalışma dersi (`web/src/data/positionalStudies.ts`, `PositionalStudyPanel.tsx`) eklendi. Her ders en az iki geçerli stratejik plan içerir ve ilerleme `cloudchess_positional_progress_v1` altında tutulur.

## Hamleye bağlı açıklamalar

Açılış kaşifi, analiz, Maia devam tahtası ve kişisel antrenman çözümü aynı MoveNote bileşenini kullanır. web/src/data/openingNotes.ts içindeki anahtar hamleden önceki ilk dört FEN alanı ve UCI hamlesidir. Yeni bir satırda başlangıçtan itibaren SAN dizisini ve iki dilde açıklamayı da kaydet. npm test tüm dizileri oynatarak anahtarı denetler.
web/src/utils/moveNote.ts özel metin yoksa tahtadan doğrulanabilen motiflere bakar. FEN ve hamle uyuşmazsa açıklama gösterilmez. Kontrol için analizde 1. e4 e5 2. Nf3 Nc6 3. Bc4 ile 1. e4 c5 2. Bc4 konumlarını karşılaştır. İlkinde f7 açıklaması, ikincisinde d5 üzerindeki baskı görünmeli.

## Mobil yatay, tablet, çevrimdışı önbellek ve erişilebilirlik (Odak 4)

- Yatay telefon / kısa ekranlarda (`orientation: landscape` ve `max-height: 560px`) tahta sahneleri `index.css` ve `openingStudio.css` içinde yüksekliğe göre sınırlandı (`boardH <= innerHeight - 50`); `/openings` iki sütunlu düzene geçer ve mobil alt çubuk 44 px yüksekliğe iner.
- `KeyboardMoveInput` (`useId`, `inputMode="text"`, `enterKeyHint="go"`, `aria-invalid`, `aria-describedby`, `h-9`) artık `AnalysisSandboxView` ve `PuzzleView` ekranlarında da `K` kısayoluyla odaklanabilir.
- `SiteBanner` çevrimdışı olduğunda (`offline`/`online` olayları) sakin bir durum şeridi gösterir. `SettingsModal` içinde tembel açılan **Çevrimdışı Önbellek & Depolama** paneli (`web/src/utils/offlineCache.ts`) indirilen Maia-3, Elo ağacı, Stockfish, bulmaca/ECO ve görsel önbelleklerini tek tek veya toplu olarak temizler.
- `AboutLicensesModal` içeriği `THIRD_PARTY_LICENSES.md` ile eşitlendi (`Maia-3` AGPL-3.0, `maia3-js` MIT, `cemoss17` ONNX, `ts-fsrs` MIT, `python-chess & Syzygy`). `SettingsModal` anahtarları `role="switch"` + `aria-checked` + `aria-label` taşır; modal kapatma düğmeleri etiketlidir.
- Otomatik doğrulama için `scripts/check-responsive-offline.py` eklendi.

## Konumsal açıklamalar ve örnek devamlar

- `web/src/utils/strategyNote.ts` piyon yapısını, açmazı, korumasız taşı, ileri karakolu ve opozisyonu inceler. Taş alma uyarıları için yasal yanıt ve hemen geri alma kontrol edilir. Motifler hamleye motor puanı vermez.
- `node scripts/measure-move-notes.mjs` açılış kataloğundaki aynı konum ve hamleyi bir defa sayar. 3.865 dizideki 8.192 farklı eşleşmeden **8.174 (%99,8)** tanesinde iki dilde metin var (`partial: 3865/3865`, `full: 3836/3865`). 66 eşleşme doğrudan yazılmış, 8.108 tanesi kurallardan üretilmiş (`none: 18`). Kalan eksik eşleşmeleri görmek için `--list-none` / `--list-partial` bayrakları kullanılabilir. Kütüphanedeki 70 özel metnin tamamı birim testinde ayrıca oynatılır. Bu ölçüm metin varlığını doğrular, satranç yorumunun kalitesini ölçmez.
- Pratik maç örneklemi veya tuzaklar değiştiğinde `node scripts/build-coach-replies.mjs` komutunu çalıştır. 500+ maçlık 989 konum (başlangıç dahil) için en az 15 örnekli ilk iki yanıt saklanır. `coachReplies` verisi `web/src/utils/coachRepliesLoader.ts` üzerinden tembel yüklenir (`coachReplies-*.js` ayrı parça) ve `CoachContinuation` içinde **Ana tahtada incele** ile **Repertuara kaydet** aksiyonları sunar.
- Analizde 1. e4 e5 2. Bc4 Nc6 3. Qh5 sonrasında Nf6 ve g6 dallarını aç. Ana tahta yerinde kalmalı; **Ana tahtada incele** düğmesi seçili dalı ana tahtaya aktarır. Mini tahtada birinci dal mat, ikinci dal savunma göstermeli.

## Dalga 2 modülerleştirme ve canlı deneyim cilası

- Büyük dosyalar davranış değişikliği olmadan parçalandı: `worker/src/ChessRoom.ts` (`1978 → 1848`, `worker/src/room/{types,pgn,clocks}.ts`), `RoomView.tsx` (`1470 → 1131`, `web/src/components/room/{RoomHeader,RoomAdminBar,RoomFinishedCard}.tsx`), `AdminPanelModal.tsx` (`2438 → 1064`, `web/src/components/admin/*`), `LichessPlayView.tsx` (`2643 → 2187`, `web/src/components/lichess/*`).
- `useChessRoom.ts` ve `RoomView.tsx`: yeniden bağlanma durumu + `online` dinleyicisi + **Şimdi dene** bannerı, kuyruklanmış premove iptal etiketi (`Escape` / tıklama) ve bitmiş oyunda `MoveNote` eklendi.
- `TournamentsView.tsx`: Swiss kuralları kartı (`+1`/`+0.5`/`0`/`+1 bay`, Buchholz), tur rozetleri ve tur filtresi, yeni tur `myActiveRoomCode` eşleşme uyarısı (`soundEngine.play('notify')`) eklendi.
- `ClubsView.tsx`: çevrimiçi üye sayısı, çevrimiçi-öncelikli sıralama, kulüp turnuva durum rozetleri (`Canlı`/`Yaklaşan`/`Bitti`/`İptal`) ve üyelere hızlı turnuva açma boş durumu eklendi.

## Dalga 3 test edilebilirlik, modülerleştirme ve MoveNote kapsamı

- Saf yardımcılar çıkarıldı ve birim testleriyle kapsandı (`115/115` birim + `13/13` E2E):
  - `web/src/utils/tournamentRounds.ts` (`collectRounds`, `filterByRound`, `filterTournamentList`, `shouldAlertPairing`)
  - `web/src/utils/clubSort.ts` (`sortClubMembers`, `countOnlineMembers`, `clubTournamentStatusKey`)
  - `web/src/hooks/useChessRoom.ts` içinde dışa aktarılan `reconnectDelay(attempt)`
- Büyük bileşenler davranış değişikliği olmadan bölündü:
  - `TournamentsView.tsx` (`1259 → 895`): `web/src/components/tournaments/{helpers.ts,TournamentRulesCard.tsx,TournamentListCard.tsx,TournamentCreateModal.tsx,TournamentStandingsCard.tsx}`
  - `LichessPlayView.tsx` (`2187 → 1857`): `web/src/components/lichess/{LichessActiveGameSidebar.tsx,LichessConnectScreen.tsx}`
- `scripts/measure-move-notes.mjs` aracına `--list-none` ve `--list-partial` bayrakları eklendi.
- `web/src/utils/strategyNote.ts` sonuna (yalnızca önceden `null` dönen durumlarda devreye giren) tahtadan doğrulanabilen yeni motifler eklendi: rok hakkını bırakan şah çıkışı, rakip vezir tahtadayken şah hamlesi, açık/yarı açık hatta kale, arka sırada kale kaydırma, kenar/merkez at, vezir geri çekme/yeniden konumlama, fil geri çekme ve sakin `g`/`b` piyon sürüşü. Kalan 18 eşleşme özel açılış manevraları (`Nb8`, `Nf1`, `Nf8`, `Rh3`, `Ra3` vb.) olarak bırakıldı.

## Parlak hamle sınıflandırması ve dolaylı feda tespiti

- SEE ve feda tespiti sıfır-DOM bağımlılıklı `web/src/engine/sacrifice.ts` modülüne çıkarıldı (`analyzer.ts` satır sayısı `805 → 634`).
- `evaluateMoveSacrifice` artık yalnızca hedef karedeki (`h.to`) doğrudan fedayı değil, küçük/büyük taşla dengesiz piyon kalkanı kırma (`seeLossOnTarget >= 3 && seeDiff <= -1`) ve başka karedeki kendi değerli taşını (`N/B/R/Q`) bilerek bırakma **dolaylı fedalarını** (ör. Légall matında `d1` vezirinin açıkta bırakılması) da yakalar. `isImmediateRecaptureAlongPV` 2. hamlede doğrudan mat varsa bunu basit takas olarak elemez.
- `web/src/engine/moveClassifier.ts` içinde **Parlak (`!!`)** kapısı **Harika (`!`)** kapısından ayrıldı: `deltaEP <= 0.025` içindeki gerçek fedalar, `gap` şartı olmadan, şah çekilirken yapılan karşı fedalar ve `best2 < 0.90` EP (alternatif zorunlu mat yok) olan bitirici fedalar (ör. Opera oyunu tarzı vezir fedasıyla mat) ile `gap >= 0.06` olan taktik alt terfiler (`=N`/`=R`/`=B`) `Parlak` sayılır. Blöf fedalar, kayıp konumdaki umutsuz fedalar (`epAfter < 0.42`) ve zaten ezici konumdaki şov fedaları reddedilir.
- Doğrulama: `117/117` birim testi (Yunan Hediyesi, Opera `Qb8+`, saf dolaylı `Nxe5`, kalite fedası `Rxc3`, sıkışmış taş/eşit takas negatifleri ve `classifyMove` senaryoları dahil) + `13/13` E2E geçti.

## Dalga 4: Parlak/Harika açıklamalar, 20 konumsal ders, Worker bölme ve kritik anlar

- **Faz 1 — Parlak (`!!`) & Harika (`!`) açıklamaları ve tahta vurguları**: `web/src/engine/mistakeExplainer.ts` içine `'brilliantSacrifice' | 'indirectSacrifice' | 'underpromotion' | 'greatMove'` motifleri eklendi; `analyzer.ts` feda/terfi bağlamını (`directSacrifice`, `indirectSacrifice`, `sacrificedSquare`, `isPromotion`, `isQueenPromotion`, `best2`) aktarır. `buildAnalysisArrows` (`chessHelpers.ts`) `played === best` olsa bile hedef kare çemberlerini çizer (Parlak/Harika için mavi, hatalar için kırmızı); `AnalysisPanel.tsx` olumlu açıklamaları `bg-ana/10 border-ana/40 text-ana` ve `Devam`/`Continuation` etiketiyle gösterir.
- **Faz 2 — 20 konumsal çalışma dersi ve kategori filtreleri**: `web/src/data/positionalStudies.ts` eşit materyalli ve `chess.js` ile doğrulanmış 12 yeni çalışmayla **8 → 20** derse genişletildi (tümü `followUp.length >= 4`, `category` ve `difficulty` alanlı). `web/src/utils/positionalFilter.ts` ve `PositionalStudyPanel.tsx` ile sayaçlı kategori filtreleri (`Tümü`, `Piyon Yapısı`, `Taş Etkinliği`, `Hücum`, `Oyunsonu`), `Kalanlar`/`Incomplete only` anahtarı ve zorluk rozetleri eklendi.
- **Faz 3 — Backend modülerleştirme**: `worker/src/index.ts` (**1719 → 1045** satır) içinden `worker/src/routes/{http,admin,community}.ts` modülleri ve `ChessRoom.ts` içinden `worker/src/room/validation.ts` (`sanitizeChatText`, `isValidSquare`, `normalizePromotion`) çıkarıldı. Tüm göreli Worker içe aktarımları Node test uyumluluğu için açık `.ts` uzantısını korur.
- **Faz 4 — Kritik anlar, İstatistik kartları ve `AnalysisSandboxView` bölme**: `web/src/utils/criticalMoments.ts`, `AnalysisPanel.tsx` filtre şeridi (`Tümü`, `Kritik`, `Parlak & Harika`, `Hatalar`), `BoardMoveControls.tsx` önceki/sonraki kritik atlama düğmeleri ve `AnalysisSandboxView.tsx` `[`/`]` kısayolları eklendi. `idb.ts` / `analysisPersistence.ts` en fazla 6 `Brilliant`/`Great` vurguyu saklar (`Brilliant` öncelikli); `insightsEngine.ts` geriye dönük uyumlu `classTotals`, `brilliantCount`, `greatCount` ve `bestMoments` üretir; `InsightsView.tsx` **Parlak ve Harika anların** ve **Hamle sınıfları dağılımı** kartlarını gösterir (`ReviewContext.initialPly` ile doğrudan ilgili hamleye gider). `AnalysisSandboxView.tsx` (**1208 → 931** satır) üç alt bileşene (`web/src/components/analysis/{SandboxEngineLinesCard,SandboxExplorerCard,SandboxToolsCard}.tsx`) bölündü.
- Doğrulama: `npm run lint` (262 dosya), `npm run typecheck`, `npm test` (**121/121** birim + **13/13** Worker E2E), `npm run build:web` (`index-B1-OiXAy.js` **243,44 kB** / **69,97 kB** gzip), `measure-move-notes.mjs` (**8.174/8.192**, `%99,8`), `verify-practical.mjs`, `check-navigation.py` (9/9), `check-maia.py` (`tr`/`en`) ve `check-responsive-offline.py` (6 ekran boyutu, 20 ders & `Endgame (3)` filtresi, çevrimdışı durum) geçti.

## Dalga 5: Açıklamalı PGN, 20 açılış tuzağı, FSRS olgunluk ve geçmiş filtreleri

- **Faz 1 — Analiz & PGN derinleştirme**: `web/src/utils/annotatedPgn.ts` (`formatEvalTag`, `classificationToNag`, `buildAnnotatedPgn`, `downloadTextFile`) ile `[%eval ...]`, NAG (`$1`/`$2`/`$3`/`$4`/`$6`) ve TR/EN açıklamalı PGN çıktısı eklendi. `EvalGraph.tsx` artık `Brilliant`/`Great`/`Mistake`/`Miss`/`Blunder` işaretlerini, odak halkasını, `MoveBadge` + `winDrop` başlığını, `role="slider"` klavye gezinmesini ve kompakt özet şeridini gösterir. `SummaryCard.tsx`, `PostGameAnalysisSection.tsx`, `SandboxToolsCard.tsx` ve `AnalysisSandboxView.tsx` üzerinden açıklamalı PGN indir/kopyala ve seçili konumdan **Bu konumdan botla oyna** (`onPlayFromFen`) akışı bağlandı.
- **Faz 2 — 20 açılış tuzağı, filtreler, repertuvar PGN ve FSRS olgunluk**: `web/src/data/openingTraps.ts` (`6 → 20` klasik tuzak: 12 `1.e4`, 6 `1.d4`, 2 `Diğer`, 7 elemanlı demet tipiyle) genişletildi ve `coachReplies.ts` yeniden üretildi (`989` konum, `decisions: 20`). `web/src/utils/trapFilter.ts` ve `OpeningDecisions.tsx` ile açılış grubu, savunan taraf, `Kalanlar` filtresi ve `localStorage` çalışma takibi (`cloudchess_traps_studied_v1`) eklendi. `web/src/utils/repertoireStats.ts` ve `OpeningsRepertoireView.tsx` ile FSRS olgunluk çubuğu (`Yeni`/`Öğrenilen`/`Olgun`/`bekliyor`) ve renk bazlı repertuvar PGN indir/kopyala eklendi.
- **Faz 3 — Oyun geçmişi arama, filtreleme ve toplu PGN**: `web/src/utils/historyFilter.ts` ve `HistoryDrawer.tsx` içine oyuncu/açılış/ECO arama, kaynak rozetleri, sonuç/analiz/`Parlak (!!)` filtreleri, kart üstü sınıf rozetleri (`!!`, `!`, `??`), tekli/filtrelenmiş PGN kopyala/indir ve boş filtre sıfırlama eklendi.
- Doğrulama: `npm run lint` (**266** dosya), `npm run typecheck`, `npm test` (**125/125** birim + **13/13** Worker E2E), `npm run build:web` (`7,46 s`, `index-BaZjkYyF.js` **243,49 kB** / **69,99 kB** gzip, `coachReplies-DkJO-KUy.js` **91,63 kB** / **17,80 kB** gzip), `measure-move-notes.mjs` (**8.174/8.192**, `%99,8`), `verify-practical.mjs`, `check-navigation.py` (9/9), `check-maia.py` (`tr`/`en`) ve `check-responsive-offline.py` geçti.

## Dalga 6: Tehdit oku, süre grafiği, 30 açılış ailesi ve repertuvar boşluk tarayıcısı

- **Faz 1 — Tehdit oku (`T`) ve anlık konum özeti**: `web/src/utils/positionSummary.ts` (`buildNullMoveFen`, `summarizePosition`) ve `web/src/components/analysis/PositionSummaryCard.tsx` eklendi. `AnalysisSandboxView.tsx` içinde `T` kısayoluyla açılan null-move Stockfish tehdidi (kırmızı ok, `DrawShape[]`) ve sıfır-motor maliyetiyle materyal dengesi, fil çifti, boştaki taşlar, geçer/izole/duble piyonlar ve şah güvenliği özeti gösterilir.
- **Faz 2 — Süre yönetimi grafiği (`TimeGraph`)**: `web/src/utils/timeStats.ts` (`computeMoveTimeStats`) ve `web/src/components/TimeGraph.tsx` eklendi; `PostGameAnalysisSection.tsx` içinde `EvalGraph` altında `[%clk]` verisinden hamle başına harcanan süre çubukları, `role="slider"` klavye gezinmesi, en uzun düşünülen 2 hamle ve hızlı hata (`≥30s` varken `≤5s`) atlama düğmeleri sunulur.
- **Faz 3 — 30 açılış ailesi, gizli silahlar ve açılış karnem**: `web/src/utils/openingStudy.ts` `13 → 30` açılış ailesine genişletildi (TR/EN piyon yapısı etiketleriyle `openingStructureOf`) ve `isHiddenGem` eklendi. `OpeningCatalog.tsx` piyon yapısı rozeti, **Gizli silah** / **Hidden gem** etiketi ve sıralama seçeneğini gösterir. `web/src/utils/openingReport.ts` ve `web/src/components/openings/OpeningReportCard.tsx` (`Benim maçlarım` altında) en güçlü ve en kırılgan açılışları özetler.
- **Faz 4 — Repertuvar boşluk tarayıcısı, çoklu-PGN/alt varyant ve kart notları**: `web/src/utils/repertoireGaps.ts` ve `web/src/components/openings/RepertoireGapFinder.tsx` pratik maç veritabanını best-first tarayıp en sık denk gelinecek cevapsız konumları (`Her N maçta 1`) listeler. `repertoire.ts` içine çoklu oyun, iç içe `(...)` alt varyantları ve `{ not }` yorumlarını destekleyen `importMultiPgnIntoRepertoire` eklendi. `OpeningsRepertoireView.tsx` içine kart arama ve satır içi not düzenleme (`putRepertoireEntry`) eklendi.
- Doğrulama: `npm run lint` (**276** dosya), `npm run typecheck`, `npm test` (**131/131** birim + **13/13** Worker E2E), `npm run build:web` (`7,25 s`, `index-B-AWZw3-.js` **243,49 kB** / **69,99 kB** gzip), `measure-move-notes.mjs` (**8.174/8.192**, `%99,8`), `verify-practical.mjs`, `check-navigation.py` (9/9), `check-maia.py` (`tr`/`en`) ve `check-responsive-offline.py` geçti.

## Dalga 7: Açılış ve oyunsonu derslerini derinleştirme

- **Faz 1 — Açılış dersleri (`12 → 24` küratörlü hat, `70 → 90` özel not, Rehberli öğren modu)**: `web/src/utils/openingWorkout.ts` içindeki `starterLines` 12 yeni klasik hatla **24**'e genişletildi (Sicilya Ejderha/Alapin, İki At, Viyana, Şah Gambiti, Dört At, Slav, Nimzo-Hint, Grünfeld, Katalan, Benoni, Réti) ve açılış grubu sınıflandırma/filtreleme yardımcıları (`classifyStarterGroup`, `filterStarterLines`, `countStarterLinesByGroup`) eklendi. `web/src/data/openingNotes.ts` `70 → 90` iki dilli özel açıklamaya çıkarıldı. `StudyShelf.tsx` grup filtreleri (`Tümü`/`1.e4`/`1.d4`/`Diğer`), pratik sayacı (`X/24`) ve en iyi skor rozeti sunar. `LineWorkout.tsx` içine adım adım yeşil oklu **Rehberli öğren** modu, her iki modda `moveNote` hamle açıklaması ve `OpeningsRepertoireView.tsx` bağlantısıyla tamamlanan hattı **FSRS repertuvarına kaydetme** (`onSaveToRepertoire`) eklendi.
- **Faz 2 — Oyunsonu dersleri (`22 → 30` uzun ders, toplam `110`, ilerleme şeridi ve filtreler)**: `web/src/data/endgameLessons.ts`, `web/src/data/endgameRoots.ts` ve `web/src/utils/positionGuide.ts` içine Lichess Syzygy tablolarıyla bire bir doğrulanmış **8 yeni klasik uzun ders** eklendi (`mate_knb_corner`, `pawn_distant_opp`, `pawn_triangulation`, `pawn_breakthrough`, `rook_vancura`, `rook_short_side`, `prac_fortress_qr`, `prac_good_knight`). `web/src/utils/endgameFilter.ts` ve `web/src/components/lessons/EndgameProgressStrip.tsx` ile 4 kategori ilerleme kartı, en az tamamlanan kategoriden akıllı **Önerilen sıradaki** seçici, **Rastgele kalan** düğmesi, `Hedef` (`Kazanç`/`Beraberlik`) ve `Taraf` (`Beyaz`/`Siyah`) filtreleri ile `H`/`Z`/`R` klavye kısayolları `EndgameTrainerView.tsx` içine eklendi.
- Doğrulama: `npm run lint` (**278** dosya), `npm run typecheck`, `npm test` (**133/133** birim + **13/13** Worker E2E), `npm run build:web` (`7,53 s`, `index-CwtmTQae.js` **243,49 kB** / **69,99 kB** gzip), `measure-move-notes.mjs` (**8.174/8.192**, `%99,8`, `authored: 86`), `verify-practical.mjs`, `check-navigation.py` (9/9), `check-maia.py` (`tr`/`en`) ve `check-responsive-offline.py` (6 ekran boyutu + çevrimdışı) geçti.




