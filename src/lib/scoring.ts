/**
 * FUGAMATE — Test puanlama ve güvenilirlik katmanı
 * Prototipten (fugamate.html) programatik olarak taşındı; davranışı birebir aynıdır.
 * Eşik: trust >= TRUST_THRESHOLD. Üç başarısız denemede hesap incelemeye alınır.
 *
 * ÖNEMLİ: Bu dosyadaki eşikler ve ceza katsayıları İÇ BİLGİDİR.
 * Kullanıcıya asla hangi kuralın tetiklendiği gösterilmez; yalnızca genel uyarı verilir.
 */

export type Axis = 'EI' | 'SN' | 'TF' | 'JP' | 'EK';

export interface QuestionItem {
  id: string;
  index: number;
  axis: Axis | 'V';
  reverse: boolean;
  infrequency: boolean;
  pairIndex: number | null;
  text: string;
}

export interface Axes {
  EI: number; SN: number; TF: number; JP: number; EK: number;
}

export interface ScoreInput {
  /** 1..5 Likert yanıtları, soru bankasıyla aynı sırada */
  answers: number[];
  /** Her maddede geçirilen saniye */
  times: number[];
  bank: QuestionItem[];
  /** Form–test çapraz kontrolü için profil etiketleri */
  userTags?: string[];
  socialSignals?: string[];
  soloSignals?: string[];
}

export interface ScoreResult {
  axes: Axes;
  code: string;
  trust: number;
  crossScore: number;
  passed: boolean;
  /** Yalnızca sunucu tarafı günlükleri ve beta ölçüm paneli için */
  diagnostics: {
    pairBad: number; pairTotal: number; infreqFlag: number;
    varFlags: number; maxRun: number; tooFast: number;
    mechanical: boolean; distinct: number; neutralRate: number;
    segFlag: boolean; extremeRate: number; crossFlags: number;
  };
}

export const TRUST_THRESHOLD = 60;
export const MAX_ATTEMPTS = 3;

/** Dört harfli tip kodu */
export function codeOf(axes: Axes): string {
  return (axes.EI >= 50 ? 'E' : 'I')
    + (axes.SN >= 50 ? 'N' : 'S')
    + (axes.TF >= 50 ? 'F' : 'T')
    + (axes.JP >= 50 ? 'J' : 'P');
}

/** Mekanik desen: yanıt dizisi 2/3/4'lük periyotla kendini tekrar ediyor mu? */
function isMechanical(a: number[]): boolean {
  const n = a.length;
  for (const p of [2, 3, 4]) {
    let hits = 0;
    for (let i = p; i < n; i++) if (a[i] === a[i - p]) hits++;
    if (hits / (n - p) >= 0.88) return true;
  }
  return false;
}

/** Bölgesel savsaklama: bir bölüm tek değere ya da kısa ritme dönmüş mü? */
function segmentNeglected(seg: number[]): boolean {
  if (new Set(seg).size === 1) return true;
  for (const p of [2, 3]) {
    let hits = 0;
    for (let i = p; i < seg.length; i++) if (seg[i] === seg[i - p]) hits++;
    if (hits / (seg.length - p) >= 0.9) return true;
  }
  return false;
}

