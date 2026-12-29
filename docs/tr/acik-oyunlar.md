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
