# Siyahla karar çalışması

Caro-Kann, Fransız ve Najdorf kurslarında ilk kararı Siyahın verdiği 54 karşılaştırmalı ders var. [Temel konumlar](../../web/src/data/openingCases.json), [ilk karşılaştırmalar](../../web/src/data/blackLab.ts) ve [devam dersleri](../../web/src/data/blackFinish.ts) aynı çalışma biçimini kullanıyor.

| Kurs | Karar | Dal | İki dilde açıklamalı yarım hamle |
| --- | ---: | ---: | ---: |
| Caro-Kann | 18 | 37 | 125 |
| Fransız | 18 | 37 | 133 |
| Najdorf ve erken sapmalar | 18 | 36 | 127 |

Bir tam ders seç, ana yolu izle ve karar konumuna dön. Şimdi ikinci dalın ilk hamlesini tahmin et. Yanlış dalın ilk hamlesi bazen doğru yolla aynıdır. Hatanın başladığı yeri bulmak için ilk farklı hamleyi ve rakibin en güçlü cevabını birlikte söyle.

## Beş dakikayı tek soruya ayır

Önce rakibin son hamlesinden önceki konumu zihninde canlandır. Rakip hangi kareyi artık korumuyor? Hangi hattı açtı? Aday hamleni seç, rakibin en zorlayıcı yanıtını söyle, ardından tahtada dene. Yan dalı incelerken iki konum arasındaki ilk farkı kendine anlat. Hatayı oynamaktan çekinme. Sonraki tekrarın amacı o farkı oklar olmadan görebilmek.

### Caro-Kann

- **Klasik ve Tal** örneklerinde Beyaz h4 sürdü. Filin g6'da mı f5'te mi olduğu, ...h6 ve ...h5 hamlelerinin anlamını değiştiriyor. İki tahtada da piyon sürmeden önce fil için bir kaçış karesi göster.
- **İki At ve Breyer** örneklerinde f3 atının arkasını kontrol et. ...Bg4 geldiğinde at veziri perdeliyor mu? e2'ye başka bir beyaz taş gelirse hesabın nasıl değişir?
- **İleri sürüş ve Panov** örneklerinde d4'ün komşu piyonlarına bak. Birinde d4 boşalarak e5'in desteğini kaldırıyor. Diğerinde d4 piyonu kalıyor ama iki komşusunu da kaybediyor.
- **Fantezi ve Tartakower** örneklerinde f piyonunu takip et. İlkinde f2 boşalınca ...Qh4+ mümkün. İkincisinde Siyahın f6'da hangi piyonla aldığı, bir kalenin kullanabileceği hattı belirliyor.

### Fransız Savunması

- **Milner–Barry** dersinde hemen ...Nxd4 Nxd4 Qxd4 oynarsan 9.Bb5+ şah çekerken d1 vezirinin önünü de açıyor. Şimdi 7...Bd7 ile başla ve aynı şahın neden artık gelmeyeceğini göster.
- **Chigorin ve McCutcheon** derslerinde iki farklı açmazı ayır. 1.e4 e6 2.Qe2 d5 3.exd5 sonrasında e6 piyonu şahını korumak zorunda. McCutcheon'da f6 atı oynayabilir ama vezirini bırakır.
- **Tarrasch ve Winawer'deki Alekhine gambiti** örneklerinde taşın başlangıç karesini de düşün. d2 atı c piyonunu serbest bırakıyor. e2 atı ise c3'te piyon yapısını bozmadan geri alabiliyor.
- **Burn, Alekhine–Chatard ve Winawer'de g7** örneklerini yan yana getir. Alışı kim başlatırsa hangi kalenin önü açılıyor? Şahını o hatta bırakmak ister misin?

### Najdorf ve erken sapmalar

- **Alapin** 2.c3 ile daha Najdorf'a ulaşmadan karşına çıkar. Beyaz d4'ü destekliyor ama b1 atının doğal gelişim karesini kapatıyor. Bu yüzden ...d5 sonrasında vezirle geri almak düşünülebilir.
- **İngiliz Saldırısı ve Adams** örneklerinde ...Ng4 fikrini karşılaştır. Birinde at e3 filine saldırıyor. Diğerinde e3 boş ve h3 piyonu atı alabiliyor.
- **Sozin ve Amsterdam** örneklerinde ...e5 sürmeden önce d4 atının nereye sıçrayacağını hesapla. c4 fili varsa f7'ye bakan çaprazı da hesaba kat.
- **Zehirli Piyon, Polugaevsky ve Göteborg** ileri hesap çalışmasıdır. İlkinde b1 kalesini kimin koruduğunu bul. İkincisinde ...Qe5+ hamlesinin g5 filini de hedeflediğini göster. Sonuncusunda 14.O-O+ öncesinde hangi hatların boşaldığını açıkla.

