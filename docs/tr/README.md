# CloudChess

Cloudflare Workers, Durable Objects, React, Chessground, Stockfish WASM ve Maia-3 ONNX tabanlı modern, tam özellikli çevrimiçi ve çevrimdışı satranç platformu.

**Canlı Site:** https://cloudchess.online

## CloudChess 6.0

**Dersler → Oyun sonu atölyesi → Varyantları çalış** altında 29 karşılaştırmalı ders var. At terfisi dersinde önce vezir çık. **Hamleleri karşılaştır** ile rakibin matını tahtada oynat. Örnek sekmesinde atın çatalla veziri nasıl aldığını izle. Alıştırmaya dönüp aynı konumu tekrar dene.

592 dersin 301’inde aynı konumdan farklı devam yollarını inceleyebilirsin. Ders ve bulmacalarda Stockfish tahminleri senin açından gösterilir. Ders varyantları ayrıca işaretlenir. Karşılaştırma açmak ikinci bir tekrar kaydı oluşturmaz.

## Adım adım çalışma

**Dersler → Adım adım dersler ve FSRS tekrarı** altındaki 291 temel derste 118 oyunsonu, 32 taktik, 34 konumsal çalışma, 36 piyon görevi ve 71 açılış bölümü bulunur. Tek ders seçebilir veya beşli bir çalışma başlatabilirsin. Stockfish koçundaki **Bu kararları çalış** düğmesiyle maçının en kritik üç kararına kadar aynı akışta çalışabilirsin.

Önce oklarla örneği incele. Sonra **Kendim deneyeyim** ile hamleleri tahtada oyna. Tekrar zamanı geldiğinde oklar gizlenir. Yanlış hamle veya çözümü açmak daha erken tekrara yol açar. İpucu kullanımı ile yardımsız çözüm ayrı değerlendirilir. Erken yapılan başarılı tekrar bir sonraki tarihi ileri atmaz. Ders hafızası cihazda kalır ve yerel yedeğe girer. Maç konumları hata antrenörüyle aynı kayıtları kullanır.

Serbest oyunsonlarında ilk kararı pekiştirdikten sonra tam konumu bitirmek için oyunsonu tahtasına dön. Lucena ve Philidor örneklerinde kalenin nereye ve neden taşındığını her hamlede görebilirsin.

## 5.12.0

- Açılışlar → Kurslar altında beş soruyla iki renk için öneri al. Kursun sonunda iki usta maçını beşer kritik soruyla incele veya tek sayfalık repertuvarı yazdır.
- Analiz ve İçgörüler ilk kurs sapmasını tarafıyla gösterir. İlgili konumu açabilir, İçgörüler filtrelerine göre koç karneni PDF olarak yazdırabilirsin.
- Dersler → Piyon atlası bölümünde 12 yapı ve 36 uygulama var. Koordinatlar bölümünde kare rengi, en kısa at yolu ve 45 kör hesap çalışması bulunur.
- Yeni tercihler ve ilerleme cihazında tutulur ve yerel yedeğe eklenir. Maçların kaynakları oynatıcıda bağlantılıdır.

## 5.11.0

- **14 Açılış Ustalık Kursu (7B / 7S, 71 Derin Bölüm, 914 Hamle Açıklaması):** Kütüphaneye **Viyana Oyunu**, **İskoç Oyunu**, **Nimzo-Hint Savunması** (`8...cxd4?` tuzağıyla) ve **Grünfeld Savunması** (`5...e6?` tuzağıyla) eklendi. Tüm kurslara **zorluk rozetleri**, canlı TR/EN/ECO **kurs arama**, 2.8sn **Otomatik anlatım turu** ve bölümler arası **Karışık Kurs Sınavı** getirildi.
- **İçgörüler → Kurs Köprüsü & Oyunsonu Kural Kartları:** **İçgörüler** ekranında açılan her eşleşen açılış satırına tek tık **"Kursu çalış →"** düğmesi eklendi. 16 maddelik **Pratik Oyunsonu Cep Rehberi** aktif hatırlama **Kural Kartları (Flashcards)** moduyla genişletildi.
- **66 Küratörlü Ok Diyagramı & 560 Doğrulanmış Açılış Notu:** `openingArrows.ts` sıfır tekrarla **66 benzersiz diyagrama**, `openingNotes.ts` ise rakip tehditleri ve tuzak çürütmeleriyle **560 `chess.js` doğrulamalı nota** çıkarıldı.

