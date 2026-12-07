# People Also Ask section — Mode H

**Sourcing note, read first.** The skill asks for PAA questions scraped verbatim from Google.
My search tool returns result links and synthesis, **not rendered SERPs**, so I could not read
a live "People Also Ask" box. The ten below are reconstructed from result titles, H2 patterns
across ~30 ranking pages, and the long-tail query work in `seo-output/keyword-intel/`. They are
well-grounded but they are **not verbatim PAA**. Spend ten minutes checking the real box for
"fractional head of product marketing" before publishing, and swap in the exact phrasings.

Ordered awareness → consideration → decision.

---

**1. What does a fractional Head of Product Marketing do?**

A fractional Head of Product Marketing owns the story that connects your product to its market: positioning, messaging, launch strategy, competitive narrative and sales enablement. They work part-time and embedded with your team, usually one to two days a week, rather than advising from outside. The scope matches a full-time Head of PMM — what changes is the commitment, not the seniority. In practice the work starts by finding which of those areas is actually capping growth, because post-PMF companies rarely need all of them fixed at once.

*Keywords: fractional head of product marketing, product marketing leader, positioning, go-to-market*

---

**2. What's the difference between product marketing and growth marketing?**

Product marketing decides what you say and who you say it to; growth marketing decides how to get it in front of more people efficiently. Product marketing owns positioning, messaging, launches and competitive narrative. Growth marketing owns channels, experiments and acquisition economics. They fail in different ways: weak growth marketing means your message doesn't reach enough people, while weak product marketing means it reaches them and doesn't land. If you can't name a working channel yet, hire growth. If you have one and it stopped converting, it's usually product marketing.

*Keywords: product marketing vs growth marketing, PMM, demand generation*

---

**3. When should a startup hire its first product marketer?**

Once you have paying customers who renew and a repeatable reason they buy, but growth has flattened and nobody outside the founder can make positioning decisions. Before that — pre-revenue, or still validating the core product — a product marketer is premature; you need customer conversations instead. The clearest trigger is when Sales starts losing deals on explanation rather than capability, or when you're shipping features faster than you can describe them. Most founders wait past this point, because they've been doing the job themselves and haven't noticed it became one.

*Keywords: first product marketing hire, when to hire a product marketer, post-PMF*

---

**4. What are the signs you need a product marketer?**

Four signs tend to appear together. Growth gets less predictable — the same effort stops moving the numbers. Customers don't grasp your value, so the market defaults to price or to the incumbent. Launches land as announcements, with usage and revenue flat after the release. And every team tells a different story: Sales says one thing, the site says another, Product builds toward a third. If two or more are familiar, the constraint is product marketing rather than the product itself.

*Keywords: signs you need a product marketer, stalled growth, positioning problem*

---

**5. Is a fractional Head of PMM better than a full-time hire?**

Neither is better in the abstract — they fit different stages. A full-time Head of PMM is right once the role genuinely fills five days a week and you can carry salary, equity and a three-to-six-month ramp. Published market data puts that at $180,000–$300,000 all-in. Fractional fits the stretch before that, where the decisions needing a senior person are real but don't add up to a full week. The risk of hiring full-time early isn't just cost; hiring the wrong senior person is more expensive than waiting.

*Keywords: fractional vs full-time PMM, senior PMM salary, part-time head of product marketing*
*`[FILL IN: link the source for the $180k–$300k range]`*

---

**6. How is a fractional PMM different from an agency?**

An agency executes campaigns you brief and is accountable for deliverables. A fractional Head of PMM decides what should be built in the first place and is accountable for whether growth moves. The practical difference shows up when the brief is wrong: an agency will execute it well, and a fractional leader will tell you it's the wrong brief. Agencies make more sense once strategy is settled and you need volume; a fractional leader makes more sense when the strategy is the thing that's broken.

*Keywords: fractional PMM vs agency, product marketing agency, embedded product marketing*

---

**7. What's the difference between a fractional CMO and a fractional product marketer?**

A fractional CMO owns the whole marketing function: demand generation, brand, budget and usually a team. A fractional Head of PMM owns the story — positioning, messaging, launches and sales enablement — and typically has no team to manage. Sequence follows the problem. If nobody can explain what you do, the PMM comes first, because a CMO will build demand against a message that isn't working. If the message is clear and you need a function built around it, the CMO comes first.

*Keywords: fractional CMO vs fractional PMM, marketing leadership, which to hire first*

---

**8. How much does a fractional Head of Product Marketing cost?**

`[BLOCKED — do not publish until the pricing question is resolved. Published market ranges put fractional product marketing retainers at $4,000–$15,000 per month. The site currently says engagements start around $500. Whichever number is right, the two cannot both appear in a market where this question gets asked.]`

*Keywords: fractional PMM cost, fractional product marketing pricing, retainer*

---

**9. How do you measure whether product marketing is working?**

On the numbers the positioning was supposed to move, agreed before the work starts. Usually that means qualified conversion rate, win rate against the specific alternatives you repositioned against, and whether launches now change product usage rather than just generating announcements. Content volume, impressions and share of voice are not evidence that product marketing worked — they're evidence that marketing happened. The useful test at 90 days is whether a metric you named at the start has moved, and whether you can explain why.

*Keywords: product marketing metrics, measuring PMM, 90 day plan*

---

**10. What happens after a fractional engagement ends?**

The positioning, the messaging and the system for maintaining them stay with your team, documented and already in use — which is the reason the work is done embedded rather than delivered as a deck. A handover that only exists as a document decays within a quarter, because nobody was in the room when the decisions were made. Done properly, the team that helped build it can run it, extend it to the next launch, and brief a full-time hire later with something concrete.

*Keywords: fractional engagement handover, knowledge transfer, what happens after*

---

## FAQPage JSON-LD

**Don't hand-write this.** `fractional-head-of-pmm.astro:6` already builds `FAQPage` schema by
mapping over its `faqs` array. Add these as objects in that array and the schema generates
itself — same pattern, no drift between markup and visible content:

```astro
const faqs = [
  { q: "What does a fractional Head of Product Marketing do?", a: "A fractional Head of Product Marketing owns the story that connects…" },
  { q: "What's the difference between product marketing and growth marketing?", a: "…" },
  // …questions 3–10. Omit #8 until pricing is resolved.
];
```

**One caution:** ten FAQs on the pillar plus six on `/faq` means sixteen `Question` entities
across two pages, with overlap. Google ignores duplicate FAQ schema across a site and can treat
heavy duplication as a quality signal. Keep the definitional questions on the pillar and the
commercial ones on `/faq`, and don't repeat a question on both.
