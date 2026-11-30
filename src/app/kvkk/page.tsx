import type { Metadata } from "next";
import { LEGAL } from "@/lib/legal";
import { BackLink } from "./BackLink";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni" };

export default function KvkkPage() {
  return (
    <main className="safe-top mx-auto max-w-[680px] px-5 pb-16">
      <header className="sticky top-0 z-10 -mx-5 flex h-[52px] items-center gap-1 border-b border-line bg-bg px-1">
        <BackLink />
        <h1 className="truncate text-base font-bold">KVKK Aydınlatma Metni</h1>
      </header>

      <article className="space-y-6 pt-6 text-[15px] leading-relaxed [&_h2]:mb-2 [&_h2]:text-[17px] [&_h2]:font-bold [&_p+p]:mt-3 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul+p]:mt-3">
        <p className="text-muted">Son güncelleme: {LEGAL.updated}</p>
        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) 10. maddesi uyarınca, Looply uygulamasını
          kullanırken kişisel verilerinin nasıl işlendiği hakkında seni bilgilendirmek için hazırlanmıştır.
        </p>

        <section>
          <h2>1. Veri sorumlusu</h2>
          <p>
            {LEGAL.controller}. Bize <b>{LEGAL.contactEmail}</b> adresinden ulaşabilirsin.
          </p>
        </section>

        <section>
          <h2>2. Hangi kişisel verileri işliyoruz?</h2>
          <ul>
            <li><b>Kimlik ve iletişim:</b> ad soyad, kullanıcı adı, e-posta adresi.</li>
            <li><b>Profil:</b> profil fotoğrafı, biyografi, hesabın gizli ya da açık olması.</li>
            <li>
              <b>Paylaştığın içerikler:</b> gönderiler, reels, hikâyeler ve şipşaklar (fotoğraf ve videolar, açıklama, konum
              bilgisi yazdıysan konum, alternatif metin), yorumlar ve beğeniler.
            </li>
            <li><b>Mesajlar:</b> birebir ve grup sohbetlerindeki mesajlar, paylaştığın gönderiler, mesaj beğenileri.</li>
            <li><b>Sosyal bağlantılar:</b> takip ettiklerin, takipçilerin, takip istekleri, engellediğin hesaplar, arkadaş grupları.</li>
            <li>
              <b>İşlem güvenliği:</b> oturum bilgileri, giriş zamanları ve hizmet sağlayıcılarımızın tuttuğu teknik kayıtlar
              (ör. IP adresi).
            </li>
            <li><b>Cihaz tercihleri:</b> gece/gündüz modu seçimin (sadece senin cihazında saklanır).</li>
          </ul>
          <p>
            Fotoğraflar yüklenmeden önce cihazında yeniden işlenir; fotoğrafın içine gömülü konum (GPS) ve cihaz bilgileri
            silinir. Özel nitelikli kişisel veri (sağlık, din, siyasi görüş vb.) istemiyoruz; paylaştığın içeriklerde bu tür
            bilgilere yer verirsen bu senin tercihindir.
          </p>
        </section>

        <section>
          <h2>3. Hangi amaçlarla işliyoruz?</h2>
          <ul>
            <li>Hesabını oluşturmak, girişini sağlamak ve hesabını yönetmek,</li>
            <li>Gönderi, hikâye, reels ve şipşak paylaşmanı; takip etmeni ve mesajlaşmanı sağlamak,</li>
            <li>Gizlilik ayarlarını ve engellemeleri uygulamak,</li>
            <li>Hizmetin güvenliğini sağlamak, kötüye kullanımı önlemek,</li>
            <li>Kanunlardan doğan yükümlülükleri (ör. 5651 sayılı Kanun) yerine getirmek ve yetkili kurumların taleplerini yanıtlamak,</li>
            <li>Bize ilettiğin talep ve başvuruları yanıtlamak.</li>
          </ul>
        </section>

        <section>
          <h2>4. Hukuki sebepler</h2>
          <p>
            Kişisel verilerin KVKK 5. maddesinin 2. fıkrasında yer alan şu sebeplere dayanılarak işlenir: bir sözleşmenin
            kurulması veya ifasıyla doğrudan ilgili olması (c), veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi (ç),
            bir hakkın tesisi, kullanılması veya korunması (e) ve temel hak ve özgürlüklerine zarar vermemek kaydıyla veri
            sorumlusunun meşru menfaati (f).
          </p>
        </section>

        <section>
          <h2>5. Kimlere ve nereye aktarıyoruz?</h2>
          <ul>
            <li>
              <b>Supabase Inc.:</b> hesap, veritabanı, dosya depolama ve canlı mesajlaşma hizmetini sağlar. Veriler{" "}
              <b>Almanya (Frankfurt)</b>&apos;daki sunucularda saklanır. Bu, KVKK 9. maddesi kapsamında yurt dışına aktarımdır.
            </li>
            <li>
              <b>GitHub Inc. (ABD):</b> uygulamanın dosyalarını sunar. Hesap ve içerik verilerini saklamaz; uygulamayı açtığında
              teknik erişim kayıtları (ör. IP adresi) tutabilir.
            </li>
            <li>Kanunen yetkili kamu kurum ve kuruluşları ile yargı mercileri (talep edilmesi hâlinde).</li>
          </ul>
          <p>
            Paylaştığın içerikleri kimin görebileceğini sen belirlersin: açık hesapta giriş yapmış tüm kullanıcılar, gizli
            hesapta yalnızca onayladığın takipçiler görür. Mesajları yalnızca sohbetin üyeleri görür.
          </p>
        </section>

        <section>
          <h2>6. Ne kadar süre saklıyoruz?</h2>
          <ul>
            <li>Hesabın açık olduğu sürece; hesabını Ayarlar → Hesabımı sil ile silebilirsin.</li>
            <li>Hesabını sildiğinde profilin, içeriklerin, yorumların, beğenilerin, takiplerin ve mesajların kalıcı olarak silinir.</li>
            <li>Hikâye ve şipşaklar 24 saat sonra görünmez olur.</li>
            <li>Kanunen saklanması zorunlu kayıtlar, ilgili mevzuatta öngörülen süre boyunca saklanır.</li>
          </ul>
        </section>

        <section>
          <h2>7. Hakların (KVKK md. 11)</h2>
          <p>Bize başvurarak şu haklarını kullanabilirsin:</p>
          <ul>
            <li>Kişisel verilerinin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme,</li>
            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
            <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
            <li>Eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
            <li>KVKK 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
            <li>Düzeltme ve silme işlemlerinin, verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
            <li>Münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etme,</li>
            <li>Kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini talep etme.</li>
          </ul>
        </section>

        <section>
          <h2>8. Başvuru</h2>
          <p>
            Taleplerini <b>{LEGAL.contactEmail}</b> adresine, kayıtlı e-posta adresinden yazarak iletebilirsin. Başvurun en geç
            30 gün içinde ücretsiz olarak sonuçlandırılır. Profilini düzenleme ve hesabını silme işlemlerini uygulama içindeki
            Ayarlar ekranından kendin de yapabilirsin.
          </p>
        </section>
      </article>
    </main>
  );
}
