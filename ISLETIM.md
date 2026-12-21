# CloudChess 5.5.0 işletim notları

## 5.5.0 repertuvar kapsamı

Rapor cihazdaki maçlardan ve mevcut repertuvardan hesaplanır. Kayıtlı yanıtlardan farklı bir hamle oynamak kapsam yüzdesini düşürmez. Repertuvar değiştiğinde geçmiş maçlar da güncel kayıtlarla karşılaştırılır. Rengi bilinen uygun bir maç yoksa rapor görünmez.

## 5.4.0 otomatik zorluk

Otomatik modda kullanıcı başına son 160 farklı bulmacanın kimliği, seçilen tema ve ilk deneme sonucu tarayıcıda tutulur. Hedef, bu geçmişte seçili temaya ait en yeni sekiz sonuçtan hesaplanır. Yedek birleştirmede cihazdaki sonuçlar önceliklidir. Bulmaca sayfası yeniden açıldığında varsayılan zorluk Orta olarak kalır.

## 5.4.0 bulmaca tekrarı

Tekrar listesi her kullanıcı ve misafir için ayrı tutulur. Yedek birleştirmede önce cihazdaki kayıtlar korunur, sonra yedekteki farklı bulmacalar 50 kayıt sınırına kadar eklenir. Başlangıç konumu ve devam hamleleri yüklenirken doğrulanır. Eski 5.1–5.3 yedeklerinde liste bulunmadığında cihazdaki liste korunur.

## 5.3.0 hata tekrarı

Tekrar takvimi tarayıcıda etkin kullanıcıya göre saklanır ve yerel yedeğe eklenir. En fazla 2000 konum tutulur. İpucusuz ilk denemede başarı için aralıklar 1, 3, 7, 14 ve 30 gündür. Erken çalışma süreyi uzatmaz. İpucu, yanlış deneme veya atlama sonrasında konum 10 dakika sonra yeniden çalışılabilir. Birleştirmede aynı konum için cihazdaki takvim korunur.

## 5.2.0 yerel verileri

Tarayıcı veritabanı 3. sürümde `studies` deposunu açar. Defter ilk açıldığında veya yedekleme sırasında eski defterler aktarılır. Tarayıcıdaki eski kopya ancak veritabanı işlemi tamamlandıktan sonra kaldırılır. Eski sekmeler yükseltmeyi engelliyorsa diğer sekmeleri kapatıp sayfayı yenileyin. Site verilerini silmeyin.

Önceki sürümlerin oluşturduğu yedeklerde 500 maç sınırı bulunabilir. Eski bir dosyayı mevcut arşive eklerken birleştirme modunu kullanın. Cihaz değiştirirken hedef hesapta oturum açtıktan sonra yedeği yükleyin. Hata antrenmanı turu o sırada etkin olan kullanıcıya aktarılır.

## Sistem sağlığı

Yönetim → Sistem görünümünü yalnızca yönetici hesapları açabilir. Sekme görünürken normal yenileme aralığı 30 saniyedir. Devam eden yedek 5 saniyede bir kontrol edilir.

- Çevrimiçi oyuncu ve oda sayıları mevcut lobi özetinden gelir. Bir açık oda her zaman başlamış bir maç anlamına gelmez.
- API sayacı, 429 sayısı, 5xx oranı ve ortalama yanıt süresi yanıt veren Worker örneğinin belleğinde tutulur. Farklı örnekler farklı sonuç verebilir. Günlük toplamı ve gerçek kotayı Cloudflare Workers & Pages kullanım ekranından denetleyin.
- Bağlantı kapanışları normal çıkışları içerir. Lobi uykuya girip yeniden başlarsa bellek sayaçları sıfırlanır. İlk içerik çizimi için yalnızca süre toplamı ve örnek sayısı tutulur. Hub bağlantısı kurulurken henüz ölçüm yoksa örnek atlanır.
- Turnstile alanı sunucu anahtarının varlığını gösterir. Web derlemesindeki VITE_TURNSTILE_SITEKEY ile Worker sırrı TURNSTILE_SECRET birlikte yapılandırılmalıdır.

## Kurtarma

Her gün 03.00 UTC görevinde ayrı RecoveryVault nesnesine oyuncu ilerlemesi ve site ayarları kopyalanır. Aynı Cloudflare hesabındaki bu kopya, hesap dışında tutulan bir felaket kurtarma arşivi değildir. Oyuncular gruplar halinde okunur. Yedek, bütün sistem için tek bir zaman noktasını temsil etmez. Yedi günlük ve iki manuel tamamlanmış kopya saklanır. Silinmiş hesaplar geri oluşturulmaz.

1. Yönetim → Sistem bölümünde son tamamlanan yedeğin tarihini ve oyuncu sayısını kontrol edin. Mümkünse geri yüklemeden önce mevcut durumun manuel yedeğini alın.
2. Yedeği seçin. Tek oyuncu için Kullanıcılar sekmesindeki kimliği doğrulayın ve maçının bitmesini bekleyin. Site ayarlarını geri yüklemek Google istemci kimliğini ve bakım modunu da etkiler.
3. Kendi yönetici kodunuzla doğrulayın. İşlemi denetim kaydında ve ilgili oyuncu profilinde veya site ayarlarında kontrol edin. Oturumlar, kimlik bilgileri, yetkiler, maç kayıtları ve moderasyon kararları bu işlemden etkilenmez.
4. Başarısız bir kopya geri yüklenemez. Worker günlüklerini ve depolama kapasitesini kontrol edin. Son sağlam kopyayı koruyun.

Daha geniş bir olayda yazma trafiğini durdurun. Etkilenen nesneleri ve UTC zamanını belirleyin. SQLite Durable Objects için Cloudflare'ın [zaman noktasına kurtarma prosedürünü](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#point-in-time-recovery-api) kullanmadan önce mevcut yer imini kaydedin. Tam geri dönüş, iptal edilmiş oturumları ve eski yetkileri de geri getirebilir. Erişimi yeniden açmadan önce bunları geçersiz kılın ve lobi ile odaların tutarlılığını doğrulayın. Kod geri alma sırasında v4 geçişini ve RecoveryVault bağını koruyun.
