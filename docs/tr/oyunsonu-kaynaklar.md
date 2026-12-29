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