## Dalları birbirine bağlayan üç çalışma

**Caro-Kann’da fil nereye çıkacak?** Önce 1.e4 c6 2.d4 d5 3.e5 konumunda 3...Bf5’i incele. Sonra 3.exd5 cxd5 4.Bd3 konumuna geç ve otomatik olarak 4...Bf5?? oynarsan hangi taşın fili alacağını göster. Üçüncü örnekte 3.e5 Bf5 4.Bd3 ile rakip fil sen geliştikten sonra geliyor. Bu kez sıra sende. 4...Bxd3 ile 4...Bg6?! 5.e6! devamlarını karşılaştır. Alışı erteleyen taraf hangi kareye bir piyon sokabiliyor?

**Fransız’da d7 kimin karesi?** 1.e4 e6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 sonrasında bir kez 4...Nd7, bir kez 4...Bd7 oyna. Atı seçtiğinde 5.Nf3 Ngf6 6.Nxf6+ Nxf6 ile d7’yi yeniden boşalt. Fili seçtiğinde 5.Nf3 Bc6 ile e4 atına bak. Ardından Tarrasch dersinde aynı d7 karesinin bu kez e5 tarafından kovulan f6 atı için önemini göster.

**Sicilya’da rakip ana yola girmezse** önce 2.Nf3 d6 3.Bb5+ ile Moskova’yı, ardından 2.d4 cxd4 3.c3 ile Morra’yı aç. Morra’yı kabul ettiğinde Sibirya tuzağında 9.h3 Nd4! sonrası iki cevabı karşılaştır. 10.Nxd4?? Qh2# matla biter. 10.hxg4 Nxe2+ 11.Bxe2 oynandığında Siyah iki at karşılığında vezir kazanır. İkinci dalda matın neden kaybolduğunu g4 ve f3 karelerine bakarak anlat. Bu konumlar Najdorf’a ulaşmadan önce görülebilir. Klasik Najdorf’a dönmek için 5...a6 sonrasında 6.Be2, 6.Bd3 ve 6.Bg5 derslerini karşılaştır.

## Kaynaklar ve kontrol sınırı

Açılış adlarını ve başlangıç dizilerini [Lichess B grubu](https://github.com/lichess-org/chess-openings/blob/master/b.tsv) ve [C grubu](https://github.com/lichess-org/chess-openings/blob/master/c.tsv) verilerinden oluşturulan [yerel arşiv](../../web/public/openings.json) ile karşılaştırdık. Lichess farklı hamle sıralarını aynı konuma bağlayabiliyor. Örneğin 6.Bc4 seçeneği arşivde Lipnitsky, 6...e6 7.Bb3 b5 devamı Sozin olarak geçiyor. Varyant adı tüm devamın kaynağı veya değerlendirmesi anlamına gelmiyor.

Derslerdeki anlatım özgün. Başlangıç dizilerini ve bütün dalları chess.js katı SAN denetimi ve python-chess ile oynattık. Stockfish 19 Lite tek iş parçacığı ve 12 derinlik ile karar konumlarını, ilk tercihleri ve örneklerin sonlarını karşılaştırdık. Kısa motor incelemesi özellikle zehirli piyon ve Göteborg gibi keskin varyantları kesin olarak çözmez. İşaretler dersin kritik kararını gösterir. Tahta üzerinde gösterilen savunmalar örnektir, her konumda tek doğru hamle iddiası taşımaz.

[Devam derslerindeki](../../web/src/data/blackFinish.ts) 27 başlangıç konumunun 56 dalı 198 açıklamalı yarım hamle içerir. Bu dizi boyunca başlangıçlar ve devamlar chess.js ve python-chess ile ayrı ayrı oynatıldı. Matla biten hamle dışındaki konumlar Stockfish 19 Lite ile 12 derinlikte tarandı. Morra’da 9...Nd4! sonrasında rakibin yalnız mat olan devamını göstermek yerine vezir kaybedip oyunu sürdürebildiği ikinci dal da bu nedenle yer alıyor. Açılış arşivindeki isimler ve diziler başvuru noktasıdır. Dersler birebir kaydedilmiş maç veya motorun bütün hamlelerini izleyen analiz değildir.
