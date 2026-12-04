import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";
import { getChatBootstrap } from "@/lib/bootstrap";
import { getConversation } from "@/lib/conversations";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [conversation, bootstrap] = await Promise.all([getConversation(id), getChatBootstrap()]);
  if (!conversation) notFound();

  return (
    <ChatView
      key={conversation.id}
      initialConversation={conversation}
      defaults={bootstrap.defaults}
      docs={bootstrap.docs}
      adapters={bootstrap.adapters}
    />
  );
}
