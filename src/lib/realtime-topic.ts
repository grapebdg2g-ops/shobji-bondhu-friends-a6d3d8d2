/**
 * Unique realtime channel topic for one hook/effect instance.
 *
 * supabase.channel(topic) returns the existing channel when the topic is
 * already registered, and removeChannel() only drops it after the server
 * acknowledges the leave. Re-creating a fixed topic right after cleanup (an
 * effect re-run, a quick route change, or the same post shown twice) therefore
 * gets the old, leaving channel back: new callbacks either throw or never fire.
 */
export function realtimeTopic(base: string): string {
  return `${base}-${Math.random().toString(36).slice(2, 10)}`;
}