export function computeTest(input: ScoreInput): ScoreResult {
  const { answers, times, bank } = input;
  const userTags = input.userTags ?? [];
  const socialSignals = input.socialSignals ?? [];
  const soloSignals = input.soloSignals ?? [];

  // 1) Boyut puanları (0-100)
  const sums: Record<string, number[]> = { EI: [], SN: [], TF: [], JP: [], EK: [] };
  bank.forEach((q, i) => {
    if (q.axis === 'V') return;
    let v = answers[i];
    if (q.reverse) v = 6 - v;
    sums[q.axis].push(v);
  });
  const axes = {} as Axes;
  (Object.keys(sums) as Axis[]).forEach(k => {
    const arr = sums[k];
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    axes[k] = Math.round(((mean - 1) / 4) * 100);
  });
  const code = codeOf(axes);

  // 2) İkiz çapraz doğrulama + nadirlik
  let infreqFlag = 0, pairBad = 0, pairTotal = 0;
  bank.forEach((q, i) => {
    if (q.infrequency && answers[i] >= 4) infreqFlag++;
    if (q.pairIndex !== null) {
      pairTotal++;
      const twin = bank[q.pairIndex];
      const a = twin.reverse ? 6 - answers[q.pairIndex] : answers[q.pairIndex];
      const b = q.reverse ? 6 - answers[i] : answers[i];
      const d = Math.abs(a - b);
      if (d >= 3) pairBad += 1;
      else if (d === 2) pairBad += 0.5;
    }
  });

  // Boyut içi savrulma
  let varFlags = 0;
  (Object.keys(sums) as Axis[]).forEach(k => {
    const arr = sums[k];
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const sd = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length);
    if (sd > 1.28) varFlags++;
  });

  // Düz çizgi ve hız
  let run = 1, maxRun = 1;
  for (let i = 1; i < answers.length; i++) {
    run = answers[i] === answers[i - 1] ? run + 1 : 1;
    if (run > maxRun) maxRun = run;
  }
  const tooFast = times.filter(t => t < 1.2).length;

  // Desen dedektörleri
  const mechanical = isMechanical(answers);
  const distinct = new Set(answers).size;
  const neutralRate = answers.filter(a => a === 3).length / answers.length;
  const segFlag = !mechanical
    && (segmentNeglected(answers.slice(0, 24)) || segmentNeglected(answers.slice(-24)));
  const extremeRate = answers.filter(a => a === 1 || a === 5).length / answers.length;

  // 3) Form–test çapraz kontrolü
  let crossFlags = 0;
  const socialCnt = userTags.filter(t => socialSignals.includes(t)).length;
  const soloCnt = userTags.filter(t => soloSignals.includes(t)).length;
  if (socialCnt >= 3 && axes.EI <= 25) crossFlags++;
  if (soloCnt >= 3 && axes.EI >= 75) crossFlags++;
  const crossScore = crossFlags === 0 ? 100 : crossFlags === 1 ? 70 : 40;

  // 4) Güven skoru
  let trust = 100;
  trust -= Math.round((pairBad / pairTotal) * 45);
  trust -= varFlags * 8;
  trust -= infreqFlag * 15;
  if (extremeRate > 0.70) trust -= 10;
  if (maxRun >= 12) trust -= 15;
  if (tooFast > 12) trust -= 15;
  if (mechanical) trust -= 45;
  if (distinct <= 2) trust -= 15;
  if (neutralRate > 0.62) trust -= 25;
  else if (neutralRate > 0.50) trust -= 10;
  if (segFlag) trust -= 35;
  trust -= crossFlags * 10;
  trust = Math.max(0, trust);

  return {
    axes, code, trust, crossScore,
    passed: trust >= TRUST_THRESHOLD,
    diagnostics: {
      pairBad, pairTotal, infreqFlag, varFlags, maxRun, tooFast,
      mechanical, distinct, neutralRate, segFlag, extremeRate, crossFlags,
    },
  };
}

/** Başarısız denemede soru sırası karışır (Fisher-Yates) */
export function shuffleOrder(n: number, rand: () => number = Math.random): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Profil doğruluğu (form doluluğu) */
export function profileCompleteness(u: {
  tags?: string[]; favs?: string[]; birth?: string | null;
  height?: number | null; social?: string | null;
}): number {
  let s = 30;
  s += Math.min(25, (u.tags?.length ?? 0) * 2.5);
  s += Math.min(20, (u.favs?.length ?? 0) * 4);
  if (u.birth) s += 5;
  if (u.height) s += 5;
  if (u.social) s += 15;
  return Math.min(100, Math.round(s));
}
