import DOMPurify from "dompurify";

/** Fallback when no DOM is available (server rendering): drop tag-like runs only. */
const stripTags = (input: string) => input.replace(/<\/?[a-zA-Z!][^>]*>/g, "");

/**
 * Strips all HTML tags and trims whitespace, returning plain text.
 * Use on every user-supplied string before persisting to the database.
 *
 * Returns the text content, not serialized HTML: DOMPurify's string output
 * escapes characters, so a farmer typing "দাম <৫০ টাকা" was saved as
 * "দাম &lt;৫০ টাকা" and shown that way. React escapes text when rendering.
 */
export const sanitize = (input: string): string => {
  if (typeof input !== "string") return "";
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (!DOMPurify.isSupported) return stripTags(trimmed).trim();
  const fragment = DOMPurify.sanitize(trimmed, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    RETURN_DOM_FRAGMENT: true,
  });
  return (fragment?.textContent ?? "").trim();
};

export const sanitizeOptional = (input: string | null | undefined): string | null => {
  if (!input) return null;
  const out = sanitize(input);
  return out.length ? out : null;
};
