# İspanyol açılışını çalışmak

**Adım adım dersler → İspanyol** yolundan bir karar seç. Önce ana yolu izle, sonra aynı konumda rakibin başka bir cevabını aç. Hamle dizisinde seçtiğin hamlenin hemen öncesine dönebilirsin. Hata dalı, yanlış tercihin sonucunu incelemek içindir. Alıştırmada ana yolu veya gösterilen diğer uygun devamları oyna.

## Üç aşamalı çalışma

1. Morphy ve Değişim derslerinde filin c6 atını almasının e5 piyonunu gerçekten kazandırıp kazandırmadığını araştır. 3...a6 4.Bxc6 dxc6 5.Nxe5 Qd4 sonrasında vezir e4 piyonuna ve e5 atına saldırır. At geri kaçarsa Siyah piyonu geri alabilir. Bu yüzden burada kesin taş kaybı demiyoruz.
2. Anti-Berlin’de 3...Nf6 4.d3 Bc5 5.Bxc6 dxc6 6.Nxe5 sonrasında aynı ...Qd4 fikrini ara. Bu defa c5 fili f2’yi tutuyor. 7.Nf3 Qxf2# ile 7.O-O Qxe5 arasındaki farkı tahtada gör. Savunucuyu saymadan önce rakibin en kuvvetli şah çekişini kontrol et.
3. Açık İspanyol, Kapalı İspanyol ve Marshall kartlarını karşılaştır. Siyahın e4’ü almasına, merkezde ...d5 sürmesine veya gelişimi sürdürmesine göre Beyazın planını kendi cümlelerinle anlat. Sonraki çalışmada Chigorin ve Breyer’de c6 atının neden iki ayrı kareye gittiğini incele.

## Başvuru kaynakları ve sınırlar

- [Lichess açılış arşivi, C grubu](https://github.com/lichess-org/chess-openings/blob/master/c.tsv) ve [Wikibooks, 3.Bb5](https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._e4/1...e5/2._Nf3/2...Nc6/3._Bb5) hamle sıraları ve adlandırma için kullanıldı.
- [Ruy Lopez](https://en.wikipedia.org/wiki/Ruy_Lopez), [Değişim Varyantı](https://en.wikipedia.org/wiki/Ruy_Lopez,_Exchange_Variation) ve [Nuh’un Gemisi](https://en.wikipedia.org/wiki/Ruy_Lopez,_Noah%27s_Ark_Trap) alternatif planları ve klasik taktikleri karşılaştırmaya yardımcı oldu.
- [18 karar, 38 dal ve 169 açıklamalı yarım hamle](../../web/src/data/spanishLab.ts) özgün öğretim metinleriyle sunuluyor. Hamleler chess.js ile oynatıldı. Seçili taktikler ayrıca Stockfish ile kontrol edildi. Her sağlam hamle bu kısa örneklerde yer almayabilir.

## Roktan sonraki üç yanıtı ayır

[Ek 10 ders](../../web/src/data/spanishReplies.ts) ile İspanyol bölümünde 28 karar ve 62 dal bulunuyor. **İspanyol → Rakip yanıtları** altında 22 konumu karışık çalışabilirsin. İlk alıştırma için “Morphy” ara. `1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O` sonrasında Siyahın son hamlesine göre şu üç soruyu sor.

- **5...Be7** · e4 hâlâ sende. Kaleyi piyonun arkasına nasıl getirirsin? 6.Re1 ile ...Nxe4’e Rxe4 cevabını hazırlarsın.
- **5...Nxe4** · e4’te artık rakip at var. 6.d4 ile e5’e saldırıp c1 filinin önünü aç. ...b5 Bb3 d5 sonrası dxe5 ile piyon dengesini yeniden kurabilirsin.
- **5...b5** · Bu kez tehdidi kanatta ara. b5 piyonu a4 filine saldırıyor. 6.Bb3 sonrasında merkez hesabına geri dön.

PGN dosyasında bu üç kararı 19.1, 19.2 ve 19.3 numaralı kayıtlarda bulabilirsin.
