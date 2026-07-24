/**
 * PARİTE TESTİ — taşınan modüller prototiple birebir aynı mı?
 *
 * Prototip (fugamate.html) tek gerçek kaynaktır. Bu test, prototipin KENDİ kodunu
 * çalıştırıp taşınan TypeScript modülleriyle aynı girdilerde karşılaştırır.
 * Yeniden yazım değil, doğrudan karşılaştırma yapar; bir sapma olursa test kırılır.
 *
 * Çalıştırma:  npm run test:parity
 */

import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import { computeTest, type QuestionItem } from '../src/lib/scoring.ts';
import { matchScore, type Party } from '../src/lib/fugametre.ts';

const PROTO = process.env.PROTO_PATH
  ?? new URL('../reference/fugamate-prototype.html', import.meta.url).pathname;

// ---------- prototipi belleğe al ve ölçüm noktası yerleştir ----------
function loadPrototype() {
  const html = readFileSync(PROTO, 'utf8');
  let js = html.match(/<script>([\s\S]*?)<\/script>/)![1];
  // finishTest içindeki hesap sonucunu dışarı ver (kod DEĞİŞTİRİLMEZ, yalnızca okunur)
  js = js.replace(
    'trust=Math.max(0,trust);',
    'trust=Math.max(0,trust);globalThis.__dbg={axes:{...axes},code,trust,crossScore};'
  );

  const store: Record<string, any> = {};
  const mkEl = (id: string): any => ({
    id, dataset: {}, addEventListener() {}, innerHTML: '', options: [], children: [],
    style: {}, textContent: '', value: '', checked: false, files: [], disabled: false,
    classList: {
      _s: new Set(['hidden']),
      add(c: string) { this._s.add(c); },
      remove(c: string) { this._s.delete(c); },
      toggle() {}, contains: () => false,
    },
    insertAdjacentHTML() {}, appendChild() {}, insertBefore() {}, click() {},
    firstChild: null, href: '', src: '', rel: '',
  });
  const doc = {
    getElementById: (id: string) => store[id] ?? (store[id] = mkEl(id)),
    querySelectorAll: () => [],
    querySelector: (s: string) => store[s] ?? (store[s] = mkEl(s)),
    createElement: (t: string) => mkEl(t),
    head: mkEl('head'),
  };
  const stub = `const document=arguments[0];const window={scrollTo(){},matchMedia:()=>({matches:false})};`
    + `const alert=()=>{};const confirm=()=>true;const prompt=()=>'1';`
    + `const URL={createObjectURL:()=>'x'};const Blob=function(){};`
    + `const FileReader=function(){this.readAsDataURL=()=>{}};`
    + `const requestAnimationFrame=()=>{};let setTimeout=(f)=>f();`;
  return new Function(
    stub + js + ';return {Q,MEMBERS,SOCIAL_TAGS,SOLO_TAGS,state,finishTest,matchScore,ax};'
  )(doc, []);
}

const P = loadPrototype();
const bank: QuestionItem[] = JSON.parse(
  readFileSync(new URL('../data/question-bank.v2.tr.json', import.meta.url), 'utf8')
).items;
const seeds = JSON.parse(
  readFileSync(new URL('../data/seed-profiles.tr.json', import.meta.url), 'utf8')
).profiles;

// ---------- 1) Soru bankası çıkarımı prototiple aynı mı? ----------
assert.strictEqual(bank.length, P.Q.length, 'madde sayısı');
bank.forEach((q, i) => {
  assert.strictEqual(q.text, P.Q[i].t, `madde metni #${i}`);
  assert.strictEqual(q.axis, P.Q[i].ax, `eksen #${i}`);
  assert.strictEqual(q.reverse, !!P.Q[i].rev, `ters madde #${i}`);
  assert.strictEqual(q.pairIndex, P.Q[i].pair ?? null, `ikiz #${i}`);
});
console.log(`✓ soru bankası birebir (${bank.length} madde, ${bank.filter(q => q.pairIndex !== null).length} ikiz)`);

// ---------- 2) Puanlama + güven skoru paritesi ----------
const TAGS = ['Kitap Okumak', 'Doğa Yürüyüşü', 'Felsefe', 'Indie', 'Deneme', 'Kahve Tutkusu'];
const patterns: Record<string, (i: number) => number> = {
  samimi: () => 0,                       // aşağıda gürültüyle üretilir
  zikzak: (i) => (i % 2 ? 2 : 4),
  dongu3: (i) => [4, 3, 2][i % 3],
  duzcizgi: () => 4,
  notr: () => 3,
  rastgele: () => 1 + Math.floor(Math.random() * 5),
};
const base: Record<string, number> = { EI: 4, SN: 4.2, TF: 3.6, JP: 2.4, EK: 3.2 };
function sincere(i: number) {
  const q = P.Q[i];
  if (q.ax === 'V') return 2;
  let v = base[q.ax] + (Math.random() * 1.4 - 0.7);
  if (q.rev) v = 6 - v;
  return Math.max(1, Math.min(5, Math.round(v)));
}

