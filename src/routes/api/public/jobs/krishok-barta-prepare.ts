import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/jobs/krishok-barta-prepare")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const body = await request.json().catch(() => null);
        if (!z.object({}).strict().safeParse(body).success) return Response.json({ error: "Invalid body" }, { status: 400 });
        const { prepareKrishokBarta } = await import("@/lib/krishok-barta-publisher.server");
        return prepareKrishokBarta();
      },
    },
  },
});