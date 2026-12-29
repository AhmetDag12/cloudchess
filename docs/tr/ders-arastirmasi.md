# CloudChess ders tasarımı ve araştırma notları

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

[İspanyol](ispanyol-kaynaklar.md), [diğer açılışlar](../../web/src/data/openingCases.json), [oyun ortası](oyun-ortasi-kaynaklar.md) ve [oyunsonu](oyunsonu-kaynaklar.md) birlikte çalışılabilir. 291 temel derse 32 açılış ve 13 oyunsonu dersi eklendi. En geniş yeni bölüm İspanyol. Diğer 13 kursta birer, İtalyan’da toplam iki yeni karar var.

Beş dakikalık oturum arama ve konu seçimine uyar. Süre dolduğunda açık ders kapanmaz. Tamamlanan dersin ilk kararı dahil performansı yerel FSRS kaydına işlenir. Yeni derslerde, açılış bölümlerinde, taktik derslerinde ve örneklerde sonraki bir kararda hata yapılırsa veya cevap açılırsa ilgili konum ayrıca “Takıldığım hamleler” listesine girer. Bu kartın amacı yalnızca o hamleyi hatırlamaktır. Yeni bir cihazda eski ilerlemeyi kullanmak için yerel yedeği taşı.