## 5.10.0

- **10 İnteraktif Açılış Ustalık Kursu (51 Derin Bölüm, 670+ Hamle Açıklaması):** Açılışlar ekranına tembel yüklenen **Kurslar** sekmesi eklendi (5 Siyah: **Sicilya Najdorf** amiral gemisi 6 bölüm, **Caro-Kann**, **Fransız**, **Şah Hint**, **Slav & Yarı-Slav**; 5 Beyaz: **İtalyan**, **İspanyol / Ruy Lopez**, **Vezir Gambiti**, **Londra Sistemi**, **İngiliz & Katalan**). Her kursta *Neden Oynanır?*, piyon yapısı, ideal taş kareleri, 4 **Altın Kural**, her hamlede kısa TR/EN açıklama, renk kodlu oklar, tıklanabilir **"Rakip şimdi ne yapabilir?"** canlı tehdit önizlemeleri, **"Neden X değil?"** tuzak uyarıları, aktif hatırlama **Test** modu (`cloudchess_course_progress_v1`, yedekleme uyumlu), tek tık **FSRS Repertuara Ekle** ve tabiyadan **Bot’la Pratik Yap** desteği yer alır.
- **Kaşif’te Rakip Yanıt Okları & 421 Açılış Notu:** `openingArrows.ts` **56 benzersiz küratörlü açılış diyagramına** çıkarıldı ve Açılış Kaşifi’ne rakibin en keskin yanıtlarını kırmızı/sarı oklarla gösteren **"Rakip yanıtları"** düğmesi eklendi. `openingNotes.ts` **421 doğrulanmış hamle notuna** genişletildi.
- **Oyunsonu "Akılda Kalsın" Pratik Kuralları & 16 Altın Kural Cep Rehberi:** Tüm **110 oyunsonu dersine** (30 çekirdek ders + 10 teknik grubu) akılda kalıcı motto, pratik kural ve sık yapılan hata uyarısı eklendi (ders içi açılır kart + ders sonu otomatik özet kartı) ve doğrudan oynanabilir derslere bağlanan 16 maddelik **Pratik Oyunsonu Cep Rehberi** eklendi.

## 5.9.0

- **Açılış Ok Motoru, 16 Hazır Paket, 44 Tuzak & 202 Not:** Açılış Kaşifi, Rehberli Varyant Çalışması ve Tuzak Savunması için transpozisyon duyarlı **"Oklarla anlat"** motoru (`openingArrows.ts`), `[%cal]`/`[%csl]` oklarıyla zenginleştirilmiş **16 başlangıç repertuvar paketi** (8 Beyaz + 8 Siyah) ve tek tık **"Oklarla incele"** turu, **202 küratörlü açılış notu** ve **44 açılış tuzağı** eklendi.
- **30 İnteraktif Taktik & Mat Kalıbı Dersi + Ok Destekli Çalışmalar:** Dersler ekranına Lichess Practice tarzı **Taktik & Mat Kalıpları** sekmesi eklendi (12 Mat Kalıbı, 12 Taktik Motif, 6 Açılış İlkesi — görsel oklar, 3 aşamalı ipucu, klavye girişi, `yardımsız`/`yardımlı` ustalık ve yedekleme desteği). Tüm **30 çekirdek oyunsonu dersi** oklarla zenginleştirildi ve konumsal çalışmalar **32 ok destekli plana** çıkarıldı.
- **Daha Derin Analiz, Oyuncu Dosyası & Yerel Veritabanı:** Analiz Stüdyosu'na canlı **Kavram Okları** (`getConceptArrows`), Oyuncu Dosyasına **ilk hamle dağılımları** (`1. Beyaz`, `1.e4'e`, `1.d4'e`) ve Yerel Maç Veritabanına tek tık **Akıllı Filtre Şablonları** (`IQP`, `Carlsbad`, `Kale Sonu`, `Minyatür`, `Galibiyet`, `Mağlubiyet`) ile toplu skor & ortalama doğruluk şeridi eklendi.

