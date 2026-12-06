export interface FairPlayResult {
  score: number;
  cv?: number;
  meanMs?: number;
  reasons: string[];
}

/**
 * Yalnızca yönetici inceleme sırası için pasif hile sinyali hesaplar.
 * ASLA otomatik ban/susturma/ceza uygulamaz. Yazışmalı oyunları hariç tutar.
 */
export function evaluateFairPlaySignals(opts: {
  moveDurationsMs?: number[];
  accuracy?: number;
  plyCount: number;
  isCorrespondence?: boolean;
}): FairPlayResult {
  if (opts.isCorrespondence) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];
  let cv: number | undefined;
  let meanMs: number | undefined;

  // Açılış sonrası (ilk 6 hamle hariç) hamle süresi tutarlılığı
  const sample = (opts.moveDurationsMs ?? []).slice(6).filter((ms) => ms > 0 && ms < 600_000);
  if (sample.length >= 14) {
    const sum = sample.reduce((a, b) => a + b, 0);
    const mean = sum / sample.length;
    const variance =
      sample.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / sample.length;
    const std = Math.sqrt(variance);
    const ratio = mean > 0 ? std / mean : 1;
    cv = Number(ratio.toFixed(3));
    meanMs = Math.round(mean);

    if (mean >= 1500 && mean <= 15_000) {
      if (ratio < 0.14) {
        score += 60;
        reasons.push(`Çok düşük hamle süresi varyansı (CV ${cv}, ort ${Math.round(mean / 100) / 10}s)`);
      } else if (ratio < 0.22) {
        score += 40;
        reasons.push(`Tutarlı hamle temposu (CV ${cv}, ort ${Math.round(mean / 100) / 10}s)`);
      }
    }
  }

  const acc = opts.accuracy;
  if (acc !== undefined && Number.isFinite(acc) && opts.plyCount >= 40) {
    if (acc >= 98) {
      score += 70;
      reasons.push(`Olağanüstü motor doğruluğu (%${acc.toFixed(1)}, ${Math.floor(opts.plyCount / 2)} hamle)`);
    } else if (acc >= 96) {
      score += 55;
      reasons.push(`Çok yüksek motor doğruluğu (%${acc.toFixed(1)}, ${Math.floor(opts.plyCount / 2)} hamle)`);
    } else if (acc >= 92 && cv !== undefined && cv < 0.22) {
      score += 25;
      reasons.push(`Yüksek doğruluk (%${acc.toFixed(1)}) + düşük tempo varyansı`);
    }
  }

  return {
    score: Math.min(100, score),
    cv,
    meanMs,
    reasons,
  };
}
