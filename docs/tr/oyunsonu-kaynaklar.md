# Oyun sonu derslerinin dayanakları

[Çalışma kartlarında](../../web/src/data/endingLab.ts) her soru bir konumla başlıyor. Öğrenci önce aday hamleyi buluyor, ardından rakibin cevabıyla kendi fikrini sınayabiliyor. Açıklamalar Türkçe ve İngilizce olarak bu dersler için yazıldı.

## Kaynaklar ve ders kararları

- [Lichess Practice](https://lichess.org/practice) dizininde temel matlar, anahtar kareler, opozisyon ve farklı terfiler ayrı alıştırmalar. Burada vezirle alan daraltmayı ve matı bitirmeyi iki konuma ayırdık. İlkinde rakip şahın son kaçışını saymak patı önlüyor.
- [Şah ve piyona karşı şah](https://en.wikipedia.org/wiki/King_and_pawn_versus_king_endgame) bölümündeki kare kuralını iki taraftan deniyoruz. İlk hamlesinde iki kare ilerleyebilen piyon için süreyi üçüncü yataydan ölçüyoruz. Savunma örneğinde terfiden sonra şahın veziri alabileceği son hamleye kadar sayıyoruz.
- [Réti etüdünde](https://en.wikipedia.org/wiki/R%C3%A9ti_endgame_study) (1921) ilk diyagramı kullandık. Beyaz şah c6 piyonuna yaklaşırken h piyonunu da kovalıyor. Siyahın üçüncü hamlede piyonu almasıyla kendi piyonunu sürmesi arasındaki farkı iki ayrı yol gösteriyor.
- [Üçgen çizme](https://en.wikipedia.org/wiki/Triangulation_(chess)) yazısının ilk diyagramında şah turunun sonunda taşların dizilişini ve hamle sırasını karşılaştırıyoruz. Piyonun erken ilerlemesi bu fırsatı kaçırıyor.
- [Köşede kale kurma](https://en.wikipedia.org/wiki/Fortress_(chess)) fikrinden hareketle filin terfi karesinin rengini tutamadığı bir kenar piyonu örneği kurduk. Savunmacı köşeyi terk etmenin bedelini görebiliyor.
- [Vezire karşı yedinci yatayda piyon](https://en.wikipedia.org/wiki/Queen_versus_pawn_endgame) örnekleri iki dersi birbirine bağlıyor. Merkez piyonunun önüne rakip şahı çekmek bir tempo kazandırıyor. Kenar piyonunda aynı yöntem pat verebiliyor.

Üçe üç piyon yarışı iki farklı hamle sırasıyla kuruldu. Birinde merkezden yarma yapılıyor, diğerinde savunmacı bu fikri önlüyor. Kale terfisi örneği klasik Saavedra etüdünün (1895) son kısmından alındı.

## Doğrulama sınırı

13 başlangıç konumu ve 31 dalda 158 yarım hamle için python-chess ve chess.js ile hamle yasallığı ve SAN yazımı kontrol edildi. Mat ve pat sonuçları python-chess ile sınandı. Seçili karar noktalarında Stockfish 19 Lite ile karşılaştırma yapıldı. Bu kontroller bütün olası devam yollarını kapsayan bir oyun sonu veritabanı kanıtı sağlamaz.

## Beş ek karar

[İkinci bölümde](../../web/src/data/endingFinish.json) 10 dal ve 40 açıklamalı yarım hamle bulunur. Böylece oyunsonu bölümü 18 karşılaştırmalı derse ulaşır.

1. [Lucena ve Philidor yürüyüşlerindeki](../../web/src/data/endgameWalkthroughs.ts) iki ara konumu yeniden kur. Lucena’da e4’e koyduğun kaleyi şahın koruyor mu? Philidor’da piyon e6’ya geldikten sonra kaleyi hangi yataya indirmen gerekir?
2. “Sıra Beyazda” ve “Sıra değişince” derslerini birlikte çöz. İlkinde iki şah e hattında başlıyor. İkincisinde Siyah e8’den d8’e çekilmiş durumda. İlkinde Kd6 Kd8, ikincisinde yalnız Kd6 oyna. Aynı konumda ilkinde sıra Beyazda, ikincisinde Siyahta. e7+ ile e7 arasındaki farkı göster. [Şah ve piyon oyunsonu](https://en.wikipedia.org/wiki/King_and_pawn_versus_king_endgame) örneklerindeki karşı karşıya gelme kuralıyla karşılaştır.
3. h6 piyonunu h7’ye ilerletmeden önce h8 şahının g8, g7 ve h7 çıkışlarını say. h7 bir şah çekişi olmadığı için rakibin hiç yasal hamlesi kalmazsa oyun pat olur.

## 6.0 atölyesi

[Vančura savunması ve kale şişi](https://en.wikipedia.org/wiki/Rook_and_pawn_versus_rook_endgame#Vančura_position) örneklerini [taş finallerinde](../../web/src/data/pieceEndgames.ts) yan yana çalış. Savunan şah g7’den uzaklaşınca beyaz kalenin tempoyla çıkabileceği kareyi ara.

[Terfi ve tempo derslerinde](../../web/src/data/endgameAcademy.ts) önce rakibin sıradaki şah çekişini bul. At terfisinin çatal kurduğu örneği şah çekerek vezir çıkmanın kazandığı piyon yarışıyla karşılaştır. İki ders aynı soruya farklı yanıtlar veriyor.

Hamleler ve bitiş konumları chess.js ve python-chess ile kontrol edildi. Stockfish değerlendirmeleri sınırlı derinlikte tahmindir. Ders varyantları tüm yasal savunmaları kapsamaz.
