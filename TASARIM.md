# CloudChess arayüzü

## Toprak teması

Açık temada krem, koyu temada kahverengi zemin kullanılır. Zeytin rengi ana düğmeleri ve koyu tahta karelerini doldurur. Yazılarda `text-ana`, üzerine gelindiğinde ve seçili durumlarda da `--ink-green` kullanır. Yeni oyuncular Toprak tahtasıyla başlar. Tarayıcıda kayıtlı tahta seçimi korunur.

Sayfa ve bölüm başlıkları Baloo 2, alt başlıklar ve gövde Nunito, saatler Martian Mono kullanır. Her görünümün bir `h1` başlığı vardır. `PageHeader` sayfa başlığını, `SectionHeader` ikinci veya üçüncü düzey başlığı oluşturur. Dar ekranlarda uzun başlıklar için kısa çeviriler kullanılır. Menü grupları Oyna, Öğren, İncele ve Topluluk olarak sıralanır.

## Kullanıcı hangi işi tamamlamak istiyor?

| Görev | Gözlem | Tasarım kararı |
| --- | --- | --- |
| Maç başlatmak | Süre ve taş rengi seçimleri küçük ekranda birbirine benziyordu. | Ana eylemde seçilen süreyi göster. Tempo seçeneklerini simge ve yazıyla, taş rengini seçim durumu ve yazıyla belirt. |
| Bir bölüme dönmek | Masaüstü menüsünün son satırları ekranın altında kalıyordu. | Dört grupta aynı sıralamayı kullan. Masaüstünde satırları yüksekliğe uyarla. Mobilde seçili sayfaya çerçeve, alt çubuğa çizgi ekle. |
| Hamle yapmak | Sıranın kimde olduğunu anlamak ince bir renk farkına bağlıydı. | Sırası gelen oyuncunun satırına çizgi ve ok ekle. Saatsiz maçta oynayacak rengi yaz. Süreli maçta oku saatin yanında göster. |
| Bot maçını sürdürmek | Tek dokunuş maçı sonlandırabiliyordu. | Terk etme ve yeniden başlatma onayında odağı Vazgeç düğmesine taşı. Esc ile geri dön. |
| Bulmaca çözmek | Yardım düğmelerinden önce performans bilgileri geliyordu. | Tahta ve sonuçtan sonra eylemleri, ardından çalışma planını ve istatistikleri göster. |
| Konum incelemek | Dar ekranda bazı araçların yalnız simgesi görünüyordu. | Düzenle, Defter ve FEN / PGN işlemlerini adlandır. Çevirme ve ayarlar düğmelerini aynı sırada tut. |

## Kategori içindeki öncelikler

- **Oyna ve izle** bölümünde oda listesi bekleyen ve canlı maçları sayılarıyla ayırır. Özel konum veya süre handikabı seçimiyle oda kurulur. TV ekranında yayın başlayana kadar kanal seçimi ve bağlantı durumu görünür.
- **Çalışma** ekranlarında ders araması filtrelerin önüne, taktik ayarları istatistiklerin üstüne taşındı. Açılışlarda Maçlarım seçildiğinde repertuvar raporu doğrudan görünür. Grafikteki üç grubun adı ve karar sayısı metin olarak da yer alır.
- **Analiz ve İçgörüler** ekranlarında bir göreve ait kontroller aynı sekmede toplandı. PGN içe aktarma işlemi metin alanına odaklanır. İçgörülerde hata, açılış ve haftalık plan ayrı ayrı incelenebilir.
- **Topluluk** ekranlarında kulüp adı ve etiketiyle arama yapılabilir. Turnuvalar durumlarına göre süzülebilir. Sıralamada oyuncu araması tek işlemle temizlenebilir.

Taktik, açılış, ders, bot ve boş oda görselleri [StudyArt](web/src/components/StudyArt.tsx) içinde SVG olarak çizildi. Bu çizimler dekoratiftir. Ekran okuyucular bunları atlar. Tahtadaki taş seti ve konum bilgisi ayrı kalır.

## Dayanak ve ölçüm

