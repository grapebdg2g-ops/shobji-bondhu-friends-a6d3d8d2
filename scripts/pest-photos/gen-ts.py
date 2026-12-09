# Regenerate the imports/meta block of src/data/pest-photos.ts from photo-meta.json.
import json, re, html
root = __file__.rsplit("/scripts/", 1)[0]
meta = json.load(open(f"{root}/scripts/pest-photos/photo-meta.json"))
overrides = json.load(open(f"{root}/scripts/pest-photos/credit-overrides.json")) if __import__("os").path.exists(f"{root}/scripts/pest-photos/credit-overrides.json") else {}
def ident(k): return "p_" + re.sub(r"[^a-z0-9]", "_", k)
imports, entries = [], []
for k in sorted(meta):
    v = meta[k]
    credit = overrides.get(k) or html.unescape(v["artist"]) or html.unescape(v["credit"]) or "Wikimedia Commons"
    credit = re.sub(r"\s+", " ", credit).strip()[:90]
    imports.append(f'import {ident(k)} from "@/assets/pests/{k}.webp";')
    entries.append(f'  "{k}": {{ src: {ident(k)}, credit: {json.dumps(credit, ensure_ascii=False)}, license: {json.dumps(v["license"])}, url: {json.dumps(v["page"])} }},')
p = f"{root}/src/data/pest-photos.ts"
s = open(p).read()
s = re.sub(r"// @generated-imports-start\n.*?// @generated-imports-end", "// @generated-imports-start\n" + "\n".join(imports) + "\n// @generated-imports-end", s, flags=re.S)
s = re.sub(r"  // @generated-meta-start\n.*?  // @generated-meta-end", "  // @generated-meta-start\n" + "\n".join(entries) + "\n  // @generated-meta-end", s, flags=re.S)
open(p, "w").write(s)
print(len(meta), "photos")

lines = ["# Pest and disease photo credits", "",
         "Real photos from Wikimedia Commons, shown in the pesticide guide (/ai-bondhu/pesticide).",
         "Changes: resized to at most 720 px and saved as WebP (a few cropped to the subject).",
         "Photos under CC BY-SA keep that licence for these resized copies.", ""]
for k in sorted(meta):
    v = meta[k]
    credit = overrides.get(k) or html.unescape(v["artist"]) or html.unescape(v["credit"]) or "Wikimedia Commons"
    credit = re.sub(r"\s+", " ", credit).strip()
    lines.append(f"- `{k}.webp`: {credit}, {v['license']}, {v['page']}")
open(f"{root}/src/assets/pests/CREDITS.md", "w").write("\n".join(lines) + "\n")
