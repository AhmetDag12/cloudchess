import type { StudyCard } from './studyCard.ts';

// Decision studies for Black. See docs/tr/siyah-savunmalari.md.
export const blackFinish: StudyCard[] = [
  {
    id: 'ck_found',
    setup: 'e4 c6 d4',
    lines: [
      {
        moves: 'd5 e5 Bf5',
        verdict: 'main',
        label: ['İlerlerse', 'If White advances'],
        notes: [
          [
            'd5’teki piyon e4’e saldırıyor. c6’daki piyon da onu koruyor.',
            'The pawn on d5 attacks e4. Its partner on c6 protects it.',
          ],
          [
            'Beyaz e5’e kaçtı ve f6’yı kontrol etti. Atının doğal çıkış karesi artık güvenli değil.',
            'White advances to e5, controlling f6. Your knight’s natural square is no longer safe.',
          ],
          [
            'Filini piyon zincirinin dışına çıkar. e6 sürünce bu yol kapanacak.',
            'Bring your bishop outside the chain. Playing ...e6 would close this path.',
          ],
        ],
      },
      {
        moves: 'd5 Nc3 dxe4 Nxe4 Bf5',
        verdict: 'alternative',
        label: ['Savunursa', 'If White defends'],
        notes: [
          [
            'Sıradaki karar e4’te alınca hangi beyaz taşın merkeze geleceği.',
            'Ask which white piece would enter the centre on a capture on e4.',
          ],
          [
            'At e4’ü tutar ama c piyonunun yolunu da keser.',
            'The knight guards e4 but also blocks the c-pawn.',
          ],
          [
            'Gerilimi çöz. Atı e4’e çekince geliştirirken tempo kazanabileceğin bir hedef olacak.',
            'Resolve the tension. On e4 the knight will give you a target to develop against.',
          ],
          [
            'At merkeze geldi. c8 filinin hangi çaprazdan onu görebileceğini bul.',
            'The knight arrives. Find the diagonal from which your c8 bishop can see it.',
          ],
          [
            'Gelişim hamlen aynı zamanda ata saldırıyor. Beyaz atını nasıl koruyacağına karar vermeli.',
            'Your developing move attacks the knight. White must decide how to deal with the threat.',
          ],
        ],
      },
      {
        moves: 'd5 exd5 cxd5',
        verdict: 'alternative',
        label: ['Değişirse', 'If White trades'],
        notes: [
          [
            'd5’e sürdüğün piyonun arkasındaki c6 desteğini hatırla.',
            'Remember the support from c6 behind your advance to d5.',
          ],
          ['Beyaz e piyonunu senin d piyonuna verdi.', 'White trades the e-pawn for your d-pawn.'],
          [
            'Veziri hedef yapmadan piyonu geri aldın. c hattında artık siyah piyon yok.',
            'Recapture without exposing your queen. There is no longer a black pawn on the c-file.',
          ],
        ],
      },
    ],
    group: 'course_caro_kann',
    title: ['İlk iki hamle · c6 neyi hazırladı?', 'First steps · What was c6 for?'],
    question: [
      'Beyaz iki merkez karesini aldı. Hangisine saldırırken kendi piyonunu c6’dan koruyabilirsin?',
      'White occupies two central squares. Which pawn can you attack while supporting your own from c6?',
    ],
    principle: [
      'd5’e varınca rakip ilerleyebilir, savunabilir veya alabilir. Her durumda c8 filinin önüne e6 piyonunu koymadan önce dışarı çıkıp çıkamayacağını kontrol et.',
      'On d5 you invite a push, a defence or a trade. In each case check whether your c8 bishop can get out before you block it with ...e6.',
    ],
  },
  {
    id: 'ck_short',
    setup: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2',
    lines: [
      {
        moves: 'c5 O-O Nc6',
        verdict: 'main',
        label: ['Hemen kır', 'Break now'],
        notes: [
          [
            'Aynı piyonu ikinci kez sürmek bu kez işe yarıyor. d4’ü zorlarken c6’yı boşaltıyorsun.',
            'Moving the same pawn twice pays off here. Hit d4 while clearing c6.',
          ],
          [
            'Beyaz şahını güvene aldı. d4’ün taş savunucularını say.',
            'White castles. Count the pieces defending d4.',
          ],
          [
            'At d4’e ikinci kez saldırırken e5’i de hedefliyor. d4 düşerse e5 desteğini kaybeder.',
            'The knight adds pressure to d4 and attacks e5 too. Losing d4 would leave e5 without pawn support.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Ne7 O-O Nd7',
        verdict: 'alternative',
        label: ['Atları çıkar', 'Develop first'],
        notes: [
          [
            'At e7’de. Şimdilik f5’e gidemez çünkü kendi filin orada.',
            'The knight lands on e7. For now your own bishop occupies f5.',
          ],
          [
            'Beyaz rok yaptı. c2–c4 ile d5’e saldırma ihtimalini hesaba kat.',
            'White castles. Factor in a possible c2–c4 against d5.',
          ],
          [
            'b8 atı d7’den e5’i zorluyor. Piyon c6’da kalırken iki atı da geliştirdin.',
            'Your b8 knight challenges e5 from d7. Both knights have developed with the pawn still on c6.',
          ],
        ],
      },
    ],
    group: 'course_caro_kann',
    title: ['Short · Kırışın zamanı', 'Short · When to break'],
    question: [
      'İki taraf da birer fil çıkardı. f6’yı beyaz e5 piyonu tuttuğu için g8 atına başka bir yol gerekiyor. c6’daki piyonun b8 atıyla ilişkisi ne?',
      'Both sides have developed a bishop. White’s e5 pawn controls f6, so your g8 knight needs a different route. How does the c6 pawn affect the b8 knight?',
    ],
    principle: [
      '...c5 yalnızca d4’e saldırmaz. Atın c6’ya gelmesini de sağlar. Önce at geliştireceksen f5 filinin hangi kareleri kullandığını düşün.',
      '...c5 both attacks d4 and frees c6 for a knight. If you develop a knight first, consider the squares your f5 bishop needs.',
    ],
  },
  {
    id: 'ck_shirov',
    setup: 'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4',
    lines: [
      {
        moves: 'Bg6 Nge2 c5',
        verdict: 'main',
        label: ['Geri çekil', 'Retreat'],
        notes: [
          [
            'Filini g6’da h7 ve f7 piyonları koruyor. h4 ile gelecek ikinci saldırıyı düşün.',
            'Both h7 and f7 guard the bishop on g6. Anticipate a second push with h4.',
          ],
          [
            'At f4’e gelerek filini tekrar sorgulayabilir.',
            'The knight could head to f4 to challenge your bishop again.',
          ],
          [
            'Rakip kanatta zaman harcarken d4’e saldır. e5 zinciri buraya dayanıyor.',
            'While White spends time on the wing, hit d4. The e5 chain rests on it.',
          ],
        ],
      },
      {
        moves: 'Bb4 gxf5',
        verdict: 'mistake',
        label: ['Açmaz kurmaya çalış', 'Try a pin'],
        notes: [
          [
            'Fil c3 atını şaha bağladı ama g4’teki saldırgan hâlâ serbest.',
            'The bishop pins c3 to the king but the attacker on g4 is still free.',
          ],
          [
            'Beyaz bir fil aldı. c3’te atı alsan bile b piyonu geri alabilir.',
            'White wins a bishop. Even if you capture on c3 the b-pawn can recapture.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
    group: 'course_caro_kann',
    title: ['Shirov · Fil için güvenli çıkış', 'Shirov · A safe exit'],
    question: [
      'g piyonu filine saldırdı. Filini kurtarmak için başka bir taşla açmaz kurman yeterli mi?',
      'The g-pawn attacks your bishop. Will pinning a knight with your other bishop save it?',
    ],
    principle: [
      'Önce tehdidi yapan taşı bul. c3 atını bağlamak g4 piyonunun f5’te almasına engel olmaz.',
      'Identify the attacker first. Pinning the c3 knight does nothing to stop the pawn on g4 from taking on f5.',
    ],
  },
  {
    id: 'ck_advance_c5',
    setup: 'e4 c6 d4 d5 e5 Bf5 Bd3',
    lines: [
      {
        moves: 'Bxd3 Qxd3 e6',
        verdict: 'main',
        label: ['Sen alırsan', 'You take'],
        notes: [
          [
            'Rakibin şah kanadına bakabilecek filini kaldır. h7 artık o filin hedefi değil.',
            'Eliminate a bishop that could point at your kingside. It can no longer target h7.',
          ],
          [
            'Vezir geri alarak h7’yi kendisi hedefledi. Şah çekişlerini yeniden say.',
            'The queen takes over the attack on h7. Count possible checks again.',
          ],
          [
            'd5’i destekle ve f8 filine yol aç. Beyazın d4 tabanına ...c5 ile yüklenebilirsin.',
            'Reinforce d5 and open a route for the f8 bishop. ...c5 can then challenge d4.',
          ],
        ],
      },
      {
        moves: 'Bg6 e6 Nh6 Bxg6 hxg6',
        verdict: 'mistake',
        label: ['Ara sürüş', 'An in-between push'],
        notes: [
          [
            'Filini g6’ya çektin. Beyaz hemen almak zorunda mı?',
            'Your bishop retreats to g6. Must White take at once?',
          ],
          [
            'f7 hedef oldu. ...fxe6 oynarsan g6 filinin bir savunucusu gider ve e6 piyonu zayıf kalır.',
            'f7 comes under attack. On ...fxe6 one defender of g6 disappears and your pawn on e6 becomes weak.',
          ],
          [
            'At f7’ye bakıyor. Beyaz ancak şimdi filleri değişiyor.',
            'Your knight covers f7. Only now does White exchange bishops.',
          ],
          [
            'Beyaz vezirini yerinde tuttu ama h piyonuna bir hedef sundu.',
            'White keeps the queen at home but gives your h-pawn a capture.',
          ],
          [
            'h hattı açıldı ama e6’daki beyaz piyon f7’yi bağlıyor. Önce d3’te alsaydın ...e6’yı sen sürebilirdin.',
            'The h-file opens but the white pawn on e6 ties down f7. By taking on d3 first you could have played ...e6 yourself.',
          ],
        ],
        marks: {
          '0': '?!',
          '1': '!',
        },
      },
    ],
    group: 'course_caro_kann',
    title: ['d3’te buluşan filler', 'When bishops meet on d3'],
    question: [
      'Beyaz fili d3’ten f5’e bakıyor. Değişimi başlatan taraf hangi rakip taşı oyuna sokar?',
      'White’s bishop eyes f5 from d3. Which enemy piece becomes active if you start the exchange?',
    ],
    principle: [
      'Aynı iki fil tahtadan kalksa da vezirin konumu ve h hattının durumu farklı kalır. Hangi kanada rok yapacağını buna göre düşün.',
      'The same bishops disappear but the queen and the h-file tell different stories. Consider where to castle accordingly.',
    ],
  },
  {
    id: 'ck_exchange',
    setup: 'e4 c6 d4 d5 exd5 cxd5 Bd3',
    lines: [
      {
        moves: 'Nc6 c3 Nf6 Bf4 Bg4',
        verdict: 'main',
        label: ['d4’e saldır', 'Pressure d4'],
        notes: [
          [
            'At d4’ü hedefliyor. Beyazın hangi piyonu onu koruyabilir?',
            'The knight attacks d4. Which pawn can defend it?',
          ],
          [
            'Piyon d4’ü tuttu. Bu defa c3 karesi beyaz atın kullanımına kapalı.',
            'A pawn secures d4 but occupies the white knight’s natural square.',
          ],
          ['f6 atın e4 ve g4’ü tutuyor.', 'Your knight controls e4 and g4.'],
          [
            'Fil c7’yi gözetliyor. Vezirin d8’den orayı koruyor.',
            'The bishop watches c7, defended by your queen on d8.',
          ],
          [
            'Filini güvenle dışarı çıkarıp vezire saldır. d3 fili g4’ü tutmuyor.',
            'Develop with an attack on the queen. The d3 bishop does not control g4.',
          ],
        ],
      },
      {
        moves: 'Bf5 Bxf5',
        verdict: 'mistake',
        label: ['Alışkanlıkla oyna', 'Play by habit'],
        notes: [
          [
            'Filini alışılmış karesine koydun ama onu koruyan tek bir taşın yok.',
            'The bishop occupies its familiar square without a single defender.',
          ],
          [
            'd3–e4–f5 açıktı. Beyaz bir taş kazandı.',
            'The path d3–e4–f5 was clear. White wins a piece.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
    group: 'course_caro_kann',
    title: ['Değişim · f5 artık boş mu?', 'Exchange · Is f5 still safe?'],
    question: [
      'c8 filini yine f5’e çıkarmadan önce d3’teki beyaz filin baktığı kareleri göster.',
      'Before bringing your c8 bishop out to f5 again, trace the diagonal of the white bishop on d3.',
    ],
    principle: [
      'Açılışın adı aynı kalsa da e4 piyonunun yokluğu d3–f5 yolunu açtı. Taşı koyacağın kareyi rakibin son hamlesinden sonra yeniden kontrol et.',
      'The e4 pawn is gone and d3–f5 is now clear. Recheck your destination after the opponent’s last move, even in a familiar opening.',
    ],
  },
  {
    id: 'ck_panov_g',
    setup: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 c5',
    lines: [
      {
        moves: 'e5 dxe5 Ne4',
        verdict: 'main',
        label: ['Tabanı saptır', 'Deflect the base'],
        notes: [
          [
            'Beyaz d4 piyonuyla alırsa c5 yalnız kalır. Ayrıca f8 filinin yolu açılır.',
            'A capture by the d4 pawn leaves c5 without pawn support and opens the f8 bishop’s path.',
          ],
          [
            'Beyaz piyonu aldı ve f6 atına saldırdı. Boşalan d4’e bak.',
            'White captures with an attack on f6. Notice the newly empty d4 square.',
          ],
          [
            'At e4’ten c5’i hedefler. Beyaz f3 sürerse şahının önünde bir boşluk oluşturur.',
            'The knight hits c5 from e4. Chasing it with f3 would loosen White’s kingside.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'b6 cxb6 axb6',
        verdict: 'alternative',
        label: ['Ucu değiş', 'Trade the tip'],
        notes: [
          [
            'Piyonun c5’e saldırıyor. Beyaz alırsa hangi dikey hat açılır?',
            'Attack c5. Which file opens if White captures?',
          ],
          [
            'Piyon b6’ya geldi. Vezirle ve piyonla geri alışı karşılaştır.',
            'The pawn reaches b6. Compare recapturing with queen and pawn.',
          ],
          [
            'a hattını kaleye açtın. a2 üzerinde baskı var ama a1 kalesi onu tutuyor.',
            'The rook gains an open a-file. It pressures a2, guarded by the rook on a1.',
          ],
        ],
      },
    ],
    group: 'course_caro_kann',
    title: ['Panov · Fazla ilerleyen c piyonu', 'Panov · The advanced c-pawn'],
    question: [
      'Beyaz c5’te alan aldı. d4 piyonunu yerinden oynatırsan c5’i hâlâ bir piyon korur mu?',
      'White claims space on c5. Will another pawn guard c5 if the d4 pawn moves?',
    ],
    principle: [
      'Zincirin ucuna ...b6 ile, tabanına ...e5 ile dokunabilirsin. Önce rakibin hangi alışla bir hat açacağını hesapla.',
      'You can attack the tip with ...b6 or the base with ...e5. First work out which file your opponent can open by taking.',
    ],
  },
  {
    id: 'ck_karpov',
    setup: 'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Nd7 Ng5',
    lines: [
      {
        moves: 'Ngf6 Bd3 e6',
        verdict: 'main',
        label: ['Roka yaklaş', 'Prepare to castle'],
        notes: [
          [
            'g8’i boşalt. d7 atı f6’daki arkadaşını koruyor.',
            'Clear g8. Your d7 knight protects the knight on f6.',
          ],
          [
            'Fil h7’ye bakıyor. f6’daki atın h7’yi tuttuğunu kontrol et.',
            'The bishop eyes h7. Check that the f6 knight guards it.',
          ],
          [
            'f8 filine yol aç. c8 filinin d7 yüzünden beklemesi bu seçimin bedeli.',
            'Free the f8 bishop. The c8 bishop must wait behind the d7 knight.',
          ],
        ],
      },
      {
        moves: 'Ndf6 N1f3 Bg4 Be2 Bxf3',
        verdict: 'alternative',
        label: ['Fili etkinleştir', 'Activate the bishop'],
        notes: [
          [
            'd7 boşaldı. Şimdi c8 filinin g4’e kadar yolunu izle.',
            'd7 is clear. Trace the path from c8 to g4.',
          ],
          [
            'Beyaz ikinci atını f3’e getirdi. Bu atın arkasında hangi taş var?',
            'White brings the other knight to f3. What lies behind it?',
          ],
          [
            'Filin f3 atını vezire bağladı. g5’teki atı bu açmazla karıştırma.',
            'Pin the f3 knight to the queen. This pin does not affect the knight on g5.',
          ],
          [
            'Beyaz araya bir fil koyarak vezirini açmazdan kurtardı.',
            'A bishop steps in to shield the queen.',
          ],
          [
            'Atı değişerek g5 atının bir savunucusunu kaldırdın. Karşılığında fil çiftinden vazgeçtin.',
            'Trade away a defender of the g5 knight at the cost of the bishop pair.',
          ],
        ],
      },
    ],
    group: 'course_caro_kann',
    title: ['Karpov · f6’ya hangi at?', 'Karpov · Which knight to f6?'],
    question: [
      'Beyaz g5’ten f7’yi hedefliyor. f6’ya iki at da erişebilir. Hangisi c8 filine çıkış verir?',
      'White targets f7 from g5. Both knights can reach f6. Which one frees your c8 bishop?',
    ],
    principle: [
      'Atları yalnız varış karesine göre karşılaştırma. d7 boşalırsa c8 filinin yolu, g8 boşalırsa kısa rok yolu kısalır.',
      'Compare the squares the knights leave behind. Vacating d7 frees the c8 bishop, while clearing g8 brings castling closer.',
    ],
  },
  {
    id: 'ck_end',
    setup: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3',
    lines: [
      {
        moves: 'Bxd3 Qxd3 Ngf6 Bd2 e6',
        verdict: 'main',
        label: ['Atı merkezde tut', 'Keep the knight central'],
        notes: [
          [
            'Uzun çaprazı kullanıp d3 filini kaldır.',
            'Use the long diagonal to remove the bishop on d3.',
          ],
          [
            'Beyaz veziri ortaya geldi ve uzun rok için d1’i boşalttı.',
            'The queen reaches the centre and clears d1 for long castling.',
          ],
          [
            'At f6’ya gelişirken h5’i hedefliyor. g3 atı hâlâ h5’i koruyor.',
            'Develop to f6 with an attack on h5. The g3 knight still guards it.',
          ],
          [
            'Fil c1’den ayrıldı. Beyaz artık uzun roka hazır.',
            'The bishop clears c1. White is ready to castle long.',
          ],
          [
            'f8 filinin önünü aç. Beyaz uzun rok yaparsa iki şahın hangi kanatta kalacağına karar ver.',
            'Free the bishop on f8. If White castles long, decide whether to place the kings on opposite wings.',
          ],
        ],
      },
      {
        moves: 'Ngf6 Bxh7 Nxh7',
        verdict: 'alternative',
        label: ['Geri alana dikkat', 'Watch the recapture'],
        notes: [
          [
            'Atı geliştirip h7 filini savun. Orada alınınca nereye gideceğini düşün.',
            'Develop and guard h7. Anticipate where your knight will land if White captures.',
          ],
          [
            'Fil h7’yi aldı. Hem kale hem at geri alabilir.',
            'The bishop takes on h7. Rook and knight can both recapture.',
          ],
          [
            'Atı kenara çıkardın ama kaleyi yerinde tutarak kısa rok hakkını korudun.',
            'You put the knight on the rim but keep the rook at home, preserving kingside castling rights.',
          ],
        ],
      },
    ],
    group: 'course_caro_kann',
    title: ['Klasik · h7’den dönüş', 'Classical · Coming back from h7'],
    question: [
      'd3 ve h7 arasını tarayalım. g6, f5 ve e4 boşsa iki fil de birbirini alabilir. İlk alan sen olursan kimin veziri gelişir?',
      'Look between d3 and h7. With g6, f5 and e4 clear the bishops can take each other. Whose queen develops if you take first?',
    ],
    principle: [
      'Değişimi başlatmak rakibe gelişim kazandırabilir. Beklemek ise bazen kendi taşını geri alışta kenara sürükler.',
      'Trading first may develop an enemy piece. Waiting may drag your own recapturing piece to the rim.',
    ],
  },
  {
    id: 'ck_fantasy',
    setup: 'e4 c6 d4 d5 f3',
    lines: [
      {
        moves: 'e6 Nc3 Bb4',
        verdict: 'main',
        label: ['Açmaz ara', 'Look for a pin'],
        notes: [
          [
            'd5’i destekle. f8 filin b4’e kadar çıkabilir.',
            'Support d5. Your f8 bishop can now reach b4.',
          ],
          ['Beyaz e4’e atla bir destek daha ekledi.', 'White adds a knight to the defence of e4.'],
          [
            'Atı şaha bağlayınca c3 atı artık e4’te yasal olarak geri alamaz.',
            'Pin the knight to the king so it cannot legally recapture on e4.',
          ],
        ],
      },
      {
        moves: 'dxe4 fxe4 e5',
        verdict: 'alternative',
        label: ['Merkezi aç', 'Open the centre'],
        notes: [
          ['Beyazın f piyonunu e4’e çek.', 'Invite the f-pawn onto e4.'],
          [
            'Beyaz yine iki merkez piyonu kurdu ama f2 ve f3 boşaldı.',
            'White rebuilds the pawn duo but both f2 and f3 are empty.',
          ],
          [
            'd4’ü zorla. Beyaz dxe5 ile alırsa ...Qh4+ için d8–h4 yolunun şimdi açık olduğunu gör.',
            'Hit d4. On dxe5 notice the cleared d8–h4 diagonal for ...Qh4+.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
    ],
    group: 'course_caro_kann',
    title: ['Fantezi · f3’ün bıraktığı iz', 'Fantasy · The effect of f3'],
    question: [
      'f piyonu e4’ü tutuyor. g1 atı şimdi nereden çıkabilir? Bu sırada merkezi açmak ister misin?',
      'White reinforces e4 with the f-pawn. Where can the g1 knight develop now? Do you want to open the centre while it waits?',
    ],
    principle: [
      'f3, e4’ü korusa da atın yerini alıyor ve e1–h4 çaprazını açıyor. Merkezde değişimden önce şahın yerini kontrol et.',
      'f3 guards e4 but takes the knight’s square and clears e1–h4. Check the king’s position before trading in the centre.',
    ],
  },
  {
    id: 'fr_basic',
    setup: 'e4 e6 d4',
    lines: [
      {
        moves: 'd5 e5 c5',
        verdict: 'main',
        label: ['Zincir kurarsa', 'If White builds a chain'],
        notes: [
          ['e4’ü tehdit ederek rakibe karar verdiriyorsun.', 'Ask White to decide what to do about e4.'],
          [
            'Beyaz piyonunu e5’e sürdü. Artık d4 piyonu e5’in dayanağı.',
            'White advances to e5. The d4 pawn now anchors e5.',
          ],
          [
            'e5’in peşinden koşmadan d4’e vur. d4 değişilirse e5’i hangi taşların koruyacağını say.',
            'Hit d4 without chasing e5 directly. Count the defenders of e5 if the d-pawn disappears.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        moves: 'd5 Nc3 Bb4',
        verdict: 'alternative',
        label: ['Atla korursa', 'If a knight defends'],
        notes: [
          ['d5’teki piyonunu e6’dan destekliyorsun.', 'The pawn on e6 backs up d5.'],
          [
            'Beyaz atıyla e4’ü savundu ama bu at şahın çaprazında duruyor.',
            'The knight guards e4 but stands on a diagonal leading to the king.',
          ],
          [
            'Atı şaha bağladın. Beyaz e4’te geri almak istiyorsa önce açmazı çözmeli veya başka bir savunucu getirmeli.',
            'Pin the knight to the king. To recapture on e4 White must break the pin or bring another defender.',
          ],
        ],
      },
      {
        moves: 'd5 exd5 exd5',
        verdict: 'alternative',
        label: ['Piyonunu verirse', 'If White trades'],
        notes: [
          ['İlk hamlende yaptığın hazırlığı şimdi kullan.', 'Put your first move to work.'],
          [
            'e4 boşaldı, d5’te beyaz bir piyon var. Veziri çıkarmak zorunda mısın?',
            'White’s pawn leaves e4 for d5. Must you move your queen?',
          ],
          [
            'e6’dan alarak c8 filinin çaprazını açtın. Bir önceki iki dalda o fil hâlâ içerideydi.',
            'Recapture from e6 to free the c8 bishop. In both previous lines that bishop remained blocked.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['Fransız’a giriş · e6 ne işe yarıyor?', 'First steps · What does e6 do?'],
    question: [
      'e6 piyonu hangi iki kareyi tutuyor? Hangi sürüş hem e4’e saldırır hem de c8 filin için d7’yi boşaltır?',
      'Which two squares does the e6 pawn control? Which push attacks e4 and frees d7 for your c8 bishop?',
    ],
    principle: [
      'd5’e e6’dan destek verdin. c piyonu hâlâ başlangıç karesinde, tek hamlede c5’e gidebilir. Öte yandan c8 filinin önü kapanır. Bu iki özelliği birlikte hatırla.',
      'You support d5 from e6 and keep the c-pawn ready to reach c5 in a single move. The price is a blocked c8 bishop. Remember both features.',
    ],
  },
  {
    id: 'fr_exchange',
    setup: 'e4 e6 d4 d5 exd5 exd5 Bd3',
    lines: [
      {
        moves: 'Nc6 c3 Bd6',
        verdict: 'main',
        label: ['d4’e yüklen', 'Hit d4'],
        notes: [
          [
            'Atı c6’ya geliştirerek d4’ü hedef aldın. Bunun bedeli c7 piyonunun önünü kapatmak.',
            'Develop to c6 with pressure on d4. The trade-off is blocking your c7 pawn.',
          ],
          [
            'Beyaz d4’ü piyonla tuttu. b1 atı artık c3’ten gelişemez.',
            'White secures d4 with a pawn. The b1 knight can no longer develop to c3.',
          ],
          [
            'Filin h2’yi görüyor. Olası ...Qh4 için önce Beyazın f3’ü nasıl kullanacağına bak.',
            'Your bishop eyes h2. Before considering ...Qh4 see how White intends to use f3.',
          ],
        ],
      },
      {
        moves: 'Nf6 Nf3 Bd6',
        verdict: 'alternative',
        label: ['h7’yi savun', 'Defend h7'],
        notes: [
          [
            'At h7’yi koruyup e4’ü tutuyor. Ayrıca rok yolundan bir taş kalktı.',
            'Cover h7 and e4 while clearing a square for castling.',
          ],
          [
            'Beyaz atını geliştirince h2 üzerinde de benzer koruma oluştu.',
            'White develops a knight, creating similar cover for h2.',
          ],
          [
            'İki fil de rakip şah kanadına bakıyor. Hemen feda düşünmeden önce f3 ve f6 atlarını hesaba kat.',
            'Both bishops aim at the opposing kingside. Include the knights on f3 and f6 before considering a sacrifice.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['Değişim · Aynı piyonlar, farklı taşlar', 'Exchange · Same pawns, different pieces'],
    question: [
      'd piyonları karşı karşıya. Beyaz h7’ye bakarken hangi atı çıkarmanın savunmaya, hangisini çıkarmanın karşı oyuna yaradığını bul.',
      'The d-pawns face each other. White eyes h7. Which knight move helps defend, and which gives you counterplay?',
    ],
    principle: [
      'Simetriyi bozmak için piyon sürmek şart değil. c6’dan d4’e, f6’dan h7’ye bak. Kararı rakibin sıradaki tehdidi belirlesin.',
      'You can break symmetry without a pawn move. Trace c6 to d4 and f6 to h7. Choose according to the next threat.',
    ],
  },
  {
    id: 'fr_iqp',
    setup: 'e4 e6 d4 d5 exd5 exd5 c4',
    lines: [
      {
        moves: 'Nf6 Nc3 Bb4',
        verdict: 'main',
        label: ['Gerilimi koru', 'Hold the tension'],
        notes: [
          [
            'Atla d5’e destek ver. c4’teki değişim kararını erteledin.',
            'Support d5 with a knight. The exchange on c4 can wait.',
          ],
          [
            'Beyaz d5’e ikinci saldırgan ekledi. Bu atın arkasındaki şahı gör.',
            'White adds a second attacker to d5. Notice the king behind that knight.',
          ],
          [
            'Atı şaha bağladın. c3 atı artık d5’te alamaz ama c4 piyonu hâlâ alabilir.',
            'Pin the knight. It cannot capture on d5 now, though the c4 pawn still can.',
          ],
        ],
      },
      {
        moves: 'dxc4 Bxc4 Bd6',
        verdict: 'alternative',
        label: ['İzole et', 'Create an isolated pawn'],
        notes: [
          [
            'c piyonunu kaldırarak d4’ü komşusuz bırak.',
            'Remove the c-pawn and leave d4 without pawn neighbours.',
          ],
          [
            'Beyaz geri alırken filini geliştirdi. Fil şimdi f7’ye bakıyor.',
            'White develops while recapturing. The bishop now eyes f7.',
          ],
          [
            'Rok için f8’i boşalttın ve h2’yi hedefledin. d4’ü kuşatmaya başlamadan şahını güvene al.',
            'Clear f8 for castling and aim at h2. Secure your king before surrounding d4.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['c4 kırışı · Yalnız piyonun iki yüzü', 'The c4 break · Two faces of isolation'],
    question: [
      'c4 piyonu d5’e saldırdı. Onu alırsan Beyaz d4’ü piyonla destekleyebilir mi? Karşılığında hangi fil etkinleşir?',
      'The c4 pawn attacks d5. If you take it, can White guard d4 with a pawn? Which bishop gains activity in return?',
    ],
    principle: [
      'Komşu c ve e piyonları kalmayınca d4 izole olur. Hemen düşeceğini varsayma. Açılan hatlar Beyazın taşlarına hız verir.',
      'Without neighbours on c and e, d4 becomes isolated. Do not assume it will fall at once. The open lines speed up White’s pieces.',
    ],
  },
  {
    id: 'fr_lput',
    setup: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3',
    lines: [
      {
        moves: 'c4 Nbd2 Na5',
        verdict: 'main',
        label: ['Kanadı kilitle', 'Lock the wing'],
        notes: [
          [
            'c4’e ilerle. Beyaz artık b4 ile bu piyonu süremez. d3’e hangi beyaz taşın çıkamadığını göster.',
            'Advance to c4. White can no longer chase this pawn with b4. Which white piece loses d3?',
          ],
          [
            'b1 atı d2’den c4’e saldırdı. b6 vezirinin çaprazını yeniden kontrol et.',
            'The b1 knight attacks c4 from d2. Trace the b6 queen’s diagonal again.',
          ],
          [
            'At c4’teki ileri piyonu tutarken Beyazın b3 ile zinciri kırmasını da zorlaştırıyor.',
            'The knight covers b3 and c4. Reinforce the advanced pawn and watch for a b3 break.',
          ],
        ],
      },
      {
        moves: 'Nh6 b4 cxd4 cxd4 Nf5',
        verdict: 'alternative',
        label: ['Atı f5’e götür', 'Route the knight to f5'],
        notes: [
          [
            'At kenarda kalmayacak. f5 üzerinden d4’e ulaşmak istiyorsun.',
            'This knight is passing through the rim on its way to attack d4 from f5.',
          ],
          [
            'Beyaz c5’e saldırdı. Şimdi vezirin önündeki piyonu değiştirebilirsin.',
            'White attacks c5. Now trade the pawn screening your queen.',
          ],
          ['d4’te alıp b6–d4 çaprazını açtın.', 'Capture on d4 to clear b6–d4.'],
          [
            'c3 piyonu d4’e geldi. b4 sürüldüğü için b2’de artık ikinci bir hedef yok.',
            'The c3 pawn lands on d4. Since b4 was played there is no longer a second target on b2.',
          ],
          [
            'İki at ve vezir d4’te buluşuyor. Beyazın alabileceği savunma önlemlerini say.',
            'Both knights and the queen converge on d4. Count the ways White can defend it.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['İleri sürüş · a3’ün haberi', 'Advance · What a3 announces'],
    question: [
      'a3 sana saldırmıyor. Beyaz bir sonraki hamlede b4 sürerse vezirin b6’dan d4’e nasıl bakacak?',
      'a3 attacks nothing of yours. If White plays b4 next, what will your queen see along b6–d4?',
    ],
    principle: [
      'c5 piyonu d4’e baskı yaparken vezirinin önünü de kapatır. c4’e ilerlemek veya d4’te değişmek aynı çaprazı açar ama piyona başka işler verir.',
      'The c5 pawn attacks d4 but also screens your queen. Advancing to c4 and exchanging on d4 both clear the diagonal yet give the pawn different jobs.',
    ],
  },
  {
    id: 'fr_steinitz',
    setup: 'e4 e6 d4 d5 Nc3 Nf6 e5',
    lines: [
      {
        moves: 'Nfd7 f4 c5 Nf3 Nc6',
        verdict: 'main',
        label: ['Zinciri koru', 'Preserve the chain'],
        notes: [
          [
            'At d7’den e5’i hedefliyor. Geri çekildin ama teması kaybetmedin.',
            'The knight eyes e5 from d7. You retreated without losing contact.',
          ],
          [
            'Beyaz e5’e ikinci piyon desteğini verdi. Şimdi d4’e yönel.',
            'White gives e5 a second pawn defender. Switch your attention to d4.',
          ],
          [
            'c5’e atın da destek veriyor. d4 değişilirse e5 bir dayanağını kaybeder.',
            'Your knight also guards c5. Trading on d4 would remove a support of e5.',
          ],
          [
            'At d4 ve e5’i birlikte savundu. İki hedefe de bakan ikinci atını bul.',
            'The knight defends both d4 and e5. Find your second knight move that targets both.',
          ],
          [
            'İki at da e5’e bakıyor, c6 atı ayrıca d4’e saldırıyor. Rakibin zinciri güçlü ama hareketsiz değil.',
            'Both knights attack e5, and the c6 knight attacks d4 too. Keep checking whether White can advance the chain.',
          ],
        ],
      },
      {
        moves: 'Ne4 Nxe4 dxe4',
        verdict: 'alternative',
        label: ['İleri sıçra', 'Jump forward'],
        notes: [
          [
            'Atı d5 piyonunun koruduğu e4’e koy. c3 atına değişim teklif ettin.',
            'Jump onto e4, guarded by your d5 pawn. You offer the c3 knight an exchange.',
          ],
          [
            'Beyaz merkeze giren atı aldı. c3 boşaldı.',
            'White takes the intruding knight. The c3 square clears.',
          ],
          [
            'd5 piyonun e4’e geldi. e4’teki siyah piyonla e5’teki beyaz piyon birbirini durduruyor. f3 ve d3’ü sen tutuyorsun.',
            'Your d-pawn lands on e4 facing White’s e5 pawn. It takes d3 and f3 away from White’s pieces.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
    group: 'course_french',
    title: ['Steinitz · At kaçarken ne kazanır?', 'Steinitz · What can a retreat achieve?'],
    question: [
      'e5 atını kovdu. Atı geriye alırken e5’e yeniden saldırabilir misin? İleriye gidersen hangi piyonla geri alırsın?',
      'e5 attacks your knight. Can you retreat while attacking e5 again? If you go forward, which pawn can recapture?',
    ],
    principle: [
      'Atın gerilemesi otomatik olarak zaman kaybı değildir. d7’den e5’e bakar, c5 kırışını destekler. e4’te değişilirse d5 piyonunun yönü değişir.',
      'A retreat need not lose time. From d7 the knight eyes e5 and supports the c5 break. An exchange on e4 redirects the d5 pawn.',
    ],
  },
  {
    id: 'fr_ruby',
    setup: 'e4 e6 d4 d5 Nc3 dxe4 Nxe4',
    lines: [
      {
        moves: 'Nd7 Nf3 Ngf6 Nxf6+ Nxf6',
        verdict: 'main',
        label: ['Atlar yardımlaşsın', 'Coordinate knights'],
        notes: [
          [
            'b8 atıyla f6’yı koru. g8 atını oraya çıkarıp değişime hazırlanıyorsun.',
            'Cover f6 with the b8 knight. The other knight can then offer a trade there.',
          ],
          [
            'Beyaz ikinci atını oyuna soktu. Hedefin hâlâ e4 atı.',
            'White brings the second knight out. Your target is still the e4 knight.',
          ],
          [
            'e4’e saldır. Atın alınırsa d7 atı geri alabilir.',
            'Attack e4. If your knight is taken, the d7 knight can recapture.',
          ],
          [
            'Beyaz şah çekerek atları azalttı. Vezirle de alabilirsin. Hangi taşın gelişime ihtiyacı var?',
            'White trades with check. The queen could recapture too. Which piece needs a better square?',
          ],
          [
            'Atı f6’ya yerleştirip d7’yi filine bıraktın.',
            'Centralise the knight on f6 and return d7 to the bishop.',
          ],
        ],
      },
      {
        moves: 'Bd7 Nf3 Bc6',
        verdict: 'alternative',
        label: ['Fil önce çıksın', 'Bishop first'],
        notes: [
          [
            'c8 filini d7’ye al. Boşalan d5, c6’dan e4’e uzanan çaprazın parçasıdır.',
            'Bring the bishop to d7. The vacated d5 square lies on the c6–e4 diagonal.',
          ],
          [
            'Beyaz atını geliştirdi. e4 atının geri gidebileceği karelere bak.',
            'White develops. Note the retreat squares of the e4 knight.',
          ],
          [
            'Fil e4’e tempo ile saldırıyor. c6 karesini kullandığın için b8 atı artık d7’ye yönelebilir.',
            'The bishop gains time on e4. With c6 occupied your b8 knight can head to d7.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['Rubinstein · c8 filine yol bul', 'Rubinstein · Find a route for the c8 bishop'],
    question: [
      'd5’teki piyonun gitti ama e6 hâlâ filini kapatıyor. d7 karesini ata verirsen fil hangi yolu kaybeder?',
      'Your d5 pawn is gone but e6 still blocks the bishop. Which route would it lose if you gave d7 to the knight?',
    ],
    principle: [
      'd7’ye ilk gelen taş diğerinin planını belirler. At gelirse f6’da değişime, fil gelirse c6’dan e4’e baskıya hazırlan.',
      'The first piece on d7 sets the other’s agenda. A knight prepares a trade on f6. A bishop can pressure e4 from c6.',
    ],
  },
  {
    id: 'fr_win',
    setup: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3',
    lines: [
      {
        moves: 'Bxc3+ bxc3 Ne7',
        verdict: 'main',
        label: ['Çift piyon oluştur', 'Double the pawns'],
        notes: [
          [
            'Atı şah çekerek al. Artık e4’te at baskısı yok.',
            'Take the knight with check and remove its control of e4.',
          ],
          [
            'Beyazın c2 ve c3 piyonları aynı hatta. c3’teki piyon d4’ü koruyor.',
            'White has pawns on c2 and c3. The c3 pawn still guards d4.',
          ],
          [
            'g8 atını e7’ye çıkar. İleride f5’ten d4’e baskı yapabilir. g7’ye vezir saldırısına dikkat.',
            'Develop the g8 knight to e7. It may hit d4 from f5. Watch for a queen attack on g7.',
          ],
        ],
      },
      {
        moves: 'Ba5 b4 cxd4',
        verdict: 'alternative',
        label: ['Açmazı uzat', 'Extend the pin'],
        notes: [
          [
            'a5–b4–c3–d2–e1 hattını izle. At hâlâ şahın önünde.',
            'Trace a5–b4–c3–d2–e1. The knight still shields the king.',
          ],
          [
            'Beyaz piyonunu araya sürüp filine saldırdı. Bu anda c3 atı serbest kaldı.',
            'White interposes a pawn and attacks the bishop. The c3 knight is now free.',
          ],
          [
            'Fili kaçırmadan d4’te alarak c3 atına saldırdın. bxa5 gelirse ...dxc3 olasılığını hesapla.',
            'Capture on d4 to attack c3 before moving your bishop. Calculate ...dxc3 if White plays bxa5.',
          ],
        ],
        marks: {
          '0': '!?',
          '2': '!',
        },
      },
    ],
    group: 'course_french',
    title: ['Winawer · Fil a3 sürüşünden sonra ne yapmalı?', 'Winawer · The bishop faces a3'],
    question: [
      'Beyaz a3 ile filine saldırdı. c3’te değişirsen beyaz piyonlar nasıl dizilir? a5’e gidersen açmaz kalır mı?',
      'White attacks your bishop with a3. What happens to the pawns after a trade on c3? Would the pin survive on a5?',
    ],
    principle: [
      'Açmazı korumanın bedeli, b4 ile bir kez daha kovulabilmektir. c3’te değişmek ise fil çiftini rakibe bırakır. Önce hangi karşı oyunun mümkün olduğunu hesapla.',
      'Keeping the pin allows White to chase you again with b4. Trading on c3 concedes the bishop pair. Calculate the counterplay before deciding.',
    ],
  },
  {
    id: 'fr_isolated',
    setup: 'e4 e6 d4 d5 Nd2 c5 exd5',
    lines: [
      {
        moves: 'exd5 Ngf3 Nc6 Bb5 Bd6',
        verdict: 'main',
        label: ['Piyonla al', 'Take with the pawn'],
        notes: [
          [
            'Piyonu d5’e taşıdın. c5 değişilirse bu piyonun yanında destek verecek bir piyon kalmaz.',
            'Your pawn reaches d5. If c5 is exchanged there will be no neighbouring pawn to support it.',
          ],
          [
            'Beyaz d4’e at desteği ekledi. d2 atı yerinde kaldı.',
            'White adds knight support to d4 and leaves the d2 knight in place.',
          ],
          [
            'Atla d4’e tekrar saldır. b5’ten fil gelirse şahın arkada kalacak.',
            'Attack d4 again with the knight. A bishop on b5 could pin it to your king.',
          ],
          [
            'Fil c6 atını şaha bağladı. Bu at d4’te hemen alamaz.',
            'The bishop pins c6 to the king. This knight cannot capture on d4 now.',
          ],
          [
            'f8’i boşaltıp h2’ye baktın. Kısa rok yapınca c6 atın da açmazdan kurtulur.',
            'Vacate f8 and aim at h2. Castling short would also unpin the c6 knight.',
          ],
        ],
      },
      {
        moves: 'Qxd5 Ngf3 cxd4 Bc4 Qd6',
        verdict: 'alternative',
        label: ['Vezirle al', 'Take with the queen'],
        notes: [
          [
            'Vezir d5’e çıktı. Beyazın b1 atı zaten d2’ye gittiği için doğrudan Nc3 yok.',
            'The queen comes out. White’s b1 knight already moved to d2 so there is no immediate Nc3.',
          ],
          [
            'Beyaz d4’ü korurken f1 filini c4’e hazırlıyor.',
            'White reinforces d4 and prepares to bring the f1 bishop to c4.',
          ],
          [
            'd4’te alarak ileride atların hangi karelere yerleşeceğini değiştiriyorsun.',
            'Trade on d4 to change the squares available to the knights.',
          ],
          [
            'Fil gelişirken vezirine saldırdı. Tempo kaybı bu.',
            'The bishop develops with an attack on your queen. That is the tempo cost.',
          ],
          [
            'Veziri çek. Beyazın gelişmiş taşlarını seninkilerle karşılaştır.',
            'Withdraw the queen. Compare White’s developed pieces with yours.',
          ],
        ],
        marks: {
          '3': '!',
        },
      },
    ],
    group: 'course_french',
    title: ['Açık Tarrasch · d5’te kim alır?', 'Open Tarrasch · Who takes on d5?'],
    question: [
      'Beyazın d2 atı c3’ü boş bırakıyor. Vezirle alsan b1 atı artık Nc3 ile vezirini kovabilir mi? Hangi fil kovabilir?',
      'White’s queen knight has gone to d2. Could it still develop from b1 to c3 against your queen? Which bishop could chase her?',
    ],
    principle: [
      'Vezirle geri alış izole piyondan kaçınabilir. Fakat d5’te duran vezir rakibin taş geliştirirken hedef alabileceği bir taştır.',
      'Recapturing with the queen can avoid an isolated pawn. But a queen on d5 may give White a target for developing moves.',
    ],
  },
  {
    id: 'fr_break',
    setup: 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2',
    lines: [
      {
        moves: 'f6 exf6 Nxf6',
        verdict: 'main',
        label: ['Uca vur', 'Attack the tip'],
        notes: [
          [
            'e5’i sorgularken f7’yi boşalttın. Bu yüzden her şah çekişini yeniden say.',
            'Challenge e5 and vacate f7. Recount all possible checks.',
          ],
          [
            'Beyaz ileri piyonunu değişti. e5’teki engel kalktı.',
            'White exchanges the advanced pawn and clears e5.',
          ],
          [
            'd7 atını f6’ya getirdin. h5’i kontrol ederken d7’yi filin için açtın.',
            'Bring the d7 knight to f6. It guards h5 and frees d7 for your bishop.',
          ],
        ],
      },
      {
        moves: 'Qb6 Nf3 cxd4',
        verdict: 'alternative',
        label: ['Tabanda baskı kur', 'Pressure the base'],
        notes: [
          [
            'Vezir b2’ye bakar. c5’teki piyonun d4 ile değişilirse ikinci çapraz da işler.',
            'The queen eyes b2. Trading your c5 pawn on d4 would open the second diagonal.',
          ],
          [
            'd2 atı f3’ten hem e5 hem d4’ü koruyor. Beyazın öteki atı e2’de kaldı.',
            'The d2 knight now guards both e5 and d4 from f3. The other knight stays on e2.',
          ],
          [
            'c5’i boşalt. Beyaz c piyonuyla geri alırsa vezirin ve c6 atının d4’ü nasıl hedeflediğine bak.',
            'Clear c5. If White recaptures with the c-pawn, see how the queen and c6 knight both hit d4.',
          ],
        ],
      },
    ],
    group: 'course_french',
    title: ['f6 kırışı · Taban mı uç mu?', 'The f6 break · Base or tip?'],
    question: [
      'c5’ten d4’e zaten baskı var. Beyaz c3 ile d4’ü tuttu. Bu kez e5’e hangi piyonla saldırabilirsin?',
      'Your c5 pawn is already attacking d4, backed by c3. Which pawn can attack e5 now?',
    ],
    principle: [
      '...f6 sürmeden önce şahının e8–h5 çaprazını kontrol et. Beyaz f6’da alırsa f6’ya hangi taşla geri alacağını da hesapla.',
      'Before ...f6 inspect the e8–h5 diagonal to your king. Calculate which piece would reach f6 if White trades.',
    ],
  },
  {
    id: 'nj_open',
    setup: 'e4 c5 Nf3 d6 d4',
    lines: [
      {
        moves: 'cxd4 Nxd4 Nf6 Nc3 a6',
        verdict: 'main',
        label: ['Atla alırsa', 'Knight recapture'],
        notes: [
          [
            'c5’ten alıp Beyazın d piyonunu kaldır. d ve e piyonlarının ikisi de sende duruyor.',
            'Take from c5 and remove White’s d-pawn. You still have both central pawns.',
          ],
          [
            'At d4’e yerleşti. Beyazın e4 piyonunu hangi taş koruyor?',
            'The knight lands on d4. Which piece guards White’s e4 pawn?',
          ],
          [
            'Savunmasız e4’e gelişerek saldır. Beyazın cevabı d4 atına da destek verebilir mi?',
            'Develop with an attack on the undefended e4 pawn. Can White’s reply also reinforce d4?',
          ],
          [
            'c3 atı d4’ü tutmuyor ama e4’ü korudu ve b5’e de bakıyor. d4 atının da b5’e eriştiğini fark et.',
            'The c3 knight does not guard d4 but it supports e4 and eyes b5. The knight on d4 can also reach b5.',
          ],
          [
            'İki atın da b5’e girişine engel oldun. ...b5 sürüşüne de destek verdin. Najdorf’a geldik.',
            'Discourage both knights from jumping to b5 and support a possible ...b5. This is the Najdorf.',
          ],
        ],
      },
      {
        moves: 'cxd4 Qxd4 Nc6 Bb5 Bd7',
        verdict: 'alternative',
        label: ['Vezirle alırsa', 'Queen recapture'],
        notes: [
          [
            'Aynı değişimle başla. Geri alan taşın değerini aklında tut.',
            'Start with the same trade. Notice the value of the recapturing piece.',
          ],
          [
            'Vezir merkezde güçlü görünüyor. Onu bir gelişim hamlesiyle hedef al.',
            'The queen looks powerful in the centre. Target it with a developing move.',
          ],
          [
            'Atı çıkarıp vezire saldırıyorsun. Ancak rakip vezirini hemen kaçırmak zorunda mı?',
            'Attack the queen with a developing knight. Does White have to retreat immediately?',
          ],
          [
            'Fil atı şaha bağladı. Şimdi ...Nxd4 yasal değil.',
            'The bishop pins your knight to the king. ...Nxd4 is now illegal.',
          ],
          [
            'Araya fil koyarak açmazı kaldırdın. Vezir yine tehdit altında.',
            'Interpose a bishop to break the pin. The queen is attacked again.',
          ],
        ],
        marks: {
          '2': '!',
          '3': '!',
        },
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Açık Sicilya · c piyonunun görevi', 'Open Sicilian · The job of the c-pawn'],
    question: [
      'd4’ü alırsan bir kanat piyonunu hangi merkez piyonuyla değişirsin? Sonra atla ve vezirle geri alışları karşılaştır.',
      'Which central pawn can you trade your flank pawn for on d4? Compare the knight and queen recaptures.',
    ],
    principle: [
      '...cxd4 sonrasında c hattın yarı açıktır. Beyazın c2 piyonu hâlâ orada. Beyaz vezirle geri alırsa gelişirken vezire saldırma fırsatını ara.',
      'After ...cxd4 the c-file is half-open for you. White’s c2 pawn remains. If the queen recaptures, look for a developing move that attacks her.',
    ],
  },
  {
    id: 'nj_moscow',
    setup: 'e4 c5 Nf3 d6 Bb5+',
    lines: [
      {
        moves: 'Bd7 Bxd7+ Qxd7',
        verdict: 'main',
        label: ['Fille kapat', 'Block with the bishop'],
        notes: [
          [
            'Fil b5’e karşılık veriyor. Beyaz değişirse c8 filinin gelişim sorununu çözmüş olursun.',
            'Your bishop attacks b5. An exchange would solve the problem of developing the c8 bishop.',
          ],
          [
            'Beyaz şah çekerek aldı. Hem vezir hem b8 atı geri alabilir.',
            'White takes with check. Both queen and b8 knight can recapture.',
          ],
          [
            'Vezirle alarak b8 atına c6 seçeneğini sakladın. Beyaz c4 sürerse d5’e kurduğu baskıya bak.',
            'Taking with the queen keeps c6 available to your b8 knight. Watch White’s grip on d5 if c4 follows.',
          ],
        ],
      },
      {
        moves: 'Nd7 d4 Nf6',
        verdict: 'alternative',
        label: ['Atla kapat', 'Block with the knight'],
        notes: [
          [
            'Fil çiftini korudun ama d7 atı şaha bağlandı. c8 filin de arkasında kaldı.',
            'Keep both bishops at the cost of pinning the d7 knight and blocking the c8 bishop.',
          ],
          [
            'Beyaz d4’ü sürdü. d7 atının hâlâ hareket edemediğini hatırla.',
            'White plays d4. Remember that your d7 knight still cannot move.',
          ],
          [
            'g8 atın e4’e saldırıyor. d7’deki atı serbest bırakmak için ileride şahını çaprazdan çıkar.',
            'The g8 knight hits e4. Plan to move your king off the diagonal to free d7.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Moskova · Şahı hangi taş örter?', 'Moscow · Which piece blocks?'],
    question: [
      'Beyaz henüz d4 sürmeden şah çekti. b5’ten e8’e giden yol üzerinde hangi iki boş kare var?',
      'White checks before playing d4. Which two empty squares lie between b5 and e8?',
    ],
    principle: [
      'Açılışta şah çekilince önce araya taş koyarak gelişmeyi ara. d7’ye koyduğun taşın arkasında hangi taşın bekleyeceği de planı değiştirir.',
      'When checked in the opening, look for a developing block. Your choice on d7 determines which piece must wait behind it.',
    ],
  },
  {
    id: 'nj_smith',
    setup: 'e4 c5 d4 cxd4 c3',
    lines: [
      {
        moves: 'Nf6 e5 Nd5',
        verdict: 'main',
        label: ['Gambiti reddet', 'Decline'],
        notes: [
          [
            'e4’e saldırarak Beyazdan bir karar iste. d4’teki piyon bir hamle bekleyebilir.',
            'Attack e4 and ask White to decide. The pawn on d4 can wait a move.',
          ],
          [
            'Piyon atını kovdu. Hangi merkezi kareyi beyaz c piyonu henüz kontrol etmiyor?',
            'The pawn chases your knight. Which central square is outside the c-pawn’s reach?',
          ],
          [
            'At d5’e yerleşti. Beyaz cxd4 oynarsa c3’lü Sicilya’dan geçilebilecek konuma ulaşırsın.',
            'The knight settles on d5. White’s cxd4 would transpose to a position reachable from the c3 Sicilian.',
          ],
        ],
      },
      {
        moves: 'dxc3 Nxc3 Nc6',
        verdict: 'alternative',
        label: ['Kabul et', 'Accept'],
        notes: [
          [
            'İkinci piyonu al. Bundan sonraki hedefin, şahını zamanında merkezden çıkarmak.',
            'Accept the second pawn. Your next priority is getting the king out of the centre in time.',
          ],
          [
            'Beyaz piyonu geri alırken at geliştirdi. c ve d hatlarında artık beyaz piyon kalmadı.',
            'White develops while recapturing. No white pawns remain on the c- or d-files.',
          ],
          [
            'Atı oyuna sok. Beyazın Bc4 ile f7’ye bakmasını ve açık hatlara kale getirmesini bekle.',
            'Develop a knight. Expect Bc4 against f7 and rooks coming to the open lines.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Morra · Piyon mu gelişim mi?', 'Morra · Pawn or development?'],
    question: [
      'Beyaz c3’ü teklif etti. İkinci kez alırsan rakibin b1 atını hangi kareye getirirsin? Kabul etmeden e4’e nasıl saldırırsın?',
      'White offers c3. If you accept, where will the b1 knight land? How can you attack e4 without taking?',
    ],
    principle: [
      'Gambitte kazanacağın piyondan önce rakibin bedavaya geliştireceği taşları say. Kabul etmeyip ...Nf6 oynarsan Alapin’de tanıdığın bir dizilişe geçebilirsin.',
      'Before accepting a gambit, count the enemy pieces that can develop for free. Declining with ...Nf6 can lead to a familiar Alapin setup.',
    ],
  },
  {
    id: 'nj_smith_mate',
    setup: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3',
    lines: [
      {
        moves: 'Nd4 Nxd4 Qh2#',
        verdict: 'main',
        label: ['Savunucu giderse', 'If the defender leaves'],
        notes: [
          [
            'c6 atın d4’ten e2 vezirine saldırıyor. g4’teki atı yerinden oynatmadın.',
            'Your c6 knight attacks the queen on e2 from d4. The knight on g4 stays put.',
          ],
          [
            'Beyaz vezirini kurtardı ama f3’ü boşalttı. Artık h2’de kim alabilir?',
            'White saves the queen but clears f3. Who can capture on h2 now?',
          ],
          [
            'Vezir g1’deki şaha bitişik çaprazdan şah çekti. Araya taş girmez, g4 atı veziri korur. Mat.',
            'The queen checks from an adjacent diagonal. There is no block and the g4 knight protects the queen. Mate.',
          ],
        ],
        marks: {
          '0': '!',
          '1': '??',
        },
      },
      {
        moves: 'Nd4 hxg4 Nxe2+ Bxe2',
        verdict: 'alternative',
        label: ['Rakip matı önlerse', 'If White prevents mate'],
        notes: [
          [
            'Aynı sıçramayla iki tehdidi kur. Rakibin en inatçı cevabını hesapla.',
            'Create the same two threats. Calculate White’s most stubborn response.',
          ],
          [
            'Beyaz h2’yi koruyan f3 atına dokunmadan g4 atını aldı. Mat kalktı, veziri tehlikede.',
            'White removes the g4 knight without disturbing the f3 defender. No mate now, but the queen hangs.',
          ],
          [
            'Şah çekerek veziri aldın. Bu atı rakibin hangi taşı geri alabilir?',
            'Take the queen with check. Which white piece can recapture the knight?',
          ],
          [
            'c4 fili e2’ye döndü. İki at verip bir vezir aldın. İki dalın sonunda malzeme ve şah güvenliğini ayrı değerlendir.',
            'The c4 bishop returns to e2. You have traded two knights for a queen. Compare material and king safety separately in both lines.',
          ],
        ],
        marks: {
          '1': '!',
        },
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Sibirya tuzağı · h2’nin bekçisi', 'Siberian trap · The guard of h2'],
    question: [
      'Beyaz h3 ile atını kovuyor. Vezirin h2’ye gidebilse onu hangi beyaz taş alırdı? O taşı görevinden uzaklaştır.',
      'White attacks your knight with h3. Which white piece could take your queen on h2? Lure it away.',
    ],
    principle: [
      'c7–h2 çaprazını ve g4 atının h2 desteğini birlikte gör. f3 atı yerinde kaldığı sürece vezirin h2’de alınabilir. d4 hamlesi aynı anda vezire saldırır.',
      'Combine the c7–h2 diagonal with the g4 knight’s support of h2. While the knight remains on f3 it can capture your queen on h2. The jump to d4 also attacks the queen.',
    ],
  },
  {
    id: 'nj_be2',
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2',
    lines: [
      {
        moves: 'e5 Nb3 Be7 O-O Be6',
        verdict: 'main',
        label: ['Alan kazan', 'Gain space'],
        notes: [
          [
            'Atı tempoyla kov. d6 piyonunun e5’i tuttuğuna dikkat et.',
            'Attack the knight with tempo. Notice the d6 pawn supporting e5.',
          ],
          [
            'At b3’e çekildi. c3’teki diğer at d5’e girebilir.',
            'The knight retreats to b3. Its partner on c3 can enter d5.',
          ],
          [
            'f8 filini çıkarıp rok yolunu açtın. Beyazın şahını izle.',
            'Develop the bishop and clear the path to castling. Watch where White places the king.',
          ],
          [
            'Beyaz kısa rok yaptı. Şimdi d5’e bir savunucu daha getir.',
            'White castles short. Bring another defender to d5.',
          ],
          [
            'Filin d5’i f6 atıyla birlikte tutuyor. Beyaz birini değişirse öteki görevde kalır.',
            'The bishop joins the f6 knight in guarding d5. If White trades one, the other remains.',
          ],
        ],
      },
      {
        moves: 'e6 O-O Be7',
        verdict: 'alternative',
        label: ['Esnek kal', 'Stay flexible'],
        notes: [
          [
            'Bir kare sür ve d5’i tut. d6 ile e6 yan yana bir çift oluşturdu.',
            'Advance one square and cover d5. The d6 and e6 pawns now stand together.',
          ],
          [
            'Beyaz şahını merkezden çıkardı. d4 atı ise merkezde kaldı.',
            'White’s king leaves the centre but the d4 knight remains.',
          ],
          [
            'Bu dizilişte ...d5 kırışını hazırlayabilirsin. Önce Beyazın d5’te kaç kez alabileceğini hesapla.',
            'This structure can support a future ...d5 break. First count how many times White can capture on d5.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Opocensky · d5’in nöbeti', 'Opocensky · Guarding d5'],
    question: [
      'Fil e2’ye çıktı ve d5’i hedef almıyor. e piyonunu iki kare sürmek şimdi ne kazandırıyor? Geriye hangi zayıflık kalıyor?',
      'The bishop on e2 does not attack d5. What does a double e-pawn push buy now, and what weakness remains?',
    ],
    principle: [
      '...e5 alan kazandırır ama d5’i komşu piyonlarla koruyamazsın. ...e6 seçersen d5’i tutarsın ama d4 atını hemen kovamazsın.',
      '...e5 gains space but leaves d5 without pawn cover. ...e6 keeps control of d5 but does not drive away the d4 knight.',
    ],
  },
  {
    id: 'nj_bg5',
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5',
    lines: [
      {
        moves: 'e6 f4 Be7 Qf3 Qc7',
        verdict: 'main',
        label: ['Fil araya girsin', 'Interpose a bishop'],
        notes: [
          [
            'd5’i tut ama e7’yi boşalttığını fark et. At şimdi vezirine bağlı.',
            'Control d5 but notice the newly vacant e7 square. Your knight now shields your queen.',
          ],
          [
            'Beyaz e5 sürüşünü hazırladı. Atın veziri bırakarak kaçmasını istemiyorsun.',
            'White prepares e5. Your knight would prefer not to abandon the queen.',
          ],
          [
            'f6 atı oynadığında g5 filinin önünde artık başka bir fil var.',
            'If your knight moves, the g5 bishop will now face another bishop.',
          ],
          [
            'Vezir şah kanadına yöneldi ve uzun rok için d1’i boşalttı.',
            'The queen heads toward the kingside and leaves d1 clear for long castling.',
          ],
          [
            'Vezirin c hattına çıktı. c2’ye giden yolda hangi beyaz atın durduğunu bul.',
            'Your queen reaches the c-file. Which white knight stands between it and c2?',
          ],
        ],
      },
      {
        moves: 'Nbd7 Bc4 Qa5',
        verdict: 'alternative',
        label: ['Vezir yandan çıksın', 'Move the queen sideways'],
        notes: [
          [
            'b8 atı f6’yı koruyor. e7 piyonu henüz yerinde, g5 fili vezirine ulaşamıyor.',
            'The b8 knight guards f6. With e7 still occupied, the g5 bishop cannot reach the queen.',
          ],
          [
            'Beyazın fili f7’ye bakıyor. e6 ile yolu kesmeden önce c3 atının arkasını kontrol et.',
            'White aims at f7. Before blocking with ...e6 look behind the c3 knight.',
          ],
          [
            'Vezir c3 atını şaha bağladı. Beyaz d2’ye bir taş koyarak açmazı kaldırabilir.',
            'Pin the c3 knight to the king. White can break the pin by interposing on d2.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Bg5 · Açmaz ne zaman başlar?', 'Bg5 · When does the pin start?'],
    question: [
      'g5 filinden d8 vezirine giden yolu say. f6 atının arkasında şimdilik hangi piyon var?',
      'Trace the path from the g5 bishop to the queen on d8. Which pawn still stands behind the f6 knight?',
    ],
    principle: [
      '...e6 oynayınca f6 atı ile vezir arasındaki son perde kalkar. ...Be7 ile araya bir taş koymak ve ...Qa5 ile veziri kaçırmak iki farklı çözümdür.',
      'Playing ...e6 removes the last screen between knight and queen. Interposing ...Be7 and moving the queen to a5 are two ways to handle the pin.',
    ],
  },
  {
    id: 'nj_english_f3',
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be7 f3',
    lines: [
      {
        moves: 'Be6 Qd2 O-O',
        verdict: 'main',
        label: ['Önce merkez', 'Centre first'],
        notes: [
          [
            'Filini geliştirip d5’e ikinci bir savunucu ekle. Beyazın b3 atına giden çaprazı da gör.',
            'Develop the bishop and add a second defender to d5. Trace the diagonal toward the b3 knight as well.',
          ],
          [
            'Vezir d2’ye geldi. Beyaz artık uzun rok yapabilir ve Bh6 fikrini düşünebilir.',
            'The queen reaches d2. White is ready to castle long and may consider Bh6.',
          ],
          [
            'Şahın g8’de. Beyaz g4 sürerse senin b5 hamlene kaç tempo kaldığını hesapla.',
            'Your king is on g8. If White pushes g4, count how quickly you can advance ...b5.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'b5 Nd5 Nbd7 Nxe7 Qxe7',
        verdict: 'mistake',
        label: ['Acele sürüş', 'Premature push'],
        notes: [
          [
            'b4 ile atı kovmak istedin. At sen onu kovmadan nereye gidebilir?',
            'You intend to chase the knight with ...b4. Where can it go before you get the chance?',
          ],
          [
            'At e7 filine ve f6 atına saldırıyor. e6’da bir filin olsaydı şimdi bu atı alabilirdin.',
            'The knight attacks both the e7 bishop and the f6 knight. A bishop on e6 could have captured it now.',
          ],
          [
            'Atı f6’ya destek için çıkardın. Fakat e7’deki filin hâlâ hedef.',
            'You bring out the knight to support f6. Your e7 bishop remains a target.',
          ],
          [
            'Beyaz atını filinle değişti. Hangi tarafın iki fili kaldı?',
            'White trades the knight for a bishop. Who retains the bishop pair?',
          ],
          [
            'Vezirle geri aldın. Malzeme dengede fakat Beyaz iki filini de korudu.',
            'Recapture with the queen. Material is level but White has retained both bishops.',
          ],
        ],
        marks: {
          '0': '?!',
          '1': '!',
        },
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['İngiliz Saldırısı · İki kanadın yarışı', 'English Attack · A race on opposite wings'],
    question: [
      'Beyaz f3 ile e4’ü tuttu ve g4’e hazırlanıyor. ...b5 ile hemen yarışa girersen c3 atının hangi sıçraması can sıkabilir?',
      'White plays f3 to guard e4 and prepare g4. If you rush into ...b5, where can the c3 knight jump?',
    ],
    principle: [
      'Kanatlardan piyon sürmeden önce d5’i kontrol et. c8 filinin e6’dan d5’e bakması, c3 atının zaman kazanarak yerleşmesini zorlaştırır.',
      'Check d5 before advancing on either wing. A bishop on e6 makes it harder for the c3 knight to settle on d5 with tempo.',
    ],
  },
  {
    id: 'nj_yates',
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bd3',
    lines: [
      {
        moves: 'e5 Nde2 Be6',
        verdict: 'main',
        label: ['Atı geri gönder', 'Send the knight back'],
        notes: [
          [
            'Atı sürerek d4’ü boşalt. e5’teki piyonun d6 tarafından korunuyor.',
            'Drive the knight off d4. The pawn on d6 supports your advance.',
          ],
          [
            'd4 atı e2’ye gitti. c3 atı hâlâ d5’e sıçrayabilir.',
            'The d4 knight retreats to e2. The c3 knight still has access to d5.',
          ],
          [
            'Filin d5’i tutar. Beyaz e4 piyonunu değişmedikçe d3 filinin yolu kapalı.',
            'Your bishop covers d5. The bishop on d3 is blocked until White can trade off the e4 pawn.',
          ],
        ],
      },
      {
        moves: 'g6 O-O Bg7',
        verdict: 'alternative',
        label: ['Uzun çapraza çık', 'Take the long diagonal'],
        notes: [
          [
            'g7’yi f8 filine boşalt. d4 atına henüz saldırmadın.',
            'Clear g7 for the f8 bishop. You have not challenged the d4 knight yet.',
          ],
          [
            'Beyaz kısa rok yaptı. Merkezdeki atlara yer açılırsa c6 ve e6’yı izle.',
            'White castles short. Keep an eye on c6 and e6 as the central knights move.',
          ],
          [
            'Filin d4 atına bakabilmesi için önce f6 atının çekilmesi gerekir. O gerçekleşmeden fili saldırgan sayma.',
            'The f6 knight must move before the bishop can attack d4. Do not count the bishop as an attacker yet.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Yates · Fil d3’teyken', 'Yates · A bishop on d3'],
    question: [
      'd3 fili e4’ü koruyor ama d1 vezirinin d4’e giden yolunu da kapatıyor. Atı kovunca hangi taşın hareket alanı daralır?',
      'The bishop on d3 supports e4 but blocks the queen’s view of d4. Which piece loses scope when you chase the knight?',
    ],
    principle: [
      'Beyazın kendi taşlarının birbirini nasıl sınırladığını incele. d3 fili e4 piyonunun arkasında kalır. Senin g7 filin de f6 atının arkasında kalabilir.',
      'Notice how pieces get in each other’s way. The d3 bishop sits behind its own e4 pawn. Your g7 bishop can likewise be obstructed by your f6 knight.',
    ],
  },
  {
    id: 'nj_trick',
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6 Nb3',
    lines: [
      {
        moves: 'Be7 Qf3 Nbd7',
        verdict: 'main',
        label: ['Gelişime dön', 'Resume development'],
        notes: [
          [
            'f8’i boşaltıp f6 atını bir kez daha koru. Vezirin b6’da kaldı.',
            'Clear f8 and give the f6 knight another defender. Your queen stays on b6.',
          ],
          [
            'Beyazın veziri f3’ten şah kanadına bakıyor. e5 sürülürse f6’daki teması incele.',
            'The white queen looks down the f-file. Check the contact on f6 if e5 comes.',
          ],
          [
            'b8 atı e5’i tutup f6’yı da destekledi. c8 filinin henüz çıkamadığını unutma.',
            'The b8 knight covers e5 and supports f6. Remember your c8 bishop still needs a route out.',
          ],
        ],
      },
      {
        moves: 'Qe3+ Qe2 Qxe2+ Bxe2',
        verdict: 'alternative',
        label: ['Vezir değiş', 'Trade queens'],
        notes: [
          [
            'b6–c5–d4–e3 hattı at çekilince açıldı. e2 boş olduğundan şah çekiyorsun.',
            'The knight’s retreat cleared b6–c5–d4–e3. The check runs through the empty e2 square.',
          ],
          [
            'Beyaz araya vezirini koydu. Burada bir piyon değil, vezir değişimi kazanabilirsin.',
            'White blocks with the queen. What you can secure now is a queen exchange, not a pawn.',
          ],
          [
            'Şah çekerek vezirleri değiş. Beyazın hangi taşı gelişerek geri alacak?',
            'Exchange queens with check. Which white piece will develop by recapturing?',
          ],
          [
            'f1 fili geri aldı. Beyaz kısa rok için hazır. Vezir değişiminin rakibe verdiği gelişim temposunu hesaba kat.',
            'The f1 bishop recaptures. White can castle short. Factor in the developing move you gave White by trading.',
          ],
        ],
      },
    ],
    group: 'course_sicilian_najdorf',
    title: ['Zehirli piyon · Beyaz daveti reddediyor', 'Poisoned pawn · White declines'],
    question: [
      'Vezirin b6’dan b2’yi istiyor fakat at b3’e geldi. Yeni bir piyon kovalamadan önce e3’ten şah çekip çekemediğine bak.',
      'Your queen eyed b2 from b6 but a knight has arrived on b3. Before chasing another pawn check whether e3 is available with check.',
    ],
    principle: [
      'Rakibin planı değişince ilk tehdidine bağlanma. b3 atı b2’yi perdeledi. Ya gelişimini sürdür ya da e3’ten şahın gerçekten ne kazandırdığını hesapla.',
      'When the opponent changes the position, revisit your threat. The b3 knight screens b2. Develop or calculate what a check from e3 really achieves.',
    ],
  },
];