## 5.8.0

- **Analiz Stüdyosu & ChessBase Masa Araçları:** 4 odaklı sekme (`Motor`, `Kaşif`, `Masa`, `Defter`), Buddy keskinlik/tek hamle rozeti, **Taktik Analiz** (Stockfish çürütme RAV varyantlarını ve NAG notlarını ağaca otomatik ekler), **Hamle Tahmini (Replay Training)**, **Konum Kavramları & Piyon Yapısı** (IQP, Carlsbad, Maróczy, ileri karakollar, geçer piyonlar) ve tek tık **Yenilik (Novelty)** kontrolü eklendi.
- **Açılış MoveTrainer, Hazır Repertuvarlar, Oyuncu Dosyası & Yerel Veritabanı:** 3 aşamalı ipuçlu MoveTrainer antrenmanı, 6 hazır başlangıç repertuvarı (İtalyan, Londra, Vezir Gambiti, Sicilya Najdorf, Caro-Kann, Şah Hint), Lichess/Chess.com/CloudChess taramalı **Oyuncu Dosyası (Player Dossier)** ve konum/piyon yapısı/oyunsonu/ELO filtreli **Yerel Maç Veritabanı Arama** eklendi.
- **İçgörüler, Birleşik Hata Antrenmanı, Bulmacalar & Dersler:** Arka planda iptal edilebilir toplu Stockfish derin analizi, 30 dakikalık oturum bazlı tilt hesabı, tıklanabilir örnek maç çekmeceleri, birleşik `<MistakeDrillCard />`, bulmaca çözüm sonrası taktik motif öğretimi + `"Neden X değil?"` Stockfish çürütme kontrolü, Fırtına kombo süre bonusları (`+3sn`/`+5sn`/`+7sn`) + kaçırılan bulmaca tekrarı, ok açıklamalı + Syzygy DTZ/DTM + `temiz`/`yardımlı` ustalık seviyeli dersler ve 8×8 koordinat zayıflık ısı haritası eklendi.
- **Canlı Oyun, Profil & Topluluk:** Renkli maç sonu kartı ve tıklanabilir oyuncu çubukları, izleyici canlı Eval aç/kapat, `Sadece puanlı` açık oda filtresi, profilde tempo/renk seçicili davet + Kafa Kafaya skor + tıklanabilir reyting grafiği + gömülü Oyuncu Dosyası, İsviçre **Çapraz Tablo** & Performans ELO, izleyici simultane saatleri, **Kulüp Duvarı** ve Lider Tablosu reyting dağılımı eklendi.

## 5.7.0

