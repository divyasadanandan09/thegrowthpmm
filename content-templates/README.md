# Content templates (FROZEN, v1, 9 Dec 2026)

Four visual templates for the blog, built on the site design system (`ds-bundle/`: lime fill-only, near-black, Bricolage Grotesque headings, Inter body, Caveat kickers, the grid canvas). Samples of every template are in `samples/`.

**These are frozen.** The weekly blog run fills them with words and never edits them. `npm run check:templates` fails if any template file changes without the lock being updated, and only Divya can ask for that. To change the look: edit the template, re-render `samples/`, show Divya, then run `npm run check:templates -- --update` in the same PR.

| Template | Size | Output | Use it when |
|---|---|---|---|
| `link-image.html` | 1200 x 630 | `public/og/<slug>.png`, set as `image:` in the post | **Every article.** It's the preview card LinkedIn, Slack and X show when the link is shared. |
| `carousel.html` | 1080 x 1350 per slide, PDF | `content-assets/<slug>/linkedin-carousel.pdf` | The article has a framework, steps, stages or a comparison with 3 or more parallel parts. Upload to LinkedIn as a document post. 5 to 8 slides. |
| `social-image.html` | 1080 x 1350 | `content-assets/<slug>/linkedin-image.png` | No carousel, but the post has one strong line or one verified number. `quote` variant (dark) for a line, `stat` variant (light) for a number. |
| `document.html` | A4, PDF | `public/downloads/<slug>.pdf`, linked from the article | The reader would reuse something: a checklist, a brief, a scorecard, a template. Not the article pasted again. 2 to 4 pages. |

At most one LinkedIn visual per article: a carousel **or** a single image, never both. A document only when it earns it (expect it on a minority of articles).

## How to render

1. Write `content-assets/<slug>/spec.json` (words only; see the comment at the top of each template for its fields, and `samples/spec.json` for a full example). `==phrase==` puts the lime highlighter on a phrase, one per title at most.
2. `npm run render:visuals -- content-assets/<slug>/spec.json`
3. Look at `content-assets/<slug>/preview/` before committing.

**Word limits** (the render refuses anything longer, so cut words rather than shrink type): link-image title 12, carousel cover title 8 and sub 12, point title 6 and body 30, list title 7 and 8 per item, quote 14, cta title 6, social quote 14, stat label 4, document title 10. A visual is read mid-scroll, so a long title belongs in the article.

The render also refuses specs that break house rules (dashes, prices, "Head of PMM", "B2B SaaS", 7.35x). Every number on a visual must also be in the article and come from client context section 5 or a cited source.

## Editing in Canva

The templates are code so the weekly run can fill them without a person. If you want to tweak one output by hand, open Canva, choose **Create a design > Import file**, and upload the PDF or PNG. Canva makes it editable. Changes made there don't flow back to the template.
