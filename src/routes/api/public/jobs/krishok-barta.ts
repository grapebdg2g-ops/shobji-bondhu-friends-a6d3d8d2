import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/jobs/krishok-barta")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const body = await request.json().catch(() => null);
        if (!z.object({}).strict().safeParse(body).success) return Response.json({ error: "Invalid body" }, { status: 400 });
        const { publishKrishokBarta } = await import("@/lib/krishok-barta-publisher.server");
        return publishKrishokBarta(request);
      },
    },
  },
});