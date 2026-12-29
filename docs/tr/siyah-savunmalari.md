# Siyahla karar çalışması

Caro-Kann, Fransız ve Najdorf kurslarına sekizer yeni karar eklendi. [Ders dosyası](../../web/src/data/blackLab.ts) 24 başlangıç konumu, 48 karşılaştırmalı dal ve 166 Türkçe ve İngilizce açıklamalı yarım hamle içeriyor. Her örnekte ilk seçim Siyahın.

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

## Kaynaklar ve kontrol sınırı

Açılış adlarını ve başlangıç dizilerini [Lichess B grubu](https://github.com/lichess-org/chess-openings/blob/master/b.tsv) ve [C grubu](https://github.com/lichess-org/chess-openings/blob/master/c.tsv) verilerinden oluşturulan [yerel arşiv](../../web/public/openings.json) ile karşılaştırdık. Lichess farklı hamle sıralarını aynı konuma bağlayabiliyor. Örneğin 6.Bc4 seçeneği arşivde Lipnitsky, 6...e6 7.Bb3 b5 devamı Sozin olarak geçiyor. Varyant adı tüm devamın kaynağı veya değerlendirmesi anlamına gelmiyor.

Derslerdeki anlatım özgün. Başlangıç dizilerini ve bütün dalları chess.js katı SAN denetimi ve python-chess ile oynattık. Stockfish 19 Lite tek iş parçacığı ve 12 derinlik ile karar konumlarını, ilk tercihleri ve örneklerin sonlarını karşılaştırdık. Kısa motor incelemesi özellikle zehirli piyon ve Göteborg gibi keskin varyantları kesin olarak çözmez. İşaretler dersin kritik kararını gösterir. Tahta üzerinde gösterilen savunmalar örnektir, her konumda tek doğru hamle iddiası taşımaz.
