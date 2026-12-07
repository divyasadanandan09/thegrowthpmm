# FAQ content for AI search — Mode B

Ten Q&As for `/fractional-head-of-pmm`. The page already has four — **these replace and extend
them.** Each answer is 2–3 sentences, self-contained, and readable without the page around it.

**Q: What is a fractional Head of Product Marketing?**
A: A senior product marketing leader who owns positioning, messaging, launches and go-to-market on a part-time, embedded basis. You get the judgment of someone who has run PMM at scale, pointed at the specific constraint capping your growth, without the cost or ramp of a full-time executive hire.

**Q: When should I hire a fractional Head of PMM instead of a full-time one?**
A: Hire full-time once the role genuinely fills five days a week and you can carry salary, equity and a three-to-six-month ramp. Hire fractional when it doesn't yet — when you have paying customers and real traction, but growth has become less predictable and nobody owns the story connecting Product, Sales and Marketing.

**Q: How is a fractional PMM different from an agency or a consultant?**
A: An agency executes campaigns you brief; a consultant advises from the outside and leaves you the plan. A fractional Head of PMM diagnoses where growth is stalling, decides what to build, and does the work alongside your team — accountable for whether growth moves, not for volume of deliverables.

**Q: What does a fractional Head of PMM engagement cost?**
A: `[BLOCKED: resolve the pricing question before publishing this answer. The current "$500" conflicts with published market ranges of $4,000–$15,000/month and undercuts the seniority the rest of the page establishes.]`

**Q: How many hours a week does a fractional PMM work, and is that enough?**
A: Typically one to two days a week, embedded with your team. It's enough because the constraint on post-PMF growth is usually a small number of decisions nobody senior has made — not a shortage of execution hours. If the work genuinely needs five days a week, you need a full-time hire and I'll tell you.

**Q: What's the difference between a fractional CMO and a fractional product marketer?**
A: A fractional CMO owns the whole marketing function — demand generation, brand, team and budget. A fractional Head of PMM owns the story: positioning, messaging, launches and sales enablement. If your problem is that nobody can explain what you do, you need the PMM first.

**Q: Is it too early to hire a product marketer?**
A: If you're pre-revenue or still validating the core product, yes — you need more customer conversations, not a marketing leader. Once you have paying customers who renew and a repeatable reason they buy, but growth has flattened, that's the window where product marketing moves the number.

**Q: How do you measure whether product marketing is working?**
A: On the metrics the positioning is supposed to move: qualified conversion rate, win rate against the alternatives you repositioned against, and whether launches now change usage rather than just announcing. Not impressions, not content volume. We agree which number we're moving before the work starts.

**Q: What happens when the engagement ends?**
A: The positioning, messaging and the system for running it stay with your team, documented and in use — that's the point of working embedded rather than delivering a deck. Most teams carry it themselves afterwards; some bring me back for the next launch.

**Q: Do you only work with B2B SaaS?**
A: Mostly, because that's where twelve years of the work has been. The constraint I fix — the gap between what a product is worth and how it's explained — shows up outside SaaS too. If you're post-PMF with paying customers and stalled growth, it's worth a conversation.

---

## Numbered list for JSON-LD

The page already generates `FAQPage` schema from its `faqs` array (`fractional-head-of-pmm.astro:6`).
**Extend that array — do not hand-write a second schema block.** The existing pattern keeps
markup and visible content in sync, which is the whole reason it works.

1. Q: What is a fractional Head of Product Marketing? / A: *(above)*
2. Q: When should I hire a fractional Head of PMM instead of a full-time one? / A: *(above)*
3. Q: How is a fractional PMM different from an agency or a consultant? / A: *(above)*
4. Q: What does a fractional Head of PMM engagement cost? / A: **blocked on pricing**
5. Q: How many hours a week does a fractional PMM work, and is that enough? / A: *(above)*
6. Q: What's the difference between a fractional CMO and a fractional product marketer? / A: *(above)*
7. Q: Is it too early to hire a product marketer? / A: *(above)*
8. Q: How do you measure whether product marketing is working? / A: *(above)*
9. Q: What happens when the engagement ends? / A: *(above)*
10. Q: Do you only work with B2B SaaS? / A: *(above)*

**Watch for duplication with `/faq`.** Questions 3, 4 and 10 overlap with answers already on
`/faq`. Two pages carrying near-identical `FAQPage` schema compete with each other. Either
differentiate the answers meaningfully or cut them from one page — my recommendation is to let
`/faq` keep the commercial questions (cost, fit, how we work) and the pillar keep the
definitional ones (what it is, when, versus what).
