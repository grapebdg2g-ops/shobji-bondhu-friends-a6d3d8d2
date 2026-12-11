# Vercel-এ অ্যাপ চালানো (নিজের Supabase সহ)

এই রিপো এখন তিন জায়গাতেই বিল্ড হয়: Lovable (Cloudflare), Vercel, আর নিজের Node সার্ভার।
Lovable-এ যেমন চলছিল তেমনই চলবে; নিচের ধাপগুলো শুধু Vercel-এ চালানোর জন্য।

## কোডে যা বদলানো হয়েছে

- `vite.config.ts`: `cloudflare:workers` এক্সটার্নাল, তাই Vercel/Node বিল্ড আর ভাঙে না।
  Vercel-এ বিল্ড হলে nitro নিজেই Vercel চিনে `.vercel/output` বানায়, আলাদা সেটিং লাগে না।
- Google লগইন: `*.lovable.app`-এ আগের মতো Lovable-এর মাধ্যমে; অন্য যেকোনো ডোমেইনে Supabase-এর নিজের Google লগইন।
- AI: `LOVABLE_API_KEY` না থাকলে Lovable gateway-র ফিচারগুলো সরাসরি Gemini (`GEMINI_API_KEY`) দিয়ে চলে।
- নির্ধারিত কাজ (pg_cron): অ্যাপের ঠিকানা এখন ডাটাবেসে সেট করা যায় (`drizzle/migrations/0042_cron_hook_base_url.sql`)।

## Vercel সেটআপ (একবার)

1. Vercel → Add New → Project → এই GitHub রিপো বেছে নিন। Framework: "Other" রাখলেই হবে।
   Build Command: `vite build` (ডিফল্ট `npm run build` একই), Output: ফাঁকা রাখুন।
2. Settings → Environment Variables-এ বসান (মান নতুন Supabase প্রজেক্ট থেকে):
   - `VITE_SUPABASE_URL`, `SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` = anon / publishable key
   - `VITE_SUPABASE_PROJECT_ID`, `SUPABASE_PROJECT_ID`
   - `SUPABASE_SERVICE_ROLE_KEY` (গোপন)
   - `CRON_SECRET` (গোপন, ডাটাবেসের `internal_secrets`-এর সাথে একই মান)
   - `GEMINI_API_KEY`
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (পুশ নোটিফিকেশন; পুরোনো মানই দিন, নইলে পুরোনো সাবস্ক্রিপশন কাজ করবে না)
   - দরকার হলে `TORVEAI_API_KEY`, `SMS_PROVIDER`, `SMS_API_KEY`
   রিপোর `.env` ফাইলে এখনো Lovable Cloud-এর ঠিকানা আছে; Vercel-এর ভেরিয়েবল সেটার উপরে বসে।
3. Deploy চাপুন।

## Supabase সেটআপ (নতুন প্রজেক্টে)

1. Authentication → URL Configuration: Site URL = Vercel ঠিকানা; Redirect URLs-এ `https://<আপনার-ডোমেইন>/**` যোগ করুন।
2. Authentication → Providers → Google চালু করুন (Google Cloud Console-এ OAuth Client বানিয়ে Client ID/Secret দিন,
   আর Google-এর Authorized redirect URI-তে `https://<project-ref>.supabase.co/auth/v1/callback` দিন)।
3. Phone OTP ব্যবহার করলে Authentication → Providers → Phone-এ SMS প্রোভাইডার সেট করুন।
4. SQL Editor-এ:
   ```sql
   select public.set_cron_secret('<CRON_SECRET-এর মান>');
   select public.set_app_base_url('https://<আপনার-vercel-ডোমেইন>');
   select jobname, schedule, command from cron.job order by jobname;
   ```
   শেষ লাইনের তালিকায় দেখুন কৃষক বার্তা প্রকাশ (০৮:০০) আর `push-notifications` জব আছে কিনা।
   এগুলো আগে Lovable-এর "managed job" ছিল, রিপোতে নেই, তাই নতুন ডাটাবেসে না থাকলে যোগ করতে হবে
   (একই কাজ দুবার যেন না চলে খেয়াল রাখুন)।

## Vercel সম্পর্কে জেনে রাখুন

- Hobby (ফ্রি) প্ল্যান ব্যক্তিগত/অবাণিজ্যিক কাজের জন্য; বিজ্ঞাপন বা বিক্রি থাকলে Pro লাগে।
- সার্ভার ফাংশনের সময়সীমা আছে; কৃষক বার্তা প্রস্তুতি (~৮ সেকেন্ড) সীমার ভেতরে।
- নিজের সার্ভারে নিতে চাইলে: `NITRO_PRESET=node-server npx vite build`, তারপর `node .output/server/index.mjs`।
