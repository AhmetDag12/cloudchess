# Açık oyunlarda karar verme

[İtalyan, Viyana ve İskoç kararları](../../web/src/data/kingLab.ts) her açılışta sekiz yeni başlangıç konumuyla çalışılır. Öğrenci Beyazla oynar. Önce rakibin son hamlesinin saldırdığı taşı, ardından boşalttığı kareyi bul. Hamleni seçmeden önce rakibin en kuvvetli şah çekişini ara.

| Açılış | Karar | Varyant | Açıklamalı yarım hamle |
| --- | ---: | ---: | ---: |
| İtalyan | 8 | 16 | 61 |
| Viyana | 8 | 16 | 65 |
| İskoç | 8 | 17 | 58 |

## Beş dakikalık çalışma için ders çiftleri

1. **Giuoco Piano ve Evans.** İlkinde c3 yalnız d4’ü hazırlar. İkincisinde c3 aynı zamanda b4 filine saldırır. Evans’ta ...Ba5 yanıtını seç ve d4 exd4 sonrasında tahtada c3 piyonunu oynamayı dene. Oynayamıyorsan şahın ile a5 arasındaki çaprazı göster. Sonra aynı deneyi ...Bc5 ile yap. Tek bir fil karesi geri alışın zamanını değiştirdi.
2. **Blackburne ve Traxler.** İki konumda da f7’deki at çatalı cazip görünür. Blackburne’de ...Qxg2 sonrasında kaleni kurtarmaya çalışırken ...Nf3# ihtimalini gözden kaçırabilirsin. Traxler’de ise ...Bxf2+ geldiğinde şahını f1’e çekme seçeneğin var. Çatalın değerini rakibin şah çekişlerini hesapladıktan sonra belirle.
3. **Viyana’da Stanley ve ters renkli çatal.** İlkinde e4’teki siyah atı alırsan ...d5 fili ve atı aynı anda hedefler. İkinci derste Siyahın fili c5’te durur. Bu kez Nxe5 Nxe5 d4 ile aynı fikri kendin uygula. Çatal sayesinde başlangıçta verdiğin taşı geri alırsın. Çatal her zaman malzeme üstünlüğü sağlamaz.
4. **Meitner–Mieses ve İskoç’ta ara hamle.** Her ikisinde de Siyahın veziri f6’da, fili c5’te. Viyana’da beyaz vezir g4’e çıktığı için ...Qxf2+ karşısında Kd1 mümkün. İskoç’ta vezirin d1’de durduğu konumda ...Qxf2# tehdidini önce karşıla. Aynı saldırganlar farklı sonuç verir.
5. **Mieses ve Deniz Harbiyesi matı.** Mieses’te ...Qe7 sonrası şahın açıkta kalacağı için exf6 yasal değildir. Deniz Harbiyesi’nde ise f3 atı yalnızca vezire bağlıdır. Nxe5 sonrasında hem ...Bxd1 hem ...dxe5 hesaplanmalıdır. İlkinde matı, ikincisinde vezirin g4’e giden yolunu göster.

İlk denemede bir dalı sonuna kadar incele. Aynı kararın diğer dalını açmadan önce “Rakip burada farklı ne yapabilir?” sorusuna bir hamleyle cevap ver. Bir sonraki çalışmada tahtayı ipucusuz çöz. Seçili bir varyantın sonu çoğu kez oyunun sonu değildir. Son konumda gelişmeyen taşını ve rakibin bir sonraki tehdidini adlandır.

## Kaynaklar ve kontrol

