# 1.d4 karşısında dört savunma

## İki konumu yan yana düşün

**Slav**. 1.d4 d5 2.c4 c6 3.Nf3 Nf6 dizisini kur. Bir kez 4.Nc3, bir kez 4.e3 oyna. Siyah ...Bf5 yaptıktan sonra cxd5 cxd5 Qb3 hamlelerini iki tahtada da dene. Beyazın veziri iki durumda da b7 ve d5’e bakıyor. Yalnız ilkinde c3 atı d5’e yetişiyor. Bir taşın yerinin siyah vezirin görevini nasıl değiştirdiğini söyle. Fil çıkışının bütün hatlarda hatalı olduğu sonucuna varma.

**Nimzo-Hint**. 1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 sonrası ilk olarak 4.a3, sonra 4.Qc2 O-O 5.a3 dene. Her seferinde ...Bxc3+ oyna. İlk konumda b piyonunun gelişi c4’teki piyona ileride kimlerin saldırabileceğini belirler. İkincisinde vezir c3’e gelir, Siyah gelişimde kazandığı zamanı ...d5 için kullanabilir. “Açmazın süresi” dersinde renk değiştir ve d2’ye bir fil koyarak atı serbest bırak.

**Grünfeld**. Önce “d5’te hangi taş alır?” sorusunu çöz. Sonra “Fazladan piyonu geri al” dersinde ...Qa5 cxd5 sonrası dur. Beyazın c3 atı mutlak açmazda. Yine de ...Nxd5?? Qxd5! ile bir taş gider. d1 vezirinin önündeki d piyonu c5’e gitti. İlk dersin doğru cevabını ikinci konuma taşımadan önce d hattını say. İkinci örnekte ...Nbd7 ile c5’i hedefle.

**Şah Hint**. Klasik dizide 1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 sonrası 7.dxe5 dxe5 8.Qxd8 Rxd8 oyna. e5’in savunmasız göründüğü yerde 9.Nxe5 Nxe4! 10.Nxe4 Bxe5 devamını alıştırmada bul. Siyah f6 atının g7 filinin görüşünü nasıl değiştirdiğine dikkat et. Sonra 7.O-O Nc6 8.d5 ile merkezin kapalı kaldığı konumu aç. Aynı fil bu kez e5’te kendi piyonuna bakıyor.

## Kaynaklar ve yöntem

[Lichess açılış adları ve dizileri](https://github.com/lichess-org/chess-openings) için CC0 arşivinin [D](https://github.com/lichess-org/chess-openings/blob/master/d.tsv) ve [E](https://github.com/lichess-org/chess-openings/blob/master/e.tsv) gruplarını içeren yerel openings.json verisi ile mevcut kurs bölümleri karşılaştırıldı. [İki dildeki açıklamalar ve karşılaştırma dalları](../../web/src/data/indianSlav.json) bu dersler için yazıldı.

32 yeni kararın 65 örnek devamı chess.js ile oynatıldı. Taslak hamleler yerel Stockfish 19 Lite ile 10–14 derinlik aralığında kontrol edildi. Bir örnekte d5’te kaybedilen at, bir diğerinde h5’te sıkışan at bu kontrolde fark edildi. Kısa tarama tüm varyantları çözmez. İşaretler eğitsel yorumdur.

## İkinci çalışma turu

[36 yeni karar](../../web/src/data/indianFinish.json) dört kursu 18’er karşılaştırmalı derse tamamlar. Bu turda 73 devamda 229 yarım hamle var. Başlangıç dizilerini [Lichess açılış arşivinin](https://github.com/lichess-org/chess-openings) D ve E gruplarıyla karşılaştırdık. Örneklerin taslaklarını Stockfish 19 Lite ile inceledik. Her pozisyonda tek doğru devam olduğu varsayılmıyor.

- **Slav**. Değişim varyantında Qb3’ten sonra ...Bb4’ü oyna. Vezirin b7’ye giden yolunu hangi taş kesiyor? Qxb4 ile o taşı almayı deneyip c6 atının yeni görevini bul. Moskova ve Botvinnik’te ise f6’da geri alırken önce e5’te beyaz piyon olup olmadığına bak.
- **Nimzo-Hint**. Qb3, Qc2 ve Ne2 ile beyazın üç ayrı hazırlığını karşılaştır. ...Bxc3 sonrasında hangi taşın geri alacağını hamleyi yapmadan söyle. b7’ye yerleşen filin e4’teki atı nasıl desteklediğini bu derslerden sonra incele.
- **Grünfeld**. Bc4 ve Nf3 düzenlerinde c3’ü say. Beyaz kale hâlâ a1’deyse ...Bxc3+ ne kazanır? Aynı hamleyi kaleyi b1’e aldıktan sonra tekrar hesapla. Sonra f7’deki ara şah dersinde kaleyle ve şahla geri alışı karşılaştır.
- **Şah Hint**. Beyazın d5 sürdüğü anı değiştir. At b8’deyken yapılan sürüşle at c6’ya çıktıktan sonraki sürüş arasındaki tempo farkını bul. Ardından b4’e karşı ...a5 ve ...Nh5 planlarını dene. Birinde Beyazın oyununu yavaşlatır, diğerinde kendi hücumunu hızlandırırsın.
