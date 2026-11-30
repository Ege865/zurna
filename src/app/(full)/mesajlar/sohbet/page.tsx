"use client";

import { useSearchParams } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getConversationInfo, getMessages } from "@/lib/api";
import { ChatThread } from "@/components/ChatThread";
import { ErrorState, Spinner } from "@/components/Gate";

export default function ChatPage() {
  const viewer = useViewer();
  const id = useSearchParams().get("id") ?? "";
  const { data, error, reload } = useLoad(() => Promise.all([getConversationInfo(id), getMessages(id)]), [id]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Spinner />;
  const [info, messages] = data;
  if (!info) return <ErrorState title="Sohbet bulunamadı" message="Bu sohbete erişimin yok, gruptan çıkmış olabilirsin ya da silinmiş." />;
  return <ChatThread key={id} info={info} viewerId={viewer.id} initial={messages} />;
}
