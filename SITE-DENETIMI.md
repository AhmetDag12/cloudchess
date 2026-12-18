# CloudChess site denetimi

Misafir olarak site haritasındaki 16 adresi Chromium ile taradım. İlk turda 320 × 740 pikselde İngilizce, 1366 × 900 pikselde Türkçe kullandım. Sayfaların açılışını, yatay taşmaları, görselleri ve tarayıcı hatalarını kontrol ettim. Aşağıdaki tabloda her bulgu için yapılan değişiklik ve kontrol yöntemi yer alıyor.

## Öncelik sırasına göre bulgular

| Öncelik | Bölüm | Sorun ve yapılan değişiklik | Kontrol |
| --- | --- | --- | --- |
| Yüksek | Bulmacalar | Mod değişince adres eski modda kalıyordu. Günlük, Taktik ve Fırtına kendi adreslerini kullanıyor. Adres sonundaki eğik çizgi geçmişe ikinci kayıt eklemiyor. | Mod değiştir, yenile, geri git ve seçili düğmeyi doğrula. |
| Yüksek | Kulüpler ve turnuvalar | Bağlantı hatası boş liste gibi görünebiliyordu. Yükleme, hata, yeniden deneme ve boş liste durumları ayrıldı. Geç gelen yanıtların yeni verileri ezmesine karşı kontrol eklendi. | İki listeye tarayıcıda 503 yanıtı ver, yeniden denemede boş liste döndür ve görünümü kontrol et. |
| Yüksek | Liderlik tablosu | Dar ekranda oyuncu adları okunamıyordu. Sonuç sayıları adın altına taşındı. Sıra ve puan ayrı sütunlarda kaldı. | 320 pikselde uzun örnek adla satır genişliğini ölç. |
| Orta | Mobil menü | Mobil ve masaüstü seçenekleri farklıydı. İki menü de Oyna, Gelişim, Maç inceleme ve Topluluk gruplarını kullanıyor. Menü açıkken arka sayfa kaymıyor. | Dört grubu say, Escape ile kapat, odağı ve derslere geçişi kontrol et. |
| Orta | Koordinat antrenmanı | Egzersiz öncesinde doğruluk yüzde yüz görünüyordu. Artık ilk denemeye kadar boş. 64 kare ve yardımcı koordinat düğmesi etiketlendi. Süre bitiminden sonraki tıklamalar puan getirmiyor. | Egzersiz öncesinde karelerin devre dışı olduğunu doğrula, başlat ve hedef kareye tıkla. |
| Orta | Analiz ve canlı TV | Dar ekranda değerlendirme puanı, önerilen hamleler ve uzun oyuncu adları kesiliyordu. Puanın yerleşimi değişti, uzun hamleler ve konum araçları alt satıra geçebiliyor. Açılış kaşifindeki tahta çevirme düğmesi mobilde kısaltıldı. | Analiz tahtasını ve canlı yayın başlığını dar ekranda incele. |
| Orta | Performans | Turnuva sayacı ve ayrıntı sorguları gereksiz çalışabiliyordu. Görünmeyen sekmede yenileme sınırlandı. Koordinat sayacı saniyede 20 yerine 10 kez güncelleniyor. | Zamanlayıcıların koşullarını ve bileşen kapanınca temizlenmesini incele. |
| Orta | Yayın kontrolü | Google düğmesini arayan test eski giriş metnini kullanıyordu. Türkçe ve İngilizce erişilebilir düğme adlarıyla güncellendi. | İki alan adında Google giriş bileşeninin yüklendiğini denetle. |
| Düşük | Ana sayfa ve görseller | Açılışlar ve oyun sonu dersleri ayrı kartlara taşındı. Bu kartlar ile kulüp, turnuva ve istatistik ekranları için beş SVG kodla üretildi. | Görsel boyutlarını, dosya içeriklerini ve boş liste görünümlerini kontrol et. |
| Düşük | Sayfa bilgileri | Ders başlığında 16 yazıyordu. İki dilde 22 olarak düzeltildi. Bulmaca açıklamasında güncel özellikler yer alıyor. | Sayfa başlığını ders sayısıyla karşılaştır. |

## Tekrarlanabilir kontroller

- `npm test`, `npm run lint`, `npm run typecheck` ve `npm run build:web` uygulama kontrollerini çalıştırır.
- `python scripts/check-navigation.py` Playwright ile menüyü, Lucena dersinden analize aktarılan beş taşlı konumu, açılış kaşifinde e4 ve geri alma işlemini, bulmaca geçmişini, koordinat alıştırmasını, listeleri ve sıralamayı kontrol eder. Kulüp ve turnuva hataları ile örnek oyuncu yalnızca test tarayıcısında üretilir. Yerel derleme için `BASE` ortam değişkeni kullanılabilir.
- `node scripts/check-production.mjs` iki alan adında sayfaları, görsel dosyalarını, servis yanıtlarını ve servis çalışanını denetler.
- `python scripts/check-google-button.py` Chrome üzerinden giriş panelini açar. Hesaba giriş yapmaz.

## Kapsam sınırları

Bu turda gerçek hesap oluşturmadım. E-posta teslimi, parola sıfırlama bağlantısı, Google ve Lichess yetkilendirmesinin tamamlanması, iki hesapla canlı maç ve turnuva oluşturma ayrıca denenmeli. Ekran ölçüleri tarayıcıda taklit edildi. Fiziksel eski Android cihazlarda hız ve pil tüketimi ölçülmedi.
