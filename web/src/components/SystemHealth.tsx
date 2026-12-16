import { useEffect, useRef, useState } from 'react';
import { Activity, Archive, ShieldCheck, RotateCcw } from 'lucide-react';
import type { SystemAction, SystemResponse, SystemStatus } from '../../../shared/system';

type Props = {
  request: (cmd?: SystemAction) => Promise<SystemResponse>;
  revision: number;
};

const date = (time: number) => new Date(time).toLocaleString('tr-TR', {
  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
const size = (bytes: number) => (bytes / 1048576).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' MB';
const field = 'block w-full min-w-0 rounded-lg border border-cizgi bg-zemin p-2.5 text-sm mt-1';
const card = 'bg-yuzey-2 border border-cizgi rounded-xl p-3 sm:p-4 space-y-3';

export function SystemHealth({ request, revision }: Props) {
  const [data, setData] = useState<SystemStatus>();
  const [last, setLast] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState('');
  const [site, setSite] = useState(false);
  const [player, setPlayer] = useState('');
  const [live, setLive] = useState(true);
  const locked = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const active = data?.backups.some(b => !b.completed && !b.failed);

  async function run(cmd?: SystemAction) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    if (cmd) setNotice('');
    try {
      const response = await request(cmd);
      if (!response.ok || !response.system) {
        setError(response.error || 'Sistem bilgileri alınamadı.');
        return;
      }
      setData(response.system);
      setError('');
      setLast(Date.now());
      if (cmd?.action === 'backup') setNotice('Yedekleme başlatıldı.');
      if (cmd?.action === 'restore') {
        setNotice('Geri yükleme tamamlandı. İşlem denetim kaydına eklendi.');
        setSelected('');
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    void run();
  }, [revision, request]);

  useEffect(() => {
    if (!live && !active) return;
    const refresh = () => { if (!document.hidden) void run(); };
    const timer = window.setInterval(refresh, active ? 5000 : 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active, live, request]);

  const snapshot = data?.backups.find(b => b.id === selected && b.completed);
  const sample = data?.sample;
  const stats = data?.stats;
  return <div className="space-y-4 text-xs">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div>
        <h3 className="font-bold text-base flex items-center gap-2"><Activity className="w-5 text-ana"/> Sistem sağlığı</h3>
        <p className="text-metin-soluk mt-1">CloudChess 5.0.0 · {last ? 'Son ölçüm ' + date(last) : 'Ölçüm bekleniyor'}</p>
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={live} onChange={e => setLive(e.target.checked)}/> 30 sn’de bir yenile
      </label>
    </div>
    {error && <p role="alert" className="text-tehlike">{error}</p>}
    {notice && <p role="status" className="text-ana">{notice}</p>}
    {data && sample && stats && <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          ['Çevrimiçi oyuncu', stats.onlineUsers], ['Aktif oda', stats.activeRoomsCount],
          ['Lobi bağlantısı', data.sockets], ['Eşleşme sırası', stats.queueCount],
          ['API isteği', sample.calls], ['Ortalama yanıt', sample.calls ? Math.round(sample.elapsed / sample.calls) + ' ms' : '—'],
          ['Sunucu hatası', sample.calls ? (sample.errors * 100 / sample.calls).toFixed(1) + '%' : '—'],
          ['Hız sınırına takılan', sample.limited],
        ].map(([label,value]) => <div key={label} className="bg-yuzey-2 border border-cizgi rounded-xl p-3">
          <div className="text-metin-soluk">{label}</div><div className="text-xl font-bold tabular-nums mt-1">{value}</div>
        </div>)}
      </div>
      <p className="text-metin-soluk leading-relaxed">
        API ölçümleri {date(sample.since)} itibarıyla bu Worker örneğine ait.
        Lobi {date(data.hubSince)} itibarıyla {data.disconnects} bağlantı kapanışı kaydetti. Normal çıkışlar dahildir.
        {' '}<a className="text-ana underline" href="https://dash.cloudflare.com/" target="_blank" rel="noreferrer">Hesap kotasını Cloudflare’da incele</a>
      </p>
      <div className={card}>
        <h4 className="font-bold text-sm">İlk içerik süresi</h4>
        <div className="grid grid-cols-2 gap-3">
          {(['mobile','desktop'] as const).map(key => {
            const {total,count} = data.paint[key];
            return <div key={key}>
              <span className="text-metin-soluk">{key === 'mobile' ? 'Mobil' : 'Masaüstü'} · {count} ölçüm</span>
              <div className="font-bold text-lg">{count ? Math.round(total / count) + ' ms' : '—'}</div>
            </div>;
          })}
        </div>
        <p className="text-metin-soluk">Lobiye bağlanan tarayıcılarda ortalama ilk içerik çizimi (FCP). Ekran genişliği 768 pikselin altındaysa mobil sayılır.</p>
      </div>
      <div className={card}>
        <h4 className="flex items-center gap-2 font-bold text-sm"><ShieldCheck className="w-4 text-ana"/> Altyapı</h4>
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
          {[
            ['Lobi veritabanı', size(data.storageBytes)], ['Yedek deposu', size(data.vaultBytes)],
            ['Turnstile sunucu anahtarı', data.turnstile ? 'Tanımlı' : 'Eksik'],
            ['Web Push anahtarları', data.push ? 'Tanımlı' : 'Eksik'],
            ['Bakım modu', stats.maintenanceActive ? 'Açık' : 'Kapalı'], ['Kayıtlı hesap', stats.totalUsers],
          ].map(([label,value]) => <div className="flex justify-between gap-2" key={label}>
            <span className="text-metin-soluk">{label}</span><b className={value === 'Eksik' ? 'text-safran' : ''}>{value}</b>
          </div>)}
        </div>
      </div>
      <div className={card}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="flex gap-2 items-center font-bold text-sm"><Archive className="w-4 text-ana"/> Otomatik yedekler</h4>
          <button type="button" className="btn-tok btn-tok-ana disabled:opacity-50" disabled={busy || active}
            onClick={() => void run({action:'backup'})}>{active ? 'Yedekleniyor…' : 'Şimdi yedekle'}</button>
        </div>
        <p className="text-metin-soluk leading-relaxed">Her gün 06.00’da (Türkiye saati) çalışır. Son 7 günlük ve 2 manuel yedek saklanır.
          Manuel yedekler arasında en az 15 dakika gerekir. Parolalar, oturumlar ve maç kayıtları kapsam dışıdır.</p>
        {!data.backups.length && <p>Henüz yedek yok. İlk yedeği şimdi oluşturabilirsiniz.</p>}
        {data.backups.map(b => <div key={b.id} className="flex items-center flex-wrap justify-between gap-2 border-t border-cizgi pt-3">
          <div><b>{date(b.started)}</b>
            <div className="text-metin-soluk mt-1">{b.automatic ? 'Günlük' : 'Manuel'} · {b.players} oyuncu · {b.completed ? 'Tamamlandı' : b.failed ? 'Başarısız' : 'Sürüyor'}</div>
          </div>
          {b.completed && <button type="button" className="flex gap-1 items-center rounded-lg border border-cizgi p-2 hover:text-ana"
            onClick={() => {setSelected(b.id); setSite(false); setPlayer(''); setNotice(''); setTimeout(() => form.current?.scrollIntoView({block:'nearest'}), 0);}}>
            <RotateCcw className="w-3.5"/> Geri yükle
          </button>}
        </div>)}
        {snapshot && <form ref={form} key={snapshot.id} className="border border-safran rounded-xl p-3 space-y-3" onSubmit={e => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem('confirmation') as HTMLInputElement;
          const confirmation = input.value;
          input.value = '';
          void run({action:'restore', id:snapshot.id, player:site ? 'site' : player.trim(), confirmation});
        }}>
          <b>{date(snapshot.started)} yedeğinden geri yükle</b>
          <label className="block">Kapsam
            <select className={field} value={site ? 'site' : 'player'} onChange={e => setSite(e.target.value === 'site')}>
              <option value="player">Tek oyuncu</option><option value="site">Site ayarları</option>
            </select>
          </label>
          {!site && <label className="block">Kullanıcılar sekmesindeki oyuncu ID’si
            <input required value={player} onChange={e => setPlayer(e.target.value)} className={field} maxLength={80}/>
          </label>}
          <p className="text-safran">{site ? 'Google istemci kimliği, bakım modu ve diğer site ayarları değişecek.' :
            'Oyuncunun puanı, puan geçmişi, istatistikleri ve kariyeri yedekteki değerlerle değişecek. Hesap yetkileri korunacak.'}</p>
          <label className="block">Yönetici kodunu tekrar gir
            <input key={String(site)} required type="password" name="confirmation" autoComplete="off" maxLength={128} className={field}/>
          </label>
          <div className="flex justify-end gap-2 flex-wrap">
            <button type="button" className="p-2" onClick={() => setSelected('')}>Vazgeç</button>
            <button disabled={busy || (!site && (!player.trim() || player.trim() === 'site'))}
              className="bg-tehlike text-white font-bold p-2 rounded-lg disabled:opacity-50">Onayla ve geri yükle</button>
          </div>
        </form>}
      </div>
    </>}
  </div>;
}
