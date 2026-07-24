/**
 * FUGAMETRE v5 — ilişkisel uyum motoru
 *
 * v4 (prototip) davranışı YEREL eşleşmelerde birebir korunur.
 * v5'in eklediği tek şey: KAPSAM (ülke/dil). İki kişi farklı ülkelerdeyse
 * "buluşabilirlik" varsayımı çöker; coğrafyanın ağırlığı erir ve yerini
 * ortak dile + kültürel örtüşmeye (etiket/favori) bırakır.
 *
 * Fugametre bir profilin değil, İKİLİNİN puanıdır.
 * Ağırlıklar İÇ BİLGİDİR; kullanıcıya "özel reçetemiz" denir, dökümü verilmez.
 */

import type { Axes } from './scoring';

export type MatchScope = 'COUNTRY' | 'LANGUAGE' | 'GLOBAL';

export interface Party {
  axesLive: Axes;
  tags: string[];
  favs: string[];
  goal: string;
  city: string;
  country: string;          // ISO-3166-1 alpha-2: 'TR', 'DE', ...
  languages: string[];      // ISO-639-1: ['tr','de']
  age: number;
  edu: string;
  marital: string;
  smoke: string;
  drink: string;
  diet: string;
  childW: string;
  pet: string;
  belief: string;
  matchScope?: MatchScope;
}

export const EDU_LEVEL: Record<string, number> = {
  'İlköğretim': 1, 'Lise': 2, 'Ön Lisans': 3, 'Lisans': 4, 'Yüksek Lisans': 5, 'Doktora': 6,
};

/** 5 kademe — trafik ışığı skalası. Etiket vitrinde yüzdenin altına YAZILMAZ. */
export const TIERS = [
  { min: 80, label: 'UYUMLU', color: '#3FA45B' },
  { min: 60, label: 'UYUM SAĞLANABİLİR', color: '#9DB93F' },
  { min: 40, label: 'ÇABA VE ŞANS LAZIM', color: '#E0A82E' },
  { min: 20, label: 'KUMAR', color: '#E07A2E' },
  { min: 0, label: 'UZAK DUR', color: '#CE3B3B' },
];

export function tierOf(p: number) {
  return TIERS.find(t => p >= t.min)!;
}

/** Kullanıcının kapsam tercihine göre karşı taraf havuzda mı? */
export function isInScope(u: Party, m: Party): boolean {
  const scope = u.matchScope ?? 'COUNTRY';
  if (scope === 'GLOBAL') return true;
  if (scope === 'COUNTRY') return u.country === m.country;
  // LANGUAGE: ülke fark etmez, ortak dil şartı (diaspora senaryosu)
  return u.languages.some(l => m.languages.includes(l));
}

function lifeScore(u: Party, m: Party, rom: boolean): number {
  const lv = (arr: string[], a: string, b: string) => {
    const d = Math.abs(arr.indexOf(a) - arr.indexOf(b));
    return d < 0 ? 0.6 : 1 - d * 0.4;
  };
  const smoke = lv(['İçmiyorum', 'Ara sıra', 'İçiyorum'], u.smoke, m.smoke);
  const drink = lv(['Kullanmıyorum', 'Sosyal içici', 'Düzenli'], u.drink, m.drink);

  let child = 1;
  if (u.childW !== m.childW) {
    const set = [u.childW, m.childW];
    child = set.includes('Kararsızım') ? 0.6 : (rom ? 0.05 : 0.5);
  }
  let pet = 1;
  if (u.pet !== m.pet) {
    pet = ([u.pet, m.pet].includes('İstemem') && [u.pet, m.pet].includes('Var')) ? 0.15 : 0.7;
  }
  let belief = 1;
  if (u.belief !== m.belief) {
    belief = [u.belief, m.belief].includes('Belirtmek istemiyorum') ? 0.7 : 0.4;
  }
  const plant = ['Vejetaryen', 'Vegan', 'Pesketaryen'];
  let diet = 1;
  if (u.diet !== m.diet) {
    if (plant.includes(u.diet) && plant.includes(m.diet)) diet = 0.8;
    else if ([u.diet, m.diet].includes('Vegan')) diet = 0.45;
    else diet = 0.7;
  }
  let s = (smoke + drink + child + pet + belief + diet) / 6;
  if (!rom) s = 0.55 + 0.45 * s; // arkadaşlıkta yaşam tarzı esner
  return s;
}

/** Ortak dil oranı (0..1) */
function languageScore(u: Party, m: Party): number {
  if (!u.languages?.length || !m.languages?.length) return 0;
  const shared = u.languages.filter(l => m.languages.includes(l)).length;
  if (!shared) return 0;
  return Math.min(1, shared / Math.min(u.languages.length, m.languages.length));
}

export function matchScore(u: Party, m: Party): number {
  const a = u.axesLive, b = m.axes ?? (m as unknown as { axesLive: Axes }).axesLive;
  const sim = (k: keyof Axes) => 1 - Math.abs(a[k] - b[k]) / 100;

  const pers = 0.35 * sim('SN') + 0.25 * sim('TF') + 0.20 * sim('JP')
    + 0.20 * (1 - (Math.abs(a.EI - b.EI) / 100) * 0.5);
  const eco = sim('EK');

  const set1 = new Set(u.tags), set2 = new Set(m.tags);
  const inter = [...set1].filter(x => set2.has(x)).length;
  const jac = inter / Math.max(1, new Set([...set1, ...set2]).size);
  const tagScore = Math.min(1, jac * 2.5);

  const f1 = new Set(u.favs ?? []), f2 = new Set(m.favs ?? []);
  const favInter = [...f1].filter(x => f2.has(x)).length;
  const favScore = Math.min(1, favInter / 3);

  let goal = 0.2;
  if (u.goal === m.goal) goal = 1;
  else if (u.goal === 'Üçüne de Açığım' || m.goal === 'Üçüne de Açığım') goal = 0.65;

  const ageS = 1 - Math.min(Math.abs(u.age - m.age), 15) / 15;
  const eduS = 1 - Math.abs((EDU_LEVEL[u.edu] ?? 4) - (EDU_LEVEL[m.edu] ?? 4)) / 5;
  const marS = u.marital === m.marital ? 1 : 0.6;

  const romantic = (g: string) => g === 'Romantik İlişki' || g === 'Üçüne de Açığım';
  const rom = romantic(u.goal) || romantic(m.goal);
  const life = lifeScore(u, m, rom);

  const sameCountry = u.country === m.country;
  let score: number;

  if (sameCountry) {
    // ---- YEREL: prototip v4 ile birebir aynı ----
    const cityS = u.city.toLowerCase() === m.city.toLowerCase() ? 1 : 0.15;
    const demo = 0.35 * cityS + 0.30 * ageS + 0.15 * eduS + 0.20 * marS;
    score = 0.32 * pers + 0.08 * eco + 0.18 * tagScore + 0.08 * favScore
      + 0.08 * goal + 0.12 * demo + 0.14 * life;
  } else {
    // ---- SINIR AŞAN: coğrafya erir, dil ve kültür ağırlık kazanır ----
    const demo = (0.30 * ageS + 0.15 * eduS + 0.20 * marS) / 0.65; // şehir düşer, yeniden normalize
    const lang = languageScore(u, m);
    score = 0.32 * pers + 0.08 * eco + 0.20 * tagScore + 0.12 * favScore
      + 0.08 * goal + 0.06 * demo + 0.06 * lang + 0.08 * life;
  }

  if (rom && ((u.marital === 'Evli') !== (m.marital === 'Evli'))) score *= 0.65;
  return Math.round(score * 100);
}