let checked = 0;
for (const [name, gen] of Object.entries(patterns)) {
  for (let trial = 0; trial < 40; trial++) {
    const answers = P.Q.map((_: unknown, i: number) => (name === 'samimi' ? sincere(i) : gen(i)));
    const times = P.Q.map(() => 3 + Math.random() * 3);

    // prototip
    P.state.user = { name: 'T', email: 't', tags: TAGS, city: 'İzmir', favs: [] };
    P.state.attempts = 0; P.state.blocked = false; P.state.welcomed = true; P.state.result = null;
    P.state.answers = answers.slice(); P.state.times = times.slice();
    (globalThis as any).__dbg = null;
    P.finishTest();
    const proto = (globalThis as any).__dbg;

    // taşınan modül
    const port = computeTest({
      answers, times, bank,
      userTags: TAGS, socialSignals: P.SOCIAL_TAGS, soloSignals: P.SOLO_TAGS,
    });

    assert.deepStrictEqual(port.axes, proto.axes, `${name}: boyut puanları`);
    assert.strictEqual(port.code, proto.code, `${name}: tip kodu`);
    assert.strictEqual(port.trust, proto.trust, `${name}: güven skoru`);
    assert.strictEqual(port.crossScore, proto.crossScore, `${name}: çapraz kontrol`);
    checked++;
  }
}
console.log(`✓ puanlama & güvenilirlik birebir (${checked} senaryo, 6 yanıt deseni)`);

// ---------- 3) Fugametre paritesi (yerel eşleşme) ----------
const toParty = (p: any, axesLive?: any): Party => ({
  axesLive: axesLive ?? p.axes, tags: p.tags, favs: p.favs, goal: p.goal, city: p.city,
  country: 'TR', languages: ['tr'], age: p.age, edu: p.edu, marital: p.marital,
  smoke: p.smoke, drink: p.drink, diet: p.diet, childW: p.childW, pet: p.pet, belief: p.belief,
});

let pairs = 0;
for (const a of seeds) {
  for (const b of seeds) {
    if (a === b) continue;
    const protoUser = { ...a, axesLive: a.axes };
    const expected = P.matchScore(protoUser, b);
    const actual = matchScore(toParty(a), { ...toParty(b), axes: b.axes } as any);
    assert.strictEqual(actual, expected, `Fugametre ${a.name}↔${b.name}`);
    pairs++;
  }
}
console.log(`✓ Fugametre yerel eşleşmede birebir (${pairs} ikili karşılaştırıldı)`);

// ---------- 4) Sınır aşan mod: coğrafya erimesi beklendiği gibi mi? ----------
// Aynı iki insan: önce ikisi de İzmir'de, sonra biri Berlin'e taşınıyor.
const A = seeds.find((p: any) => p.name === 'Pelin');   // INFJ, İzmir
const B = seeds.find((p: any) => p.name === 'Murat');   // INFJ, İzmir
const localA = { ...toParty(A), city: 'İzmir' };
const localB = { ...toParty(B), city: 'İzmir', axes: B.axes } as any;
const berlinB = { ...toParty(B), country: 'DE', city: 'Berlin', languages: ['tr', 'de'], axes: B.axes } as any;
const sLocal = matchScore(localA, localB);
const sCross = matchScore({ ...localA, languages: ['tr'] }, berlinB);
assert.ok(sCross > 0 && sCross <= 100, 'sınır aşan skor aralığı');
assert.ok(sLocal !== sCross, 'sınır aşan mod farklı bir ağırlık profili kullanmalı');
console.log(`✓ sınır aşan mod çalışıyor (${A.name}↔${B.name}: ikisi de İzmir ${sLocal} → biri Berlin ${sCross})`);

// ---------- 5) Kapsam filtresi ----------
const { isInScope } = await import('../src/lib/fugametre.ts');
const trUser = { ...localA, languages: ['tr'] };
const deSame = { ...toParty(B), country: 'DE', city: 'Berlin', languages: ['tr', 'de'] };
const trOnly = { ...trUser, matchScope: 'COUNTRY' as const };
const langUser = { ...trUser, matchScope: 'LANGUAGE' as const };
const global = { ...trUser, matchScope: 'GLOBAL' as const };
const deTurk = { ...deSame, matchScope: 'COUNTRY' as const };
const deGerman = { ...deSame, languages: ['de'], matchScope: 'COUNTRY' as const };
assert.strictEqual(isInScope(trOnly, deTurk), false, 'kapalı havuz: yurt dışı gelmemeli');
assert.strictEqual(isInScope(langUser, deTurk), true, 'dil havuzu: Almanya\'daki Türk gelmeli');
assert.strictEqual(isInScope(langUser, deGerman), false, 'dil havuzu: ortak dili olmayan gelmemeli');
assert.strictEqual(isInScope(global, deGerman), true, 'global: herkes gelmeli');
console.log('✓ kapsam filtresi doğru (kapalı / dil / global)');

console.log('\nTÜM PARİTE TESTLERİ GEÇTİ ✅');
