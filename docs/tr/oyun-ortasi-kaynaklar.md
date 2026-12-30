# Oyun ortası bulmacaları

**Bulmacalar → Taktik → Oyun ortası** altında tüm teknikleri karıştırabilir veya tek bir tekniğe odaklanabilirsin. İlk denemede rakibin son hamlesinin neyi değiştirdiğini söyle. Çözümden sonra hamle hamle geri dön ve her durakta önce rakibin en kuvvetli yanıtını tahmin et. Gerçek tahtadaki yasal yanıtları sayan açıklamalar, yalnız bir seçenek kaldığında hamlenin zorunlu olduğunu belirtir.

## Üç konumla ara hamle ve tempo çalışması

- [0MSMN · 1362](https://lichess.org/training/0MSMN) · Rakip c4'te aldı. Hemen geri almadan önce e8'de hangi değişimi yapabilirsin? `Rxe8 Rxe8 Nxc4` sırasını tahtada kur. Ara hamleden sonra c4'teki hedef hâlâ orada.
- [0cqCF · 1661](https://lichess.org/training/0cqCF) · `Bg2` şah çekmiyor. Filin çıktığı kareye ve g2'de onu alabilecek kaleye bak. `Rxg2 Qh1+ Kf2 Qxg2+` dizisinde vezirin h1'e nasıl ulaştığını ve kaleyi neden şah çekerek alabildiğini incele.
- [0fwC8 · 2254](https://lichess.org/training/0fwC8) · `Rxg2+` sonrası kaleyi alırsan ikinci şah nereden gelecek? `Kxg2 Qxe4+ Kh2` dizisinde önce son şah hamlesinin güvenliğini hesapla, sonra ilk kararı ver.

## Kaynak ve seçim

[Lichess açık bulmaca veritabanı](https://database.lichess.org/#puzzles) [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) kapsamında yayımlanıyor. [CSV arşivinden](https://database.lichess.org/lichess_db_puzzle.csv.zst) kimliği, bulmaca puanını, başlangıç FEN'ini, UCI hamlelerini, [tema kodlarını](https://lichess.org/training/themes) ve oynanma sayısını saklıyoruz. CSV'deki ilk hamle rakibin hazırlık hamlesi. Öğrencinin çözümü ikinci hamlede başlıyor. Puanlar arşivdeki bulmaca puanlarıdır. Güncel Lichess değerleri değişebilir.

Önceki 12.000 bulmacanın 5.529'u oyun ortasıydı. Her puan dilimine 1.000 yeni oyun ortası bulmacası eklendi. Yeni kayıtlarda `middlegame` zorunlu, `oneMove` hariç. En az 300 deneme, en az 85 popülerlik ve en fazla 100 puan sapması aranıyor. Seçici, seyrek teknikler de yer bulsun diye motifler arasında sırayla dolaşır. Her yeni kayıt hem kimliği hem rakibin ilk hamlesinden sonraki konumuyla tekil. Karşılaştırma taş dizilimini, hamle sırasını, rok haklarını ve geçerken alma karesini kapsar.

| Bulmaca puanı | Tüm bulmacalar | Oyun ortası |
| --- | ---: | ---: |
| 0–1049 | 3.000 | 1.826 |
| 1050–1349 | 3.000 | 1.868 |
| 1350–1649 | 3.000 | 1.936 |
| 1650–1949 | 3.000 | 2.003 |
| 1950–2249 | 3.000 | 1.981 |
| 2250–4000 | 3.000 | 1.915 |
| **Toplam** | **18.000** | **11.529** |

18.000 farklı kimlik, 17.999 farklı karar konumu var. Önceki pakette aynı konumu paylaşan [01Me6](https://lichess.org/training/01Me6) ve [05EX9](https://lichess.org/training/05EX9) yerel ilerleme kayıtlarını korumak için tutuldu.

| Oyun ortası tekniği | Bulmaca | Oyun ortası tekniği | Bulmaca |
| --- | ---: | --- | ---: |
| Çatal | 1.604 | Açmaz | 1.177 |
| Şiş | 380 | Açarak saldırı | 1.025 |
| Ara hamle | 417 | Feda | 1.832 |
| Saptırma | 721 | Cezbetme | 788 |
| Savunucuyu alma | 322 | Araya girme | 260 |
| Alan açma | 483 | Sessiz hamle | 408 |
| Savunma hamlesi | 588 | Şah kanadı hücumu | 1.849 |
| Sıkışmış taş | 368 | Çifte şah | 321 |

Bir bulmaca birden fazla teknik içerebilir. Her filtre sadece hem oyun ortası hem seçilen teknik etiketinin bulunduğu kayıtları gösterir. Uygulamanın servis çalışanı yedi JSON dosyasını ilk kurulumda önbelleğe alır.

## Yeniden üretim ve denetim

Depodaki paketi ağ bağlantısı olmadan denetlemek için kök dizinde `node scripts/check-middlegame.mjs` çalıştır. Betik bütün kayıtların hamlelerini chess.js ile oynatır, yeni kayıtlarda yinelenen konumları reddeder, tema sayılarını tekrar hesaplar ve 16 filtrenin normal ve uyarlanmış zorlukta iki dilde kullanılabildiğini sınar. Denetim hamlelerin yasallığını sınar. Çözüm seçiminde Lichess'in sağladığı hat kullanılır.

Ek paketi yeniden üretmek için mevcut dosyalardaki ilk 2.000 satırı koruyarak şu komutları çalıştırabilirsin.

```sh
zstd -dc lichess_db_puzzle.csv.zst | head -n 240000 > puzzles.csv
sha256sum puzzles.csv
node scripts/expand-middlegame.mjs puzzles.csv
node scripts/check-middlegame.mjs
```

Bu sürümün başlık dahil ilk 240.000 satırının SHA-256 değeri `634ac145a6fd245f384e07ed0835ba765a6022d76dbb38df61f1521ff34d70b2`. Lichess aynı bağlantıdaki veriyi yeniler. Yeni bir arşiv kullanıldığında örnekler ve sayılar yeniden kontrol edilmelidir. `scripts/build-puzzles.mjs --force` yalnızca temel paketi yeniden üretir.

## Bulmacayı tekrar çalışmak

Yanlış hamle, ipucu veya çözümü açma bulmacayı bu cihazdaki kişisel tekrar listene ekler. Aynı denemede birden fazla ipucu açsan bile tek kayıt oluşur. FSRS sonraki çalışmayı zamanlar. Doğru çözüm listeyi silmez. Zamanı gelmeden yeniden çözmek aralığı uzatmaz. **Listeyi gör** ile bekleyen bir konumu erken oynayabilir veya listeden kaldırabilirsin. Tekrarlar puansızdır.

Liste bu cihazda, oyuncu başına 500 bulmaca tutar. **Listeyi gör** düğmesiyle kayıtları tekrar tarihine göre sekizerli sayfalarda inceleyebilirsin. Bir tema, puan veya bulmaca kodu ara. Örneğin “çatal” yazıp **Birden fazla hata** seçeneğini açarsan en az iki kez takıldığın çatalları görürsün. **Zamanı gelenler** yalnızca şu anda tekrarlanacak konumları gösterir.

Liste dolduğunda yeni bir hata için önce öğrendiğin ve tekrar tarihi henüz gelmemiş bir bulmaca çıkarılır. Bu grupta daha az hata yaptıkların, eşitlikte tekrar tarihi daha uzakta olanlar önce çıkar. Öğrenilmiş, ileri tarihli bulmaca yoksa daha az hata yaptığın konumlar arasından son hatası en eski olan çıkar. Uygulama çıkarılan kodları gösterir. Sonraki liste değişikliğine kadar **Son liste değişikliğini geri al** ile önceki listeyi ve tarihlerini geri getirebilirsin. Bu işlem son eklenenleri de geri alır.

Tarihsiz eski kayıtlar hemen çalışılabilir. Tarihli kayıtlar yedeğe kendi FSRS takvimleriyle girer. Yedek birleştirirken cihazdaki kayıtlar korunur. Kalan yerlere öncelikle öğrenme aşamasındaki veya tekrarı gelmiş, daha çok hata yaptığın bulmacalar alınır.

## Bir usta maçında iki planı karşılaştır

[Strateji dersleri](../../web/src/data/strategyLab.ts) model maçlardaki 10 gerçek konumu kullanır. **Adım adım dersler → Strateji** bölümünde oyuncu adına göre arayabilir veya ilgili model maçın soru ekranında yanıtı gördükten sonra **Planları karşılaştır** düğmesini kullanabilirsin. İlk hamleler maçtan alınmıştır. İki devam, rakibin farklı yanıtlarını incelemek için hazırlanmıştır. Maçta oynanan hamlelerin tamamını model maç kaydında bulabilirsin.

Örneğin Fischer–Gligoric 1970 maçında 16.a4 sonrası ...c5 gelirse önce d4’e bak. 17.d5 ile merkez kapandıktan sonra kanada dönebilirsin. Siyah ...bxa4 oynasaydı 17.bxa4 ile geri alınca b hattı b6 atına kadar açılacaktı. a1 kalesinin b1’e geçmesi için c1 filinin de oynaması gerekir mi? Hayır. b1 zaten boş. İki kaleyi birleştirmek istiyorsan bu defa c1’deki filin ve d1’deki vezirin yerini düşün.

`strategy.pgn` içinde ayrıca izole piyon, açık hat için kale seçimi, atın yolunu açma, savunmada karşı tehdit, ikinci hedef, geçerken alma, merkezdeki şah ve vezirler yokken rok çalışmaları var. Bu 10 konumun her biri için başlangıç tahtası ve ilk karar model maç kaydına karşı sınanır.
