-- Undo checklist ticks that were saved on the wrong task.
-- Old ticks were stored by list position (`stage::index`). On Dec 7 new tasks were inserted
-- into some stages, so an old position started pointing at a different task, and the plan
-- page's one-time upgrade re-saved that wrong task under its stable ID. The app now reads
-- old ticks through a frozen snapshot of the old list (src/data/legacy-task-titles.ts).
-- This removes only the wrongly re-saved rows: the stable-ID row for the task that now sits
-- at that position, saved after the insertion, in a plan that has the old position tick,
-- unless another old tick genuinely meant that same task. Generated from the guide history.
WITH wrong(crop_type, legacy_id, bad_id, keep_if) AS (
  VALUES
  ('আমন ধান', 'vegetative::1', 'vegetative::t1y68vjp', ARRAY[]::text[]),
  ('টমেটো', 'fruit-dev::1', 'fruit-dev::t35jb0d', ARRAY[]::text[]),
  ('টমেটো', 'fruit-dev::2', 'fruit-dev::tbnubr1', ARRAY['fruit-dev::1']::text[]),
  ('ফুলকপি', 'transplanting::1', 'transplanting::t1bpeys7', ARRAY[]::text[]),
  ('বেগুন', 'vegetative::0', 'vegetative::t11otftf', ARRAY[]::text[]),
  ('বেগুন', 'vegetative::1', 'vegetative::tpuvh8f', ARRAY['vegetative::0']::text[]),
  ('মরিচ', 'flowering::1', 'flowering::t35jb0d', ARRAY[]::text[]),
  ('শসা', 'vegetative::1', 'vegetative::tqmdke9', ARRAY[]::text[]),
  ('শসা', 'vegetative::2', 'vegetative::tzorkub', ARRAY[]::text[]),
  ('করলা', 'vegetative::1', 'vegetative::tzorkub', ARRAY[]::text[]),
  ('পটল', 'vegetative::1', 'vegetative::tzorkub', ARRAY[]::text[]),
  ('বরবটি', 'vegetative::1', 'vegetative::tzorkub', ARRAY[]::text[]),
  ('হলুদ', 'vegetative::1', 'vegetative::t1j2ilxd', ARRAY[]::text[]),
  ('পেঁয়াজ', 'vegetative::1', 'vegetative::tqmdke9', ARRAY[]::text[]),
  ('পেঁয়াজ', 'vegetative::2', 'vegetative::t30ms5g', ARRAY['vegetative::1']::text[])

)
DELETE FROM public.crop_task_completions c
USING public.user_crop_plans p, wrong w
WHERE c.plan_id = p.id
  AND p.crop_type = w.crop_type
  AND c.task_id = w.bad_id
  AND c.completed_at >= '2026-12-07 14:00:00+00'
  AND EXISTS (
    SELECT 1 FROM public.crop_task_completions l
    WHERE l.plan_id = c.plan_id AND l.task_id = w.legacy_id
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.crop_task_completions k
    WHERE k.plan_id = c.plan_id AND k.task_id = ANY (w.keep_if)
  );
