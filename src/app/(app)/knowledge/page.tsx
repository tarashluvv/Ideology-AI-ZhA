import { KnowledgeView } from "@/components/knowledge/knowledge-view";
import { knowledgeStats, listDocs } from "@/lib/rag";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const [docs, stats] = await Promise.all([listDocs(), knowledgeStats()]);
  return <KnowledgeView initialDocs={docs} initialStats={stats} />;
}
