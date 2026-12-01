# Looply

Yerli sosyal medya uygulaması (test sürümü). GitHub Pages'te yayınlanır, telefona "Ana ekrana ekle" ile kurulur (PWA). Veriler, fotoğraflar ve mesajlar Supabase'de durur.

## Nasıl çalışır

```
Telefon / tarayıcı ──► GitHub Pages (uygulamanın dosyaları, https)
        │
        └──────────► Supabase (giriş, veritabanı, fotoğraf/video deposu, canlı mesaj)
```

Sunucu yok: telefon doğrudan Supabase ile konuşur. Kimin neyi görüp değiştirebileceğini `supabase/schema.sql` içindeki güvenlik kuralları belirler (ör. başkasının adına gönderi atılamaz, sohbet dışındakiler mesajları okuyamaz).

## Kurulum

### 1. Supabase projesi
1. supabase.com → **New project**. Bölge olarak **Frankfurt (eu-central-1)** seç (Türkiye'ye en yakın).
2. Sol menü **SQL Editor** → **New query** → sırayla `supabase/schema.sql`, `supabase/002_gizli_hesap_ve_gruplar.sql` `supabase/003_engelleme_silme_paylasim.sql` ve `supabase/004_mesaj_fotograf_bildirim.sql` dosyalarının her birini ayrı ayrı yapıştır → **Run**.
3. **Authentication → Sign In / Providers → Email**: test aşamasında **Confirm email** kapalıysa kayıt anında giriş yapar. Açık kalırsa kullanıcılar e-postadaki bağlantıya dokunmalı (Supabase'in ücretsiz e-posta gönderimi saatte birkaç e-postayla sınırlı).
4. **Authentication → URL Configuration**: *Site URL* olarak GitHub Pages adresini yaz (ör. `https://KULLANICI.github.io/zurna/`), *Redirect URLs*'e de aynısını ve `http://localhost:3000/` ekle.
5. **Project Settings → API** (ya da üstteki **Connect**): *Project URL* ve *anon / publishable key* değerlerini al.

### 2. Bilgisayarında çalıştırma
`.env.example` dosyasını `.env.local` adıyla kopyala, iki değeri yapıştır, sonra:

```bash
npm install
```

```bash
npm run dev
```

### 3. GitHub Pages'te yayınlama
Uygulama bilgisayarda derlenir ve hazır dosyalar depodaki `gh-pages` dalına gönderilir; GitHub Pages o dalı yayınlar. Supabase değerleri `.env.local` dosyasından okunur.

```bash
npm run deploy
```

Depoda **Settings → Pages → Source: Deploy from a branch → gh-pages / (root)** seçili olmalı. Adres: `https://KULLANICI.github.io/zurna/`. Her değişiklikten sonra komutu tekrar çalıştırman yeter.

### 4. Mesaj bildirimleri (bir kez)
1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**. Adı `push-mesaj` olsun, `supabase/functions/push-mesaj/index.ts` dosyasının tamamını yapıştır → **Deploy**.
2. Fonksiyonun **Details/Settings** sekmesinde **Verify JWT** seçeneğini kapat (çağrıyı veritabanı yapıyor).
3. **Edge Functions → Secrets**: `.env.push.local` dosyasındaki `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CONTACT` değerlerini ekle. Bu dosya gizlidir, GitHub'a gitmez.
4. Uygulamada **Ayarlar → Bildirimler → Mesaj bildirimleri**'ni aç. iPhone'da bu sadece ana ekrana eklenmiş uygulamada çalışır (iOS 16.4+).

## Özellikler

- Gönderi (çoklu fotoğraf/video, açıklama, konum, alternatif metin), beğeni (çift dokunma dahil), yorum, kaydetme, paylaşma
- Hikâye (24 saat, dokunarak ileri/geri, basılı tutunca durur)
- Reels (dikey kaydırmalı video akışı)
- Şipşak (sadece uygulama içi kamera, filtresiz, 24 saat)
- Takip, profil, takipçi listeleri, keşfet ve kişi arama
- Birebir ve **arkadaş grubu** sohbetleri, **anında** iletim (Supabase Realtime), okunmamış rozeti
- Gizli / herkese açık hesap: gizli hesaplar takip isteğiyle takip edilir, onaylanmayanlar gönderi, reels ve hikâye göremez
- Bildirimler ve takip istekleri, profil düzenleme, gece/gündüz modu (sadece Ayarlar'dan)
- Gönderi ve reels'leri uygulama içinde arkadaşlara ve gruplara gönderme, mesajlara çift dokunarak kalp
- Engelleme (profilin ••• menüsü), engellenen hesaplar listesi, Ayarlar'dan kalıcı hesap silme
- Mesajlarda fotoğraf (sadece sohbet üyelerinin açabildiği gizli depo), mesaj bildirimleri (Ayarlar → Bildirimler)
- KVKK aydınlatma metni (`/kvkk`), kayıtta zorunlu onay kutusu. Veri sorumlusu bilgileri `src/lib/legal.ts` içinde doldurulmalı

Fotoğraflar yüklenmeden önce telefonda küçültülür ve konum (EXIF) bilgisi silinir. Dosya sınırı 50 MB.

## Önemli dosyalar

| Dosya | Ne yapar |
|---|---|
| `supabase/schema.sql` | Tablolar, güvenlik kuralları, ekranların okuma fonksiyonları, dosya deposu |
| `supabase/002_gizli_hesap_ve_gruplar.sql` | Gizli hesap, takip istekleri, arkadaş grupları (schema.sql'den sonra çalıştırılır) |
| `supabase/003_engelleme_silme_paylasim.sql` | Engelleme, hesap silme, mesajda gönderi paylaşma ve kalp (002'den sonra) |
| `supabase/004_mesaj_fotograf_bildirim.sql` | Mesajda fotoğraf, bildirim abonelikleri ve yeni mesajda bildirim tetikleyicisi |
| `supabase/functions/push-mesaj/index.ts` | Bildirimi telefonlara gönderen Supabase sunucu fonksiyonu |
| `supabase/reset.sql` | Her şeyi silip baştan kurmak için (dikkat: veriler gider) |
| `src/lib/api.ts` | Uygulamanın Supabase'e yaptığı bütün çağrılar |
| `src/lib/routes.ts` | Sayfa adresleri (GitHub Pages yüzünden `/u?ad=elif.k` biçiminde) |
| `src/app/(app)` | Alt sekmeli ekranlar · `src/app/(full)` tam ekranlar (hikâye, kamera, sohbet, oluştur) |

## Mağazalara çıkmadan önce

- Şikâyet et / engelle (Apple kullanıcı içeriği olan uygulamalarda şart koşuyor)
- KVKK aydınlatma metni ve kullanım koşulları
- Şifre sıfırlama ekranı, anlık bildirim
- Süresi dolan hikâye dosyalarını depodan silen zamanlanmış görev
