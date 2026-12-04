import { ChatView } from "@/components/chat/chat-view";
import { getChatBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const { defaults, docs, adapters } = await getChatBootstrap();
  return (
    <ChatView
      key="new"
      initialConversation={null}
      defaults={defaults}
      docs={docs}
      adapters={adapters}
    />
  );
}
