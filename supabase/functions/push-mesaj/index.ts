// Looply · "push-mesaj" Supabase Edge Function
// Yeni bir mesaj kaydedilince veritabanı bu fonksiyonu çağırır (004_mesaj_fotograf_bildirim.sql).
// Fonksiyon, mesajın alıcılarının cihazlarına bildirim gönderir.
//
// Kurulum (Supabase paneli):
//  1. Edge Functions → Deploy a new function → Via Editor → adı: push-mesaj → bu dosyanın tamamını yapıştır → Deploy.
//  2. Fonksiyonun ayarlarında "Verify JWT with legacy secret" seçeneğini KAPAT (çağrıyı veritabanı yapıyor).
//  3. Edge Functions → Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_CONTACT ekle (.env.push.local dosyasından).
//
// Güvenlik: Fonksiyon dışarıdan çağrılsa bile sadece veritabanında GERÇEKTEN var olan ve son 2 dakikada
// gönderilmiş bir mesaj için, o sohbetin üyelerine bildirim gönderir.

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

webpush.setVapidDetails(
  Deno.env.get("VAPID_CONTACT") ?? "mailto:bildirim@looply.app",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const ok = (msg: string) => new Response(msg, { status: 200 });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST bekleniyor", { status: 405 });
  let messageId: string | undefined;
  try {
    messageId = (await req.json())?.message_id;
  } catch {
    return new Response("geçersiz istek", { status: 400 });
  }
  if (!messageId) return new Response("message_id eksik", { status: 400 });

  const { data: m } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, body, post_id, image_path, created_at")
    .eq("id", messageId)
    .maybeSingle();
  if (!m) return ok("mesaj yok");
  if (Date.now() - new Date(m.created_at).getTime() > 2 * 60 * 1000) return ok("eski mesaj");

  const [{ data: conv }, { data: sender }, { data: members }] = await Promise.all([
    supabase.from("conversations").select("id, is_group, name").eq("id", m.conversation_id).maybeSingle(),
    supabase.from("profiles").select("username").eq("id", m.sender_id).maybeSingle(),
    supabase.from("conversation_members").select("user_id").eq("conversation_id", m.conversation_id).neq("user_id", m.sender_id),
  ]);
  const recipients = (members ?? []).map((x) => x.user_id);
  if (!conv || !recipients.length) return ok("alıcı yok");

  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", recipients);
  if (!subs?.length) return ok("abonelik yok");

  const who = sender?.username ?? "Biri";
  const text = m.image_path ? "Fotoğraf gönderdi" : m.post_id && !m.body ? "Bir gönderi paylaştı" : m.body;
  const payload = JSON.stringify({
    title: conv.is_group ? conv.name ?? "Grup" : who,
    body: conv.is_group ? `${who}: ${text}` : text,
    url: `mesajlar/sohbet/?id=${m.conversation_id}`,
    tag: `sohbet-${m.conversation_id}`,
  });

  const gone: string[] = [];
  await Promise.all(
    subs.map((s) =>
      webpush
        .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 })
        .catch((err: { statusCode?: number }) => {
          // Cihaz aboneliği bitmişse temizle.
          if (err?.statusCode === 404 || err?.statusCode === 410) gone.push(s.id);
        }),
    ),
  );
  if (gone.length) await supabase.from("push_subscriptions").delete().in("id", gone);
  return ok(`gönderildi: ${subs.length - gone.length}`);
});
