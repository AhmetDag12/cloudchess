# CloudChess 5.5.0 arayüz incelemesi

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

| Metin ve zemin | Açık | Koyu |
| --- | ---: | ---: |
| Yeşil vurgu / kart | 7,13:1 | 10,16:1 |
| Altın vurgu / kart | 6,45:1 | 9,67:1 |
| İkincil metin / ikincil yüzey | 5,09:1 | 6,62:1 |
| Ana düğme yazısı / ana düğme | 9,70:1 | 11,09:1 |
| Onay yazısı / kırmızı düğme | 5,09:1 | 5,19:1 |

## Kontrol kapsamı

Chromium ölçümleri 320 × 740, 360 × 720, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 720, 1366 × 880 ve 1440 × 900 görünüm alanlarını kapsar. Türkçe ve İngilizce olarak lobi, odalar, bot seçimi, Lichess, taktik, Fırtına, açılışlar, dersler, koordinatlar, analiz, içgörüler, turnuvalar, kulüpler, sıralama ve TV incelendi. Bu 240 görünümde belge genişliği ekranı aşmadı. Kısa telefon ekranlarında menü dikey kaydırılabilir. Masaüstünde normal misafir hesabı kullanıldı.

Yerel üretim derlemesini sunan sunucunun adresini `BASE` ortam değişkenine atayıp `python scripts/check-navigation.py` çalıştırın. Testler menünün klavye odağını, dokunma hedeflerini, bulmaca eylemlerini, bot maçı onayını, özel konumdan oda kurma seçeneğini, oda filtrelerini, kulüp aramasını ve temel gezinmeyi denetler. Örnek oda, kulüp, sıralama ve TV verileriyle yapılan arayüz kontrolleri canlı hizmetleri sınamaz.

Bu kontroller tüm WCAG ölçütlerini veya gerçek kullanıcıların görev performansını doğrulamaz. Sonraki kullanılabilirlik çalışmasında yeni ve deneyimli oyunculara süre seçme, açılış bulma, ipucu kullanma ve yanlışlıkla açılan terk penceresinden dönme görevleri verilebilir. Eski ve yeni sürümün gösterim sırasını dengeleyerek yardımsız tamamlama oranı, yanlış dokunma ve görev süresi karşılaştırılabilir.
