"use client";

import { useSearchParams } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getConversationPeer, getMessages } from "@/lib/api";
import { ChatThread } from "@/components/ChatThread";
import { ErrorState, Spinner } from "@/components/Gate";

export default function ChatPage() {
  const viewer = useViewer();
  const id = useSearchParams().get("id") ?? "";
  const { data, error, reload } = useLoad(() => Promise.all([getConversationPeer(id), getMessages(id)]), [id]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Spinner />;
  if (!data[0]) return <ErrorState title="Sohbet bulunamadı" message="Bu sohbete erişimin yok ya da silinmiş." />;
  return <ChatThread key={id} conversationId={id} viewerId={viewer.id} peer={data[0]} initial={data[1]} />;
}
