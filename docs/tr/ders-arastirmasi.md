# CloudChess ders tasarımı ve araştırma notları

[Altı haftalık örnek plan](alti-hafta.md) · [Six-week practice guide](../en/six-weeks.md)

## Öğrenci neyi öğrenmiş olmalı?

Öğrenci bir varyantın adını hatırlamasa da rakibin son hamlesindeki tehdidi gösterebilmeli, iki aday hamleyi karşılaştırabilmeli ve tercihini tahtada sınayabilmeli. Başarı ölçütü, aynı karar konumuna başka bir gün döndüğünde ipucusuz doğru bir devam bulabilmesi.

## Kaynaklardan ürüne

| İncelenen kaynak | Gözlem | CloudChess kararı |
| --- | --- | --- |
| [Lotus Chess’in App Store açıklaması](https://apps.apple.com/us/app/lotus-chess-trainer/id6738741464) | Açılışları kendi maçlarına bağlama, kısa çalışma ve oyunsonu uygulaması bir arada sunuluyor. | Ders ve kendi maçındaki karar aynı oyuncuda açılır. Çalışma alanını öğrenci seçer. |
| [Chessable, Google Play](https://play.google.com/store/apps/details?id=com.chessable.chessable) | Ürün varyant önizlemesi ve aralıklı tekrar sunuyor. Görünen üç yorumda gecikme veya yanlış taş konumu bildiriliyor. | Varyant değiştirirken tahta, açıklama ve ok aynı hamle kaydından türetilir. Otomatik yanıtın zamanlayıcısı ders değişiminde iptal edilir. |
| [Lichess forumu](https://lichess.org/forum/general-chess-discussion/chessable#V6ThS8CK) ve [Chess Stack Exchange](https://chess.stackexchange.com/questions/41824/) | Bazı oyuncular yabancı bir konumda da gelişimi anlayabilmek ve kendi maçlarından çalışmak istiyor. | Rakibin en somut yanıtını ve varyantın sonunda değişen hedefi göster. Konuma dönerken baştan oynatmayı zorunlu tutma. |
| [Duolingo ders yaklaşımı](https://blog.duolingo.com/chess-course/) ve [maç incelemesi](https://blog.duolingo.com/chess-game-review/) | Kısa, etkileşimli egzersizler ve kaçırılmış fırsatları yeniden deneme. | İlk bakışta tek soru, tek hamle ve kısa gerekçe. Ayrıntılı dallar isteğe bağlı. Puan veya seri baskısı yok. |
| [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm) ve [Anki seçenekleri](https://docs.ankiweb.net/deck-options.html#fsrs) | Daha yüksek hedef hatırlama oranı daha sık çalışma gerektirir. | Mevcut 0,90 hedefini koru. Zorlanılan kararı ayrı kaydet. Erken doğru denemeyle aralığı şişirme. |

Mağaza açıklamaları ürün sahiplerinin beyanlarıdır. Tekil yorumlar kullanım sorunu bulmak için ipucu verir, yaygınlık veya öğrenme etkisi ölçmez. YouTube aramasına bu ortamdan erişilemedi. Metinler özgün olarak yazıldı.

## İçerik ve doğrulama planı

1. Açılışta önce başlangıç dizisi ve karar karesi seçilir. Öğrenci ana planı, rakibin farklı cevabını ve cazip bir yanlışın sonucunu karşılaştırır. [İki At Savunması](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...e5/2._Nf3/2...Nc6/3._Bc4/3...Nf6/4._Ng5) örneğinde 5...Na5 ve 5...Nxd5 aynı piyona iki ayrı yaklaşım sunar.
2. Oyun ortasında önce motif seçilebilir. Daha sonra karışık konumlarda açık ipucu olmadan aynı fikrin bulunması hedeflenir. Konumlar Lichess CC0 arşivinden alınır.
3. Oyunsonunda her yöntem için bir sınır durumu ara. Örneğin kare kuralında ilk çift sürüşü veya vezirle matta rakibin son kaçış karesini kontrol et.
4. Bir varyantta her yarım hamle yasal olmalı. Çözüm olarak işaretlenen devam ile yalnızca hatayı göstermek için verilen devam birbirine karıştırılmamalı. Ünlem ve soru işaretleri pedagojik değerlendirmedir. Motorun doğruladığı tek hamle anlamı yüklenmez.
5. Öğrenci ilk haftada tek bir dalı örneklerle öğrenebilir. Sonraki haftalarda önce zamanı gelen konumları, ardından yeni rakip cevaplarını çalışır. Son aşamada kendi maçındaki ilk sapmayla karşılaştırır. Beş dakika çalışma için bir hedeftir. Belirli sürede seviye artışı garanti edilmez.

## Kütüphane ve tekrar

Kitaplıkta 581 ders var. 291 temel derse 262 açılış, 18 oyunsonu ve 10 oyun ortası karşılaştırması eklendi. Bu 290 karşılaştırmalı derste 599 dalın 2.259 yarım hamlesi Türkçe ve İngilizce açıklandı. Tek hamle çalışması için 832 açılış, 71 oyunsonu ve 40 strateji konumu çıkarıldı. Bu 943 konum ders sayısına ikinci kez eklenmez.

1. **Konuyu seç.** [İspanyol](ispanyol-kaynaklar.md), [İtalyan, Viyana ve İskoç](acik-oyunlar.md), [Vezir Gambiti, Londra ve İngiliz–Katalan](kanat-dersleri.md), [Caro-Kann, Fransız ve Najdorf](siyah-savunmalari.md), [Slav ve Hint savunmaları](hint-slav.md) veya [oyunsonu teknikleri](oyunsonu-kaynaklar.md) ile başla. [Oyun ortası](oyun-ortasi-kaynaklar.md) tekniklerini bulmaca ekranında çalış.
2. **Konumu kur.** “Bu konuma nasıl geldik?” ile ilk hamleden itibaren taşların nereye yerleştiğini izle. Tahtaya dön ve rakibin son tehdidini kendine söyle.
3. **Karşılaştır.** Ana yolu ve rakibin başka bir cevap verdiği dalı oyna. “Varyant dene” ile iki tarafı da sen yönetebilirsin. Stockfish düğmesi ilk cevabı oynar. Devamı adım adım ilerlet veya geri dönüp kendi hamleni dene. Bu denemeler FSRS takvimini değiştirmez.
4. **Hatırla.** Bir açılış, strateji ya da oyunsonu konusu seçip “Tek hamle çalış” ile doğrudan karar konumuna gir. Cevap görünmeden hamleni oyna. “Tam dersi aç” ile bağlamı tekrar incele.
5. **Geri dön.** Beş dakikalık oturum aramaya ve seçilen konuya uyar. Süre dolduğunda açık ders kapanmaz. Karşılaştırmalı derslerde ilk kararda veya devamda hata yapılırsa ya da cevap açılırsa o konum ayrıca “Takıldığım hamleler” bölümüne girer. Tek hamlede ilk yanlışını o anda kaydediyoruz. Aynı denemede doğru hamleyi bulman ikinci bir kayıt oluşturmaz. İlerleme cihazda kalır. Taşımak için yerel yedeği kullan.

## Rakibin cevaplarına göre çalışmak

Bir konu seçip **Rakip yanıtları → Yanıtları karıştır** ile başla. Aynı tahta konumundan en az iki farklı rakip hamlesi bulunan 125 karar kartı var. Önce zamanı gelenler, sonra yeni kartlar, en son erken tekrarlar gelir. Her grup kendi içinde karıştırılır. **Yanıtı tekrar izle** yalnız son hamleyi gösterir. **Tam dersi aç** çalıştığın kararın hemen öncesini açar. Ders içindeki **Rakip yanıtlarını çalış** düğmesi sadece o dersteki yanıtları karıştırır.

Örneğin üçe üç piyon dersinde b6 sürdün. Siyah ...axb6 oynadıysa a hattı boşalır, ama b7 piyonu a6’yı korur. Önce c6 ile o savunucuyu çek. ...cxb6 geldiyse bir önceki çözümü otomatik oynama. Bu kez c hattı boşaldı. Önce a6 gerekir. İki kararın tekrar tarihleri birbirinden bağımsızdır.

## PGN ile çalışmak

`node scripts/export-study-pgn.mjs /tmp/cloudchess-pgn` komutu her dilde 14 açılış, bir strateji ve bir oyunsonu dosyası üretir. Her dal tek başına açılabilsin diye ayrı bir kayıt olarak yazılır. Aynı dersin yollarını Round alanında 1.1, 1.2 gibi numaralarla bulabilirsin. Variation alanı ana yol, diğer yol veya tuzak ayrımını gösterir. Tuzak dalında ilk hamle oynanabilir, hata daha sonra gelebilir. Hangi kararın sorun oluşturduğunu anlamak için ilgili hamle yorumuna bak.

Her kaydın başlangıcına dön. İlk soru göründüğünde ilerlemeyi durdur, bir aday hamle ve rakibin en kuvvetli cevabını not et. Ardından iki hamle ilerlet. Beklediğin cevap gelmediyse hangi taşı veya hangi boşalan kareyi gözden kaçırdığını söyle. Aynı kararın ikinci dalını açıp düşünceni tekrar sına.

Her dilde 16 dosyaya dağıtılmış 599 devam yolu var. Dosyalar çalışmak için hazırlanmış örnek dizilerdir. Gerçek maç kaydı olarak yorumlanmamalıdır. Dersin sona erdiği fakat oyunun sürdüğü konumlarda PGN sonuç işareti * kullanılır.

## Model maçta karar vermek

`node scripts/export-model-pgn.mjs /tmp/cloudchess-model` komutuyla Türkçe ve İngilizce birer `models.pgn` oluşturabilirsin. Her dosya 28 tam maçı içerir. Her maçın beş durak noktasında soruyu gördüğünde kaydı durdur. Tahminini yap, tek hamle ilerlet ve hamleyle ilgili notu oku. Yorumlarda geçen örnek alternatifler maç kaydına dahil değildir. Kaynak arşiv bağlantısı her kaydın Source alanındadır.
