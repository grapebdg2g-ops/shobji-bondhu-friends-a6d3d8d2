import { createFileRoute } from "@tanstack/react-router";
import { AiChatView } from "@/components/krishi/ai-chat-view";

type ChatSearch = { q?: string; send?: boolean };

export const Route = createFileRoute("/ai-bondhu/chat/")({
  // `q` pre-fills the question box (AI hub and home prompt chips). With `send`
  // (home AI search bar) the question is sent once on arrival.
  validateSearch: (s: Record<string, unknown>): ChatSearch => {
    const q = typeof s.q === "string" ? s.q.trim().slice(0, 300) : "";
    if (!q) return {};
    const send = s.send === true || s.send === "true" || s.send === 1 || s.send === "1";
    return send ? { q, send: true } : { q };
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
  const { q, send } = Route.useSearch();
  return <AiChatView initialInput={q} autoSend={send} />;
}
