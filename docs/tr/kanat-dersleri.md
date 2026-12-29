# Vezir Gambiti, Londra ve İngiliz–Katalan dersleri

Her kurstaki sekiz ek kararı ikili gruplar hâlinde çalışabilirsin. İlk denemede oku izle. İkinci denemede o oku kaldırıp rakibin yanıtını sesli tahmin et. Son olarak tahtada değişen tek taşı veya piyonu göster.

## Vezir Gambiti

1. Kabul edilen gambitte önce atı geliştirmekle filin yolunu açmayı karşılaştır. Ardından Siyahın ...b5 ile piyonu tutmaya çalıştığı örneği aç. ...a6 ve ...c6 hangi farklı hatları açıyor?
2. Albin ve Lasker tuzağını arka arkaya oyna. İlkinde tehlikeyi önle. İkincisinde tehlike çoktan doğmuşken doğru savunmayı bul. Terfiyi vezir ve at olarak ayrı ayrı düşün.
3. Slav’da c6 piyonunun b5’e verdiği desteği, Değişim Varyantı’nda d5’in iki savunucusunun birden kaybolabildiği durumla karşılaştır.
4. Carlsbad’da iki ayrı plan için atı farklı karelere götür. Cambridge Springs’te vezirin yer değiştirmesiyle hangi atın serbest kaldığını bul.

## Londra

1. ...Bd6 ve ...Nh5’e karşı f4 filini aynı şekilde saklamak zorunda mısın? Her iki durumda değişimden sonra hangi taşların kalacağını hesapla.
2. ...Bf5 ile simetriye ve ...g6 ile fianşettoya karşı farklı kanat piyonları kullan. Önce açacağın kareyi seç.
3. Merkezde e5 yarışını çöz. Ardından Zehirli Piyon örneğinde b2’yi korumadan önce c7 çatalının koşullarını say.
4. ...c4 ile vezire saldırıdan sonra f5’teki filin alınmasını izle. Sonraki kararda b1’e vezir ve kalenin gelişini karşılaştır. ...Qxb1+ yalnızca örnek bir yanıttır. Siyah ...Qxc3 ile vezirleri tahtada tutabilir.

## İngiliz ve Katalan

1. Ters Sicilya ve Dört At’ta c3 atının değişimiyle açılan hatları ve d2 piyonunun görevini karşılaştır.
2. Botvinnik’te d5’i tutmanın d4’teki bedelini hesapla. Ardından ...Nd4 sonrası iki beyaz atın e2 karesini hangi sırayla kullanacağını bul.
3. Simetrik İngiliz’de kırışı destekleyen taşı belirle. Katalan’da ...Bb4+ sonrası d2’deki taşın yasal olarak nereye gidebildiğini kontrol et.
4. Erken ...dxc4 ile kapalı merkez arasında karar verirken önce siyah şahın yerini kontrol et. Şah e8’de olsa bile a4’ten yapılan şah çekişinin önünde engel olabilir.

## Kaynak ve doğrulama

Açılış adlarını ve başlangıç dizilerini [Lichess açık açılış arşivinden](https://github.com/lichess-org/chess-openings) üretilen yerel `web/public/openings.json` verisiyle karşılaştırdık. İlgili gruplar [A](https://github.com/lichess-org/chess-openings/blob/master/a.tsv) içinde İngiliz ve Hint dizilişli Londra, [D](https://github.com/lichess-org/chess-openings/blob/master/d.tsv) içinde Londra, Albin, Slav ve Vezir Gambiti, [E](https://github.com/lichess-org/chess-openings/blob/master/e.tsv) içinde Katalan.

[24 ek kararın](../../web/src/data/flankLab.ts) 49 dalındaki 203 yarım hamle chess.js ile katı SAN biçiminde oynatıldı. Aday diziler yerel Stockfish 19 Lite ile 12 derinlikte karşılaştırıldı. Eğitim için bazı dallar kısaltıldı veya rakibin yaygın bir yanılgısını gösterecek şekilde seçildi. Kısa motor kontrolü bir hamlenin tek çözüm olduğunu kanıtlamaz. Türkçe ve İngilizce açıklamalar bu konumlar için yazıldı.
