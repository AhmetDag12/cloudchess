import {Chess, type Move, type PieceSymbol, type Square} from 'chess.js';

const center:Square[]=['d4','e4','d5','e5'];
const step=(square:Square,x:number,y:number):Square|undefined=>{
  const file=square.charCodeAt(0)+x,rank=Number(square[1])+y;
  if (file>=97 && file<=104 && rank>=1 && rank<=8) return (String.fromCharCode(file)+rank) as Square;
};

// The first occupied square must shield the king from the newly placed slider.
function pinTarget(board:Chess,m:Move,king:Square) {
  const x=king.charCodeAt(0)-m.to.charCodeAt(0),y=Number(king[1])-Number(m.to[1]);
  if (!(Math.abs(x)===Math.abs(y)?'bq':!x||!y?'rq':'').includes(m.piece)) return;
  let shield:Square|undefined;
  for(let i=1;i<Math.max(Math.abs(x),Math.abs(y));i++){
    const s=step(m.to,i*Math.sign(x),i*Math.sign(y))!;
    const p=board.get(s);
    if(!p) continue;
    if(shield || p.color===m.color) return;
    shield=s;
  }
  return shield;
}

export function strategyNote(board:Chess,m:Move,king:Square,en:boolean,name:(p:PieceSymbol)=>string) {
  const {piece,color,to,from,captured}=m;
  const say=(tr:string,eng:string)=>en?eng:tr;
  const pieces=board.board().flat();
  const own=pieces.filter(p=>p!==null && p.color===color);
  const pawns=own.filter(p=>p?.type==='p');
  const enemy=board.turn();
  const advance=color==='w'?1:-1;
  const home=color==='w'?'1':'8';
  const forward=color==='w'?Number(to[1]):9-Number(to[1]);
  const targets=(square:Square)=>board.attackers(square,color).includes(to);
  // Geometric attacks alone can include pinned attackers. Verify the actual reply.
  if ('nbqr'.includes(piece) && board.isAttacked(to,enemy) && !board.isAttacked(to,color)) {
    for (const square of board.attackers(to,enemy)) {
      const reply=board.moves({square,verbose:true}).find(r=>r.to===to);
      if (!reply) continue;
      const next=new Chess(reply.after);
      if(next.moves({verbose:true}).some(r=>r.to===to)) continue;
      return say(
        `${to} karesindeki ${name(piece)} korumasız. Rakip ${reply.san} oynarsa aynı karede hemen geri alamazsın. Bu bir fedaysa karşılığında hangi zorlayıcı hamlen var?`,
        `The ${name(piece)} on ${to} is undefended. After ${reply.san} there is no immediate recapture on that square. If this is a sacrifice, what forcing move do you have in return?`);
    }
  }
  if(piece==='k' && pieces.every(p=>!p || p.type==='k'||p.type==='p')) {
    const dx=king.charCodeAt(0)-to.charCodeAt(0), dy=Number(king[1])-Number(to[1]);
    if((!dx && Math.abs(dy)===2)||(!dy && Math.abs(dx)===2)) {
      const gap=step(to,dx/2,dy/2)!;
      if(!board.get(gap)) return say(
        `Yakın opozisyon. ${to} ve ${king} şahlarının arasında yalnızca ${gap} var. Sıra rakipte. Piyon sürerek bekleyebilir mi, yoksa şahıyla yol vermek zorunda mı?`,
        `Direct opposition. Only ${gap} separates the kings on ${to} and ${king}. Can the opponent wait with a pawn move or must the king give way?`);
    }
  }
  const pin=pinTarget(board,m,king);
  if(pin) return say(
    `Açmaz. ${to} karesindeki ${name(piece)}, ${pin} ile ${king} karelerini aynı hatta tutuyor. ${pin} üzerindeki taş bu hattı terk ederse kendi şahını açıkta bırakır.`,
    `Pin. The ${name(piece)} on ${to} lines up ${pin} with the king on ${king}. The piece on ${pin} cannot leave that line without exposing its king.`);
  const attacked=pieces.filter(p=>p!==null && p.color===enemy && targets(p.square));
  const minor=attacked.find(p=>p?.type==='b'||p?.type==='n');
  const rook=attacked.find(p=>p?.type==='r');
  if(rook && 'pnb'.includes(piece)) return say(
    `${to} karesindeki ${name(piece)} kaleye saldırdı. Kaleyi ${rook.square} karesinden kaçırmadan önce saldıran taşı almanın mümkün olup olmadığına bak.`,
    `The ${name(piece)} on ${to} attacks the rook on ${rook.square}. Before retreating, check whether the attacker can be taken.`);
  if (minor && piece==='p') return say(
    `Piyon sürüşü ${minor.square} karesindeki taşı hedef aldı. Rakip bu taşı kurtarırken ${to} piyonuna karşı bir tehdit yaratabilir mi?`,
    `The pawn push attacks the ${name(minor.type)} on ${minor.square}. Can it move with a counterthreat against the pawn on ${to}?`);
  if (piece==='p') {
    const doubled=pawns.find(p=>p && p.square!==to && p.square[0]===to[0]);
    const isolated=!pawns.some(p=>p && Math.abs(p.square.charCodeAt(0)-to.charCodeAt(0))===1);
    if (doubled && captured) return say(
      `Aynı hatta iki piyon var. ${to} ve ${doubled.square} birbirini koruyamaz. ${from[0]} hattındaki piyonun ayrılması kaleye alan açtı mı?`,
      `The pawns on ${to} and ${doubled.square} are doubled and cannot protect each other. Did leaving the ${from[0]}-file give a rook more space?`);
    if (isolated && (captured || center.includes(to))) return say(
      `${to} piyonu izole. Komşu hatlarda onu savunabilecek dost piyon kalmadı. İlerleyerek değişim zorlayabilir mi, yoksa taş desteğine mi ihtiyaç duyuyor?`,
      `The pawn on ${to} is isolated. No friendly pawn on a neighboring file can defend it. Can it advance to force a trade or will it need piece support?`);
    const lever=attacked.find(p=>p?.type==='p');
    if(lever) return say(
      `Piyonlar temas etti. ${to} piyonu ${lever.square} piyonuna saldırıyor. Değişim olursa hangi hattın açılacağını ve hangi taşın geri alacağını hesapla.`,
      `Pawn tension. The pawn on ${to} attacks the pawn on ${lever.square}. If they trade, which file opens and which piece recaptures?`);
    const block=step(to,0,advance);
    if(block && board.get(block)?.type==='p' && board.get(block)?.color===enemy) return say(
      `${to} ve ${block} piyonları birbirini durduruyor. Bu kilidi açmak için yandaki bir piyonla rakip zincire saldırabileceğin bir kare ara.`,
      `The pawns on ${to} and ${block} block each other. Look for a neighboring pawn that could challenge the opposing chain.`);
    const link=pawns.find(p=>p && targets(p.square));
    if(link) return say(
      `${to} piyonu ${link.square} piyonunu destekliyor. Rakip öndeki piyonu alırsa arkadaki piyonla geri almanın merkezi nasıl değiştireceğine bak.`,
      `The pawn on ${to} supports the pawn on ${link.square}. If the front pawn falls, consider how a pawn recapture would reshape the center.`);
    const central=center.filter(targets);
    if(central.length) return say(
      `${to} piyonu merkezde ${central.join(' ve ')} ${central.length===1?'karesini':'karelerini'} kontrol ediyor. Bu sürüş rakibin merkez planını nasıl etkiler?`,
      `The pawn on ${to} controls ${central.join(' and ')} in the center. How does this change the opponent’s plans in the center?`);
    const bishop=board.get(((to[0]==='g'?'f':'c')+home) as Square);
    if(!captured && ['g','b'].includes(to[0]) && forward===3 && bishop?.type==='b' && bishop.color===color) return say(
      `Piyon ${to} karesine ilerleyerek fil için ${from} karesini boşalttı. Fil buradan uzun çapraz boyunca merkeze bakabilir.`,
      `The pawn stepped to ${to}, clearing ${from} for a bishop. From there the bishop can face the center along the long diagonal.`);
  }
  if (piece==='n' && forward>=5) {
    const support=pawns.find(p=>p && board.attackers(to,color).includes(p.square));
    const canChallenge=pieces.some(p=>p && p.type==='p' && p.color===enemy &&
      Math.abs(p.square.charCodeAt(0)-to.charCodeAt(0))===1 && (Number(p.square[1])-Number(to[1]))*advance>0);
    if(support && !canChallenge) return say(
      `İleri karakol. ${support.square} piyonu ${to} atını destekliyor. Komşu hatlarda bu atı sürerek kovabilecek bir rakip piyonu yok. Rakip hangi taşla değişim yapabilir?`,
      `Outpost. The pawn on ${support.square} supports the knight on ${to}. No enemy pawn on either adjacent file can advance to chase it away. Which piece could trade it off?`);
  }
  if (piece==='b' && forward===2 && ['b','g'].includes(to[0]) && from[1]===home) {
    const far=(to[0]==='g'?'a':'h')+(color==='w'?'8':'1');
    return say(`Fianşetto. Fil ${to} karesinden ${far} yönündeki uzun çapraza yerleşti. Bu çaprazı kapatan ilk taşı bul ve o taş yerinden ayrılırsa ne değişeceğine bak.`,
      `Fianchetto. The bishop on ${to} faces ${far} along the long diagonal. Find the first blocker and consider what changes if it moves.`);
  }
  if(piece==='r' && forward===7 && from[1]!==to[1]) return say(
    `Kale ${to} karesinden rakibin ikinci sırasına girdi. Yatayda ulaşabileceği piyonları ve rakip şahın çıkış karelerini kontrol et.`,
    `The rook on ${to} has reached the opponent’s second rank. Look along the rank for pawn targets and escape squares for the enemy king.`);
  if(piece==='r' && !pawns.some(p=>p?.square[0]===to[0])) {
    const target=attacked.find(p=>p?.type==='p' && p.square[0]===to[0]);
    if(target) return say(
      `Yarı açık hat. ${to} kalesi kendi piyonu tarafından engellenmeden ${target.square} piyonuna baskı yapıyor. Bu hedefe ikinci bir taş yöneltebilir misin?`,
      `Half-open file. The rook on ${to} bears down on the pawn on ${target.square} with no friendly pawn in the way. Can a second piece join the attack?`);
  }
  if (captured) {
    const reply=board.moves({verbose:true}).find(r=>r.to===to && r.isCapture());
    if(reply) return say(
      `${to} karesindeki ${name(captured)} alındı. Rakip ${reply.san} ile geri alabilir. Değişimden sonra ${from} karesinin boşalması hangi taşa alan açar?`,
      `The ${name(captured)} on ${to} was captured. One legal recapture is ${reply.san}. Which piece might benefit from the vacancy on ${from}?`);
  }
  if (piece!=='k' && !captured) {
    const protectedPiece=own.find(p=>p && 'qrbn'.includes(p.type) && targets(p.square) &&
      board.isAttacked(p.square,enemy) && board.attackers(p.square,color).length===1);
    if(protectedPiece) {
      const prior=new Chess(m.before);
      const square=protectedPiece.square;
      if(!prior.isAttacked(square,color) && prior.isAttacked(square,enemy)) return say(
        `${square} karesindeki ${name(protectedPiece.type)} saldırı altındaydı. ${to} karesine gelen ${name(piece)} artık onu koruyor. Bu savunucuyu başka bir görev için kullanmadan önce ${square} karesini tekrar kontrol et.`,
        `The ${name(protectedPiece.type)} on ${square} was under attack. The ${name(piece)} on ${to} now guards it. Check ${square} again before moving that defender away.`);
    }
  }
  if (minor && (piece==='b'||piece==='n')) return say(
    `${to} karesindeki ${name(piece)}, ${minor.square} karesindeki taşı hedef aldı. Değişim gerçekleşirse o taşın savunduğu kareleri kim koruyacak?`,
    `The ${name(piece)} on ${to} attacks the ${name(minor.type)} on ${minor.square}. If they trade, who will guard the squares that piece defended?`);
  if (piece==='n'||piece==='b') {
    const central=center.filter(targets);
    if(central.length) return say(
      `${to} karesindeki ${name(piece)} merkeze etki ediyor. ${central.join(' ve ')} üzerindeki baskı hangi piyon sürüşünü destekleyebilir?`,
      `The ${name(piece)} on ${to} influences the center. Which pawn push could its control of ${central.join(' and ')} support?`);
  }
  if (piece!=='k' && !captured) {
    const prior=new Chess(m.before);
    if (prior.isAttacked(from,enemy) && !board.isAttacked(to,enemy)) return say(
      `Güvenli geri çekilme. ${from} karesinde saldırı altında olan ${name(piece)} ${to} karesine çekilerek baskıdan çıktı. Şimdi hangi yeni kareleri veya taşları kontrol ettiğine bak.`,
      `Safe retreat. The ${name(piece)} left the attacked square ${from} for ${to}, where it is not attacked. Check which squares or pieces it now controls.`);
  }
  if (piece!=='r' && from[1]===home && to[1]!==home) {
    const backRooks=own.filter(p=>p && p.type==='r' && p.square[1]===home)
      .sort((a,b)=>a!.square.charCodeAt(0)-b!.square.charCodeAt(0));
    if (backRooks.length===2) {
      const f1=backRooks[0]!.square.charCodeAt(0), f2=backRooks[1]!.square.charCodeAt(0);
      let clear=true;
      for (let fc=f1+1;fc<f2;fc++) {
        if (board.get((String.fromCharCode(fc)+home) as Square)) { clear=false; break; }
      }
      if (clear) return say(
        `Kaleler bağlandı. ${to} hamlesiyle ${home}. sıradaki ${backRooks[0]!.square} ve ${backRooks[1]!.square} kaleleri artık birbirini koruyor.`,
        `Connected rooks. Moving to ${to} cleared the back rank so the rooks on ${backRooks[0]!.square} and ${backRooks[1]!.square} now defend each other.`);
    }
  }
  if (piece==='r' && (to[0]==='d'||to[0]==='e') && from[0]!==to[0]) return say(
    `Kale ${to} karesiyle merkez ${to[0]} hattına yöneldi. Bu hattın açılması veya desteklenmesi hangi merkez fikrini güçlendirir?`,
    `The rook moved to ${to} along the central ${to[0]}-file. Which central idea benefits if that file opens or needs support?`);
  if ((piece==='n'||piece==='b') && from[1]===home && to[1]!==home) return say(
    `Gelişim. ${name(piece).replace(/^./,c=>c.toUpperCase())} ${from} başlangıç karesinden ${to} karesine çıktı ve ${home}. sırayı rok ile kalelerin bağlantısı için boşalttı.`,
    `Development. The ${name(piece)} left its starting square ${from} for ${to}, helping clear the ${home}-rank for castling and connecting the rooks.`);
  if (piece==='p' && !captured && (to[0]==='a'||to[0]==='h') && forward===3) {
    const guarded=(to[0]==='a'?'b':'g')+(color==='w'?'4':'5');
    return say(
      `Kanat önlemi. ${to} piyonu rakip taşların ${guarded} karesini rahatça kullanmasını zorlaştırıyor. Kendi şah kanadı veya vezir kanadı planını zayıflatmadığından emin ol.`,
      `Flank prophylaxis. The pawn on ${to} restricts enemy pieces from using ${guarded}. Make sure this pawn push does not loosen your own wing unnecessarily.`);
  }
  if (piece==='q' && from[1]===home && to[1]!==home) return say(
    `Vezir ${from} başlangıç karesinden ${to} karesine gelişti ve ${home}. sırayı rahatlattı. Rakibin küçük taşlarla vezire tempo kazanıp kazanamayacağını kontrol et.`,
    `The queen stepped off ${from} to ${to}, easing the ${home}-rank. Check whether enemy minor pieces can harass the queen with tempo.`);
  if (piece==='p' && !captured && forward>=4) return say(
    `Alan kazanımı. ${to} piyon sürüşü rakip kampın yakınına doğru yer açıyor. İlerleyen piyonun arkasında zayıflayan kareler olup olmadığına bak.`,
    `Space gain. Advancing the pawn to ${to} claims territory toward the opponent’s camp. Check whether any squares left behind become targets.`);
  if (captured) return say(
    `${to} karesindeki ${name(captured)} alındı. Şu an ${to} üzerinde hemen geri alma yok; değişim sonrası yeni tehditleri ve açık hatları kontrol et.`,
    `The ${name(captured)} on ${to} was captured with no immediate recapture on ${to}. Check the resulting threats and newly opened lines.`);
  if (piece==='k' && from[1]===home && from[0]==='e' && Math.abs(to.charCodeAt(0)-from.charCodeAt(0))<=1) {
    const castleRights=m.before.split(' ')[2] ?? '';
    const hadRights=color==='w' ? /[KQ]/.test(castleRights) : /[kq]/.test(castleRights);
    if (hadRights) return say(
      `Şah ${from} başlangıç karesinden ${to} karesine çıktı ve rok hakkı kayboldu. Şahın etrafındaki piyon kalkanını ve açık hatları kontrol et.`,
      `The king left ${from} for ${to}, giving up castling rights. Check the pawn shield and open lines around the king.`);
    return say(
      `Şah ${from} karesinden ${to} karesine kaydı. Etrafındaki piyon kalkanını ve açık hatları kontrol et.`,
      `The king stepped from ${from} to ${to}. Check the pawn shield and open lines around the king.`);
  }
  if (piece==='k' && pieces.some(p=>p?.type==='q' && p.color===enemy)) return say(
    `Rakip vezir tahtadayken şah ${from} karesinden ${to} karesine geçti. ${to} çevresindeki açık hatları, çaprazları ve piyon örtüsünü kontrol et.`,
    `With the enemy queen on the board, the king moved from ${from} to ${to}. Check the open files, diagonals, and pawn cover around ${to}.`);
  if (piece==='r' && !pawns.some(p=>p?.square[0]===to[0])) {
    const hasEnemyPawn=pieces.some(p=>p?.type==='p' && p.color===enemy && p.square[0]===to[0]);
    if (!hasEnemyPawn) return say(
      `Kale ${to} karesiyle piyon bulunmayan açık ${to[0]} hattına geçti. Bu hattan rakip kampa sızma ve destek karelerini kontrol et.`,
      `The rook moved to ${to} on the open ${to[0]}-file with no pawns in the way. Look for entry squares toward the opponent’s camp.`);
    return say(
      `Kale ${to} karesiyle kendi piyonunun olmadığı yarı açık ${to[0]} hattına yerleşti. İleride rakip piyon üzerinde baskı oluşturabilir.`,
      `The rook moved to ${to} on the half-open ${to[0]}-file with no friendly pawn blocking it. Watch for future pressure along the file.`);
  }
  if (piece==='r' && from[1]===home && to[1]===home && from[0]!==to[0]) return say(
    `Kale ${home}. sırada ${to[0]} hattına geçti; bu hattın ileride açılmasına veya merkez desteğine hazırlık.`,
    `The rook shifted along the ${home}-rank to the ${to[0]}-file, preparing for the file to open or adding support behind it.`);
  if (piece==='n' && (to[0]==='a'||to[0]==='h')) return say(
    `Kenardaki at (${to}) merkezdekinden daha az kare kontrol eder. Hangi taktik hedef veya geri dönüş karesi için buraya gittiğini kontrol et.`,
    `A knight on the rim (${to}) controls fewer squares than in the center. Check which target or rerouting square justifies the trip.`);
  if (piece==='n' && center.includes(to)) return say(
    `At ${to} merkez karesine yerleşti. Rakip piyon veya taşların onu tempoyla kovup kovamayacağına bak.`,
    `The knight jumped to the central square ${to}. Check whether an enemy pawn or piece can drive it away with tempo.`);
  if (piece==='q' && to[1]===home) return say(
    `Vezir ${from} karesinden ${to} karesine ${home}. sıraya döndü. ${from} karesinin boşalmasıyla açılan hat veya çaprazı kontrol et.`,
    `The queen redeployed from ${from} to ${to} on the ${home}-rank. Check which file or diagonal opens with ${from} vacated.`);
  if (piece==='q') return say(
    `Vezir ${from} karesinden ${to} karesine geçti. ${to} üzerinden ulaştığı hatları ve küçük taşların tempo saldırısı riskini kontrol et.`,
    `The queen moved from ${from} to ${to}. Check the lines it reaches from ${to} and whether minor pieces can harass it with tempo.`);
  if (piece==='b' && to[1]===home) return say(
    `Fil ${from} karesinden ${to} karesine geri çekilerek yeniden konuşlandı. ${from} karesinde açılan çaprazı ve yeni görevini kontrol et.`,
    `The bishop retreated from ${from} to ${to} to redeploy. Check the diagonal cleared on ${from} and its new role.`);
  if (piece==='p' && !captured && ['b','g'].includes(to[0]) && forward===3) {
    const hole=((to[0]==='g'?'f':'c')+(color==='w'?'3':'6'));
    return say(
      `Piyon ${to} karesine ilerledi. Bu sürüş ${to} çaprazını değiştirirken ${hole} çevresindeki karelerin kontrolünü zayıflatıp zayıflatmadığına bak.`,
      `The pawn advanced to ${to}. Check whether stepping to ${to} loosens control around ${hole} while adjusting the flank pawn chain.`);
  }
  return null;
}
