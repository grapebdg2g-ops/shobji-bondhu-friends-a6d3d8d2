# Project architecture rules

- Dashboard tool cards: phones keep the original native swipe row (md:hidden); only desktop (md+) mounts the shared Embla carousel with arrows and clickable dots, so mobile behaviour never changes with desktop work.

- Collect news publisher Open Graph images only in the authorized news hook with bounded, validated fetches; reuse posts.image_url and one shared source-link preview across feed surfaces to avoid per-card scraping.
- Fetch daily news site groups concurrently with per-fetch deadlines, filter by the current Dhaka calendar date, and disable optional Gemini Flash thinking only for news selection; avoids stale news and truncated selection JSON without changing other AI features.
- Stage daily news in durable date-unique drafts behind a database preparation lease; prepare via managed auth, publish atomically without AI at the later schedule, and preserve legacy callback auth until retirement. Pause ambiguous failures for admin review to prevent duplicate inference or posts.

- Request push permission only from the dedicated notification action; silently re-register granted devices and retain explicit opt-outs so backend failures never trigger repeat permission prompts.
- Mark a notification delivered after at least one subscribed device succeeds; retain wholly failed/unsubscribed rows, exclude separate senders before selection, and keyset-page the queue so old rows cannot block new alerts or replay successful partial deliveries.

- Resolve dashboard weather through a shared location helper: explicit district selection overrides GPS, then profile location and a labelled fallback; public forecast controls never require a profile or mutate it.

- All AI entry points resolve per-feature settings at request time, preserve disabled rows, and use provider-specific text/audio protocols; prevents successful admin saves from being silently ignored.

- Serve the landing community preview through an anonymous, read-only server function with an explicit field allowlist and bounded latest-post query; never expose private profiles or use admin access for it.

- Keep the introduction, market prices and static crop guides public through the shared public-page matcher and navigation; anonymous database access is read-only for market data, while personal plans and write actions require authentication.

- Fetch reactions for all visible posts under one shared React Query key; this prevents one database request per post while preserving per-post optimistic updates.- Keep `.env` tracked in git (not in .gitignore); the hosted build reads VITE_SUPABASE_* from it — ignoring it breaks the preview with "Missing Supabase environment variable(s)".
- Fetch comment author avatars in one scoped profile query per opened comment section; this avoids one request per comment and keeps profile photos current.
- Fetch visible post author avatars together for each feed surface; this avoids one database query per post while showing current profile photos.

- Lazy-load heavy, below-the-fold or on-demand UI (sheets, large crop data widgets) with React.lazy + Suspense, and use .webp for bundled images; keeps first-load bundles small as features grow.
- Keep crop availability and optional crop imagery in the master catalog, and render crop identity with CropIcon; shared selectors and adapters propagate new crops without duplicate lists.
- Keep pesticide chemistry (IRAC/FRAC, PHI, safety), stage irrigation and IPM rules in src/data/crop-knowledge.ts layered on the master catalog; one lookup serves spray, plan and history views.

- Prices mentioned in posts/comments are captured as community price reports tagged with origin_type/origin_id; one AI extraction per saved post/comment, only for the author.
- Group chat membership changes go through security-definer RPCs (create_group_chat/add_group_members/remove_group_member) that only allow accepted friends; clients never write group_chat_members directly.
- Render crop finance below stage progress inside the plan header in normal page flow, without scroll listeners or sticky positioning; both the toggle and expanded ledger must remain stable and fully scrollable.
- Keep GAP (good agricultural practice) protocol rules in src/data/gap-protocol.ts keyed by Bangla crop name and gated by user_crop_plans.is_gap; GAP checklist completions reuse crop_task_completions with 'gap:' task ids.
- Compute the current crop stage only via `stageAtDay` and harvest start via `firstHarvestDay` (src/lib/crop-stage.ts); master stages are normalized to cover 0..totalDays so every screen agrees.
- Spray harvest-safety (PHI) uses the longest PHI of every offered chemical counted from first harvest, applied to all plans via `applyPhiSafety`; real sprays are recorded in `spray_logs` behind a safety checklist.
- Scale stage timelines to the chosen variety only via scaleGuide/varietyDays (src/lib/crop-timeline.ts), clamped ±30%; keeps every screen and reminder on one timeline.
- Save crop checklist ticks with stableTaskId (src/lib/task-id.ts, title-based) and read them through resolveLegacyTicks + isTaskDone. Legacy `stage::index` ticks are read against the frozen list in src/data/legacy-task-titles.ts (never the current list), and old index-based spray ticks map through src/data/legacy-spray-ids.ts; never edit those two files. Reordering or inserting guide tasks must never move a farmer's tick, and changing spray event ids needs a mapping entry.

- Name every realtime channel with realtimeTopic() (src/lib/realtime-topic.ts) and keep fallback arrays used in hook dependencies stable (e.g. NO_MUTED_IDS); reused topics return a leaving channel and fresh `[]` defaults cause refetch/resubscribe loops.

- Price alerts are evaluated in the database (evaluate_price_alerts, drizzle 0028) on every new prices/govt_prices row and delivered as 'price_alert' notifications, so push reuses the notifications pipeline. SMS goes through public.sms_outbox and the sms-dispatch hook, which sends only when SMS_PROVIDER names a real provider with a key (src/lib/sms.ts); unknown values mean off, and a per-farmer daily cap bounds cost.
- Voice AI: read-aloud goes through SpeakButton/speech-player (device Bangla voice first, then quota-limited Gemini TTS in ≤400-char chunks); live camera diagnosis mints a single-use Gemini Live token locked to the setup on the server (quota fails closed) and streams camera/mic from the browser, so the API key never reaches the phone.
- Keep stage-wise disease/pest guides in src/data/stage-protection.ts (second batch in stage-protection-more.ts, type-only import back) keyed by Bangla crop name with master stage ids; every spray carries an official source (BRRI/BARI/DAE) or the threat gives a no-spray reason, never a guessed dose. Crops covered there get their spray schedule from it via buildSpraySchedule (tomato keeps its IPM schedule). Less common DAE-listed threats live in stage-protection-extra.ts: written once per pest, attached to every crop that DAE lists it for, marked `secondary` so they show in guides and the pesticide page but never create spray reminders.
- Keep beginner step explanations (why / numbered steps / amounts per শতক and বিঘা / cautions / sources) in src/data/task-details.ts (later crops in task-details-more.ts) keyed by Bangla crop name and "stageId::title"; numbers only from BARI/BRRI/BAMIS/BARC pages (capsicum and watermelon use TNAU Agritech with owner approval, labelled as international), spray doses stay in the protection guide, and master task titles are never renamed because plan ticks use them.
- Keep the CSRF request middleware in src/start.ts filtered to server functions; public /api routes authenticate their own callers, so webhooks and schedules stay reachable.
- Render clock-dependent text (greetings, "today") from Asia/Dhaka time on the first render and switch to the device clock only after useHydrated(); avoids server/browser mismatches.
- Scheduled hooks read their target address and secret from public.internal_secrets; never store example or placeholder values there, because every scheduled job then fails silently.