- [Fitts'in hedef seçimi çalışması](https://doi.org/10.1037/h0055392) doğrultusunda sık kullanılan dokunma hedeflerini büyüttük. Açılır menüdeki bölüm düğmeleri için hedefimiz en az 44 × 44 CSS piksel. Bu değer [WCAG 2.2 gelişmiş hedef boyutuna](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) dayanır.
- [Renk kullanımı](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) ve [görünür odak](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) ilkeleri doğrultusunda seçili bölüm, hamle sırası ve klavye odağını birden fazla görsel ipucuyla belirttik.
- [WCAG kontrast hesabında](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) normal metin için AA eşiği 4,5:1. Aşağıdaki değerler opak renk çiftlerinin bağıl parlaklıklarından hesaplandı.

| Ön plan / arka plan | Eşik | Açık | Koyu |
| --- | ---: | ---: | ---: |
| `metin` / `zemin` | 4,5:1 | 13,48:1 | 15,38:1 |
| `metin` / `yuzey` | 4,5:1 | 15,17:1 | 14,08:1 |
| `metin-soluk` / `yuzey` | 4,5:1 | 7,54:1 | 9,24:1 |
| `metin-soluk` / `yuzey-2` | 4,5:1 | 6,12:1 | 8,11:1 |
| `ana-ustu` / `ana` | 4,5:1 | 5,24:1 | 7,24:1 |
| `ink-green` / `yuzey` | 4,5:1 | 6,98:1 | 9,78:1 |
| `ink-gold` / `yuzey` | 4,5:1 | 6,50:1 | 10,36:1 |
| `ink-red` / `yuzey` | 4,5:1 | 7,05:1 | 8,24:1 |
| `tehlike-ustu` / `tehlike` | 4,5:1 | 6,43:1 | 4,93:1 |
| `bilgi` / `yuzey` | 4,5:1 | 5,80:1 | 8,55:1 |
| `ink-gold` / `zemin` (odak çerçevesi) | 3,0:1 | 5,77:1 | 11,31:1 |

`npm run lint`, [kontrast denetimini](scripts/check-contrast.mjs) de çalıştırır. Bir renk eksikse veya herhangi bir oran eşik altına düşerse denetim başarısız olur. Tablo yalnızca belirtilen renk çiftlerini kapsar.

## Kontrol kapsamı

Toprak teması için Chromium’da Türkçe ve İngilizce lobi, analiz ve ders ekranları 390 × 844 ve 1440 × 900 görünüm alanlarında açık ve koyu temayla kontrol edilir. `scripts/check-responsive-offline.py` altı farklı görünüm alanında sayfa başlığını ve yatay taşmayı, kısa yatay ekranlarda da tahta yüksekliğini denetler.

Yerel üretim derlemesini sunan sunucunun adresini `BASE` ortam değişkenine atayıp `python scripts/check-navigation.py` çalıştırın. Testler menünün klavye odağını, dokunma hedeflerini, bulmaca eylemlerini, bot maçı onayını, özel konumdan oda kurma seçeneğini, oda filtrelerini, kulüp aramasını ve temel gezinmeyi denetler. Örnek oda, kulüp, sıralama ve TV verileriyle yapılan arayüz kontrolleri canlı hizmetleri sınamaz.

Bu kontroller tüm WCAG ölçütlerini veya gerçek kullanıcıların görev performansını doğrulamaz. Sonraki kullanılabilirlik çalışmasında yeni ve deneyimli oyunculara süre seçme, açılış bulma, ipucu kullanma ve yanlışlıkla açılan terk penceresinden dönme görevleri verilebilir. Eski ve yeni sürümün gösterim sırasını dengeleyerek yardımsız tamamlama oranı, yanlış dokunma ve görev süresi karşılaştırılabilir.

## 5.12.0 çalışma ekranları

- Stil önerilerinde oyun tarzı, konum, teori, seviye ve süre sırasıyla %30, %20, %20, %20 ve %10 ağırlık taşır. Bilinmeyen seviye hesaptan çıkarılır ve kalan ağırlıklar yeniden ölçeklenir.
- Sapma, tanınan bir kurs konumundaki kayıtlı devamların dışında kalan ilk hamledir. Motor değerlendirmesi değildir. Konum eşleştirmesi ilk dört FEN alanını kullanır.
- Sinema ve Atlas ipuçları tahta üzerinde oklarla gösterilir. Sonuç metni renkten bağımsızdır. Antrenmanlarda doğruluk ve ortalama süre cihazda kalır.
- Baskıda yalnızca kart görünür. A4 dikey sayfada 10 mm kenar boşluğu, açık zemin ve Merida taşları kullanılır. Ekran teması baskı renklerini değiştirmez.
