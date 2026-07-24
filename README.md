# Fugamate

Kişilik testi temelli tanışma ve arkadaşlık platformu. Eşleştirmeyi kullanıcı
filtreleri değil, **Fugametre** adlı ilişkisel uyum motoru yapar: puan bir profilin
değil, **iki insanın** puanıdır.

---

## Durum (Faz 1 — devam ediyor)

| Parça | Durum |
|---|---|
| Soru bankası (50 madde, 9 ikiz, 3 nadirlik) | ✅ prototipten çıkarıldı → `data/` |
| Puanlama + güvenilirlik savunmaları | ✅ `src/lib/scoring.ts` |
| Fugametre v5 (yerel + sınır aşan) | ✅ `src/lib/fugametre.ts` |
| 32 tohum profil (16 tipten ikişer) | ✅ `data/seed-profiles.tr.json` |
| Veritabanı şeması (ülke/dil/kapsam dahil) | ✅ `prisma/schema.prisma` |
| Parite testleri (prototiple birebir) | ✅ `tests/parity.test.mts` |
| Ekranlar (kayıt, form, test, Keşfet, Anlar, Mesajlar) | ⏳ sırada |
| Kimlik doğrulama + e-posta gönderimi | ⏳ sırada |
| Ölçüm paneli (beta metrikleri) | ⏳ sırada |

**Tek gerçek kaynak:** `reference/fugamate-prototype.html`. Her mantık oradan taşınır ve
parite testiyle doğrulanır. Prototip değişirse önce testler kırılır, sonra kod güncellenir.

---

## Kurulum (yerel)

```bash
cp .env.example .env          # DATABASE_URL'i doldur
docker compose up -d          # PostgreSQL 16
npm install
npm run db:generate && npm run db:push
npm run dev                   # http://localhost:3000/tr
```

### Testler

```bash
npm run test:parity
```

Bu test prototipin **kendi kodunu** çalıştırıp taşınan modüllerle karşılaştırır:
soru bankası, 6 farklı yanıt deseninde puanlama/güven skoru ve 992 ikili üzerinde
Fugametre. Bir sapma olursa kırılır.

---

## Hostinger'a dağıtım (Node.js Web Apps)

1. hPanel → **Websites → Add Website → Deploy Web App**
2. **Import Git Repository** → bu depoyu seç (framework otomatik algılanır: Next.js)
3. Ortam değişkenlerini gir:
   - `DATABASE_URL` — PostgreSQL bağlantısı (AB bölgesi öneriliyor)
   - `NEXT_PUBLIC_APP_URL` — https://alanadi.com
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` — e-posta doğrulaması için
   - `BETA_FREE=true` — beta boyunca ücretli üyelik kapalı
4. **Deploy**. Sonraki her `git push` otomatik dağıtır.

---

## Mimari kararlar

- **Veritabanı PostgreSQL.** JSONB (ham test yanıtları), dizi kolonları (etiketler,
  diller), trigram arama (favori isim eşleme), RLS ve ileride `pgvector` için.
- **Tek kurulum, çok ülke.** Her ülke için ayrı kopya yok; ülke/dil/kapsam kullanıcı
  alanları ve sorgu filtresi olarak yaşar. Faz 1 Türkiye'ye kapalı çalışır ama
  hiçbir yere "Türkiye" sabitlenmez.
- **Fugametre iki modlu.** Aynı ülkede v4 davranışı birebir korunur. Farklı ülkelerde
  "buluşabilirlik" varsayımı düştüğü için coğrafyanın ağırlığı erir; yerini ortak dil
  ve kültürel örtüşme (etiket/favori) alır.
- **İç bilgi vitrine yazılmaz.** Eşikler, ceza katsayıları ve ağırlıklar kullanıcıya
  gösterilmez; yalnızca genel uyarılar verilir.
- **Test çevirisi ≠ çeviri.** Maddeler yaşam sahneleri üzerine kurulu ve kültüre bağlı.
  Yeni dil, maddelerin yeniden yazılmasını ve psikometrik doğrulamayı gerektirir.

---

## KVKK / GDPR notları

- `belief` (inanç) **özel nitelikli veri** — ayrı açık rıza ister. Beta'da kapatılması önerilir.
- 18+ kayıtta doğrulanır (`birthDate`).
- Veri indirme ve hesap silme uçtan uca gerçeklenir (arayüzü prototipte hazır).
- Faz 2 (Almanya) ile GDPR devreye girer; veri AB bölgesinde tutulduğu için ek taşıma gerekmez.
