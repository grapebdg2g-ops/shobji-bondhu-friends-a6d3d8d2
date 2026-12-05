import { createFileRoute } from "@tanstack/react-router";
import { isAuthorizedCronRequest, unauthorizedCronResponse } from "@/lib/cron-auth.server";

// pg_cron callbacks (x-cron-secret via public.invoke_cron_hook):
//   07:00 Dhaka  krishok-barta?stage=prepare  -> pick today's news and store the draft
//   08:00 Dhaka  krishok-barta                -> publish the stored draft
export const Route = createFileRoute("/api/public/hooks/krishok-barta")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) return unauthorizedCronResponse();
        const { prepareKrishokBarta, publishKrishokBarta } = await import("@/lib/krishok-barta-publisher.server");
        if (new URL(request.url).searchParams.get("stage") === "prepare") return prepareKrishokBarta();
        return publishKrishokBarta(request);
      },
    },
  },
});