- **Analiz Stüdyosu & Etkileşimli Çalışma Defteri:** Tahtaya çizilen ok ve kare vurguları düğüm bazında saklanır ve standart `[%cal]`/`[%csl]` PGN olarak dışa aktarılır. Canlı MultiPV (`1`/`3`/`5`), motor duraklatma ve `+4D` derinleştirme, rakip tehdit önizlemesi, sürüklenebilir değerlendirme grafiği, Masters örnek maç yükleme, tam Syzygy DTZ/DTM tablosu, Rehberli İnceleme çubuğu ve **Etkileşimli Ders** modu eklendi.
- **İçgörüler & Birleşik FSRS Hata Koçu:** Lichess maçları sunucu değerlendirmeleriyle (`&evals=true`) içe aktarılır. 6 beceri sütunu (Açılış, Taktik, Oyunsonu, Doğruluk, Zaman, Dayanıklılık), sıralanabilir açılış detayları, karma çalışma sırası ve 3 hamlelik devam + 50cp alternatif toleranslı birleşik **FSRS Hata Koçu (`mistake_cards`)** eklendi.
- **Görsel Repertuvar Ağacı & Maia Koç Modu:** Açılır-kapanır görsel repertuvar ağacı, transpozisyon rozeti, Dal & Sıkı Çalışma (Cram) modları, DAG boşluk olasılığı toplama ve çok hamleli Açılış Tuzakları eklendi. Bot arenasına **Koç Modu** (2 aşamalı ipucu, canlı EvalBar, ≥150cp büyük hata tekrarı, istenen hamleden devam), gerçekçi insan temposu, repertuvar rehberli sparring, özel Maia Elo (`600–2600`), Stockfish Sv.`1–8` ve 5 seçenekli Başlangıç Konumu Seçicisi eklendi.
- **Canlı Oyun İyileştirmeleri:** Puanlı/Puansız oda seçimi, Klasik tempolar (`30+0`, `30+20`), maç sırasında sunucu taraflı izleyici sohbeti izolasyonu, puanlı maçlarda geri alma engeli, Hamle Onayı (`Kapalı`/`Yazışmalı`/`Her zaman`), Her Zaman Otomatik Vezir, Ön Hamle aç/kapat, Zen modunda rakip bilgisi gizleme, hamle listesinde `[%clk]` saat damgaları ve maç sonu **Yeni Rakip** eşleştirmesi eklendi.

## 5.6.0

- **Birleşik Analiz Önbelleği & Akıllı Açıklamalar:** Maç analizi tek IndexedDB önbelleğinde saklanır; kritik anlardan doğrudan Hata Koçu’na ve Konumdan Oyna akışına geçilir.
- **Repertuvar & Eğitim Derinliği:** 34 açılış tuzağı, 154 açılış notu, RAV varyantlı PGN dışa aktarımı, FSRS aralık özelleştirme ve 26 konumsal ders eklendi.
- **Canlı Oyun, Topluluk & Erişilebilirlik:** Bot saatleri ve FEN desteği, ortak `ModalShell` odak yönetimi ve klavye erişilebilirliği güçlendirildi.

## 5.5.0

- Düşük donanım veya veri tasarrufu modunda sistem yazı tipleri kullanılır. Stockfish önbelleği cihaz kapasitesine göre 8, 16 veya 32 MB olur.
- Maçlarım ekranı açılış hamlelerini arka planda hazırlar. Koordinat sayacı tahtadan bağımsız çalışır. Fırtına süresi, geciken ekran güncellemelerinde de geçen süreye göre hesaplanır.

- [Arayüz ve erişilebilirlik](../../TASARIM.md) güncellemesiyle ana menü, hızlı maç ayarları ve maç kontrolleri yenilendi. Bot maçında yeniden başlatma ve terk etme için onay istenir.
- Taktik bulmacalarında ipucu, çözüm, sıfırlama ve analiz düğmeleri istatistiklerden önce gelir. Analiz araçlarına mobilde metin etiketleri eklendi.
- Odalarda rakip bekleyen ve canlı maçları ayrı görebilir, kulüpleri ad veya etiketle arayabilirsiniz. Analiz ve İçgörüler ekranlarında ilgili araçlar sekmelere ayrıldı.
- Maçlarım grafiğinde repertuvarla eşleşen, farklı oynanan ve kayıtlı yanıtı olmayan kararların sayılarını karşılaştırabilirsiniz.
- **Açılışlar → Maçlarım → Repertuvar kapsamı** bölümünde, kendi açılış kararlarınızın yüzde kaçında en az bir kayıtlı hamleniz olduğunu görebilirsiniz.
- Kayıtlı yanıtı olmayan konumlar ile kayıtlı seçeneklerden farklı oynadığınız konumlar ayrı listelenir. En sık karşılaştığınız konumları kendi renginizden açıp hamleleri karşılaştırabilirsiniz.
- **Oynadığım hamleyi ekle** ile geçmiş maçlarınızdan bir yanıt seçip kaydedebilirsiniz. Kapsam oranı kayıttan sonra güncellenir.
- **Farklı oynadım** bölümünden tek konumu veya en sık karşılaştığınız en fazla 10 konumu çalışabilirsiniz. Kayıtlı alternatiflerin tümü kabul edilir. Verdiğiniz yanıtlar tekrar takviminizi günceller.
- Rapor son 200 kayıttaki tamamlanmış, standart başlangıçlı ve oyuncu rengi bilinen maçların ilk 12 hamlesini inceler. Aynı konum bir maçta bir kez sayılır.

## 5.4.0

- Taktik antrenmanında **Tema & Zorluk → Otomatik** seçeneği, her temada son sekiz farklı bulmacanın ilk denemesine bakar. İlk dört sonuçtan sonra ipucusuz başarı oranı %75 ve üzerindeyse hedef puanınıza 125 ekler, %37,5 ve altındaysa 125 çıkarır. Diğer durumlarda mevcut puanınızı hedefler. Hedef 700–2600 aralığında kalır.
- Otomatik seçim daha önce görmediğiniz bulmacalara öncelik verir. Günlük bulmacalar, manuel zorluklar ve puansız tekrarlar otomatik modun başarı hesabına girmez.

- Günlük bulmacalarda ve taktik antrenmanında yanlış hamle yaptığınız, ipucu aldığınız veya çözümünü açtığınız son 50 farklı bulmaca kişisel tekrar listenize eklenir.
- **Tekrara başla** ile sıradaki bulmacayı puansız oynayın. İlk denemede yardım almadan çözdükleriniz listeden çıkar. Zorlandıklarınız sona taşınır. Tekrarlar puanı, seriyi ve haftalık planı değiştirmez.
- Liste tarayıcıda saklanır ve yerel yedekle taşınabilir. Bulmaca Fırtınası bu listeyi kullanmaz.

## 5.3.0

- Koç, rengi belirlenmiş son 10 analizde en az iki farklı maçta tekrarlanan hataya göre çalışma önerir. 20 analiz varsa önceki 10 maçla karşılaştırır. Eşit sıklıkta önce en fazla artan hatayı, ardından maç başına en ağır örneklerin toplam kaybını dikkate alır. Öneriden kendi maçlarınızdaki ilgili konumlara geçebilirsiniz.
- Hata antrenmanında serbest çalışmaya ek olarak zamanı gelen konumlar en uzun süredir bekleyenden başlayarak 12’şer konumluk gruplarla çalışılabilir. Sonuç, sonraki konuma geçerken kaydedilir.
- 20 konumsal derste iki plandan birini seçip rakibin yanıtlarına karşı üç hamle oynayın. Devam hamlelerinde ilk ipucu taşı, ikincisi hamleyi gösterir. Farklı bir devamı oynadığınız konumdan analiz edebilirsiniz. Planları karşılaştırmak dersi tamamlamaz. Önceden tamamlanan dersler korunur.

## 5.2.0

- Çalışma defterleri cihazdaki IndexedDB veritabanına taşınır. Açılan veya kaydedilen bölümün düzenlemeleri otomatik kaydedilir. Defter açıkken son silme işlemi geri alınabilir.
- Maç geçmişinde tüm arşiv aranabilir. Yerel tarihe göre süzülmüş sonuçlar 25 maçlık sayfalarda gösterilir. PGN indirme bütün eşleşmeleri içerir.
- Yerel yedekler tüm maçları, defterleri, açılış favorilerini ve skorlarını, çalışılan tuzakları, yarım kalan dersi ve etkin kullanıcının hata tekrarlarını içerir.
- Haftalık plandan başlatılan çalışmalarda ipucusuz çözümler seçilen güne yazılır.
- Simultane ev sahibi, sırası gelen masaları ve kalan süreleri görebilir. Sonraki masa düğmesi önce ev sahibinin hamlesini bekleyen en az süreli masayı seçer.

## Öne Çıkan Özellikler

- **Açık ve koyu temalar + TR/EN dil desteği:** `web/src/storage/tema.ts` ile Açık, Koyu ve Sistem görünümleri; **9 tahta teması**, **9 SVG taş seti** ve tam Türkçe / İngilizce arayüz (`web/src/i18n/index.tsx`).
- **Gelişmiş Tipografi, Hissiyat ve Erişilebilirlik:** Yerel paketlenen `@fontsource-variable/montserrat`, `@fontsource-variable/figtree` ve `@fontsource/martian-mono` yazı tipleri (`OFL-1.1`), dokunsal titreşim, `<10s` sakin saat nabzı, `prefers-reduced-motion` desteği, **`K` kısayoluyla SAN/UCI klavye hamle girişi** (`KeyboardMoveInput.tsx`) ve `aria-live` anonsları.
- **Oyun Modları, Turnuvalar & Topluluk:** Canlı eşleştirme (Glicko-2), **Puanlı / Puansız odalar**, **Klasik tempolar (30+0, 30+20)**, **Özel Saat Handikapı**, **Yazışmalı satranç** (1–3 gün/hamle + DO alarmları), **Chess960** (`shared/chess960.ts`), **Arena (Berserk) & İsviçre (Swiss / Buchholz) & Kulüp Takım Savaşları (`team_battle`)** turnuvaları, **Simultane Gösteriler (`SimulPanel.tsx`)**, **Kulüpler & Takımlar** (`ClubsView.tsx`), arkadaşlık/sohbet, izleyici sohbet izolasyonu ve pasif yönetici **Fair Play** inceleme sırası.
- **Güvenlik, Dayanıklılık ve Cloudflare Altyapısı:** `ErrorBoundary` (`vite:preloadError`), **Yerel Veri Yedekleme & Geri Yükleme** (gizli anahtarları dışlayan JSON dışa/içe aktarım), opsiyonel **Cloudflare Turnstile**, **Web Push (VAPID + RFC 8291)**, günlük Cron bakımı (`0 3 * * *`), çerezsiz Web Analytics, ilk-mesaj WS kimlik doğrulaması, 32 parçalı kalıcı hız sınırı, sunucu saat otoritesi, `ADMIN_ACCOUNT_CODES` Worker Secret ve sıkı CSP başlıkları.
- **Botlar, Analiz ve Antrenman:** **Maia-3** bot kişilikleri, özel Elo (`600–2600`), **Stockfish 1–8** ve **Koç Modu**, **Stockfish WASM MultiPV** analizi, **Görsel Tahta Düzenleyici** (`BoardEditorModal.tsx`), **Dallanan Varyant Ağacı (RAV/NAG/yorum/`[%cal]`/`[%csl]`) & Etkileşimli Çalışma Defteri** (`StudyNotebookDrawer.tsx`), **Görsel Repertuvar Ağacı (FSRS)**, **6 Sütunlu İçgörüler & Birleşik FSRS Hata Koçu**, Lichess bulmacaları, Koordinat Hızı ve Canlı TV.
- **PWA & Tek Tıkla Davet:** `vite-plugin-pwa` + `push-sw.js`, WebP hero önbellekleme, çevrimdışı bot/analiz ve tek tıkla kopyalanabilir veya WhatsApp üzerinden paylaşılabilir davet bağlantıları.

## Proje Yapısı

- `web/` — React 18, TypeScript, Tailwind CSS v4, Chessground ve PWA ön yüzü (`web/public/_headers` CSP ve önbellek kuralları dahil).
- `worker/` — Cloudflare Workers API, Web Push, SVG kart, Swiss/Arena/Team Battle/Simul/Fair Play modülleri ve Durable Objects (`LobbyHub`, `ChessRoom`).
- `shared/` — İstemci ve sunucu arasında paylaşılan protokol (`protocol.ts`) ve Chess960 (`chess960.ts`).
- `scripts/` — Taş seti (`setup-pieces.mjs`), bulmaca veri hazırlama (`build-puzzles.mjs`), asset doğrulama (`ensure-web-assets.mjs`), Maia-3 ONNX doğrulama (`verify-maia-onnx.mjs`), pratik kitap (`practical-book.py --summary`) ve güvenlik/CSP lint (`lint.mjs`).
- `tests/` — Birim testleri (`unit.test.mjs`, **180/180**) ve Worker uçtan uca güvenlik testleri (`worker-security.test.mjs`, **23/23**).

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