- [Lichess açılış arşivi, C grubu](https://github.com/lichess-org/chess-openings/blob/master/c.tsv) üzerinden hamle sıraları ve adlar karşılaştırıldı. Başvuru örnekleri arasında Evans, Polerio, Traxler, Paulsen, Mariotti, Frankenstein–Dracula, Lolli, Mieses ve Sea-Cadet Mate yer alıyor. [Arşivin lisansı CC0](https://github.com/lichess-org/chess-openings#license).
- [Wikibooks, İki At Savunması ve 4.Ng5](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...e5/2._Nf3/2...Nc6/3._Bc4/3...Nf6/4._Ng5) Polerio ve Traxler karşılıklarını ayırmaya yardımcı oldu.
- Ders soruları, alternatif devamlar ve iki dilde açıklamalar bu çalışma için hazırlandı. Yaygın teorik konumların yanında cazip bir hatayı göstermek için kurulan devamlar da bulunur.
- Başlangıç dizileri ve 49 dal [chess.js](https://github.com/jhlywa/chess.js) ile katı SAN kullanılarak oynatıldı. Dört dalın sonundaki matlar kontrol edildi. Seçili kararlar yerel [Stockfish 19 Lite](https://github.com/nmrugg/stockfish.js) ile 15. derinlikte karşılaştırıldı. Sonlu bir motor taraması bir hamlenin tek kazandıran yol olduğunu kanıtlamaz. Ünlem ve soru işaretleri, öğrenciye karşılaştıracağı kritik anları gösterir.

## İkinci tur · Aynı fikir ne zaman çalışmaz?

[İkinci örnek dizisi](../../web/src/data/openFinish.ts) ile üç açılışta da on sekizer ayrı karar çalışılabilir. Yukarıdaki ilk diziyi ve [temel örnekleri](../../web/src/data/openingCases.json) tamamlayan yeni derslerin dağılımı şöyledir.

| Açılış | Ek karar | Ek varyant | Ek açıklamalı yarım hamle |
| --- | ---: | ---: | ---: |
| İtalyan | 8 | 16 | 57 |
| Viyana | 9 | 19 | 60 |
| İskoç | 9 | 18 | 60 |

### İtalyan

Önce Pianissimo’da d3’ün e4’ü nasıl koruduğunu göster. Kısa roktan sonra kaleyi e1’e getir ve d3 piyonu ilerlerse e4’ün neden artık daha güvende olacağını açıkla. Ardından Greco’da b4 ve f7’yi incele. 7...Nxe4 8.Bxb4 Nxb4 sonrasında 9.Bxf7+ ile başlayan fikri bulmaya çalış. Şah f7’ye gelince 10.Qb3+ hem şah çeker hem de b4’teki atı hedefler. Filin c4’ü boşaltması bu şah çekişinin şartıydı.

### Viyana

2...Nc6 ve 2...Nf6 konumlarını karşılaştır. İkisinde de 3.f4 exf4 hamlelerini oyna. e5 sürünce yalnız ikinci konumda atı kovabilirsin. Sonra 2...Nc6 3.f4 exf4 4.Nf3 g5 konumuna geç. 5.d4 g4 6.Bc4 ile atı bilerek bırakmanın ve 6.Nd5 ile c7’yi tehdit etmenin farkını bul. İlkinde kısa rok için yol açık. İkincisinde f1 fili yerinde duruyor. 6...gxf3 7.Qxf3 Nxd4 ile Siyahın vezire saldırırken c2’yi de tehdit etmesini tahtada göster.

### İskoç

Klasik varyantta 5.Be3 Qf6 sonrası 6.Nb5 ile, 6.c3 Nge7 sonrası 7.Nc2’yi karşılaştır. İkisinde de d4 boşalır. Siyah c5’teki filiyle e3’te alabilir. İlkinde f piyonu hareket ederse h4’ten şah çekilebilir. İkincisinde c2 atı e3’te geri alır ve f2 yerinde kalır. Bir sonraki oturumda Göring reddedildi dersini aç. İlk alışını seçerken rakibin hangi piyonunun f3 atına saldırarak tempo kazanabileceğini bul.

### Doğrulama

İkinci tur için [Lichess C grubu](https://github.com/lichess-org/chess-openings/blob/master/c.tsv) verisinden hazırlanan yerel açılış arşivindeki Pianissimo, Evans, Møller, Greco, Ulvestad, Steinitz, Göring ve İskoç Gambiti dizileri incelendi. Karşılaştırma ve hata yolları ayrıca kurgulandı. Taslak dizilerde Stockfish 19 Lite ile 13 ve 14 derinlikte aday yanıtlar karşılaştırıldı. Son kartların tamamı chess.js ile hem başlangıç dizisi hem de dallardaki şah ve alış işaretleri dahil katı SAN biçiminde yeniden oynatıldı.
