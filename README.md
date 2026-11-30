# Zurna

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
2. Sol menü **SQL Editor** → **New query** → `supabase/schema.sql` dosyasının tamamını yapıştır → **Run**.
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

## Özellikler

- Gönderi (çoklu fotoğraf/video, açıklama, konum, alternatif metin), beğeni (çift dokunma dahil), yorum, kaydetme, paylaşma
- Hikâye (24 saat, dokunarak ileri/geri, basılı tutunca durur)
- Reels (dikey kaydırmalı video akışı)
- Şipşak (sadece uygulama içi kamera, filtresiz, 24 saat)
- Takip, profil, takipçi listeleri, keşfet ve kişi arama
- Birebir mesajlaşma, **anında** iletim (Supabase Realtime), okunmamış rozeti
- Bildirimler, profil düzenleme, açık/koyu tema

Fotoğraflar yüklenmeden önce telefonda küçültülür ve konum (EXIF) bilgisi silinir. Dosya sınırı 50 MB.

## Önemli dosyalar

| Dosya | Ne yapar |
|---|---|
| `supabase/schema.sql` | Tablolar, güvenlik kuralları, ekranların okuma fonksiyonları, dosya deposu |
| `supabase/reset.sql` | Her şeyi silip baştan kurmak için (dikkat: veriler gider) |
| `src/lib/api.ts` | Uygulamanın Supabase'e yaptığı bütün çağrılar |
| `src/lib/routes.ts` | Sayfa adresleri (GitHub Pages yüzünden `/u?ad=elif.k` biçiminde) |
| `src/app/(app)` | Alt sekmeli ekranlar · `src/app/(full)` tam ekranlar (hikâye, kamera, sohbet, oluştur) |

## Mağazalara çıkmadan önce

- Şikâyet et / engelle (Apple kullanıcı içeriği olan uygulamalarda şart koşuyor)
- KVKK aydınlatma metni ve kullanım koşulları
- Şifre sıfırlama ekranı, anlık bildirim
- Süresi dolan hikâye dosyalarını depodan silen zamanlanmış görev
