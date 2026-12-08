import { createFileRoute } from "@tanstack/react-router";
import { AiChatView } from "@/components/krishi/ai-chat-view";

type ChatSearch = { q?: string };

export const Route = createFileRoute("/ai-bondhu/chat/")({
  // `q` pre-fills the question box (from the AI hub and home prompt chips); it is never auto-sent.
  validateSearch: (s: Record<string, unknown>): ChatSearch => {
    const q = typeof s.q === "string" ? s.q.trim().slice(0, 300) : "";
    return q ? { q } : {};
  },
  component: NewChat,
  head: () => ({
    meta: [
      { title: "নতুন AI চ্যাট — কৃষক বন্ধু" },
      {
        name: "description",
        content: "কৃষি বিষয়ক প্রশ্ন করুন এবং কৃষক বন্ধুর AI সহকারীর উত্তর পড়ুন।",
      },
      { property: "og:title", content: "নতুন AI চ্যাট — কৃষক বন্ধু" },
      {
        property: "og:description",
        content: "কৃষি বিষয়ক প্রশ্ন করুন এবং কৃষক বন্ধুর AI সহকারীর উত্তর পড়ুন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function NewChat() {
  const { q } = Route.useSearch();
  return <AiChatView initialInput={q} />;
}
