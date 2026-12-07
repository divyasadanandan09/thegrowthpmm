# LLM optimisation — Mode E

Target: `/fractional-head-of-pmm`. The same seven changes apply to `/ai-product-marketing`.

## 1. Headings — statements become questions

| Current H2 | Rewrite | Why |
|---|---|---|
| What a fractional Head of PMM actually is. | **What is a fractional Head of Product Marketing?** | Matches the query verbatim. Your H2 and the user's question should be the same sentence. |
| The signs you need one. | **How do you know you need a fractional Head of PMM?** | Question form; adds the entity so the heading stands alone out of context. |
| Fractional or full-time? | **Fractional or full-time PMM: which should you hire?** | Keeps the comparison, adds the decision verb. |
| Fractional PMM, answered. | Keep — it labels an FAQ block, which is already its own structure. | — |

An AI engine lifting a passage shows the heading above it. "The signs you need one" is
meaningless out of context; "How do you know you need a fractional Head of PMM?" survives the
trip.

## 2. Facts to the front of paragraphs

**Current opening:**
> A fractional Head of Product Marketing is a senior PMM leader who works with you part-time
> and embedded, not from the outside.

This is already correct — definition first. Keep it. The pattern to apply elsewhere: every
section's first sentence should answer its heading without the reader needing the rest.

**Current, in the comparison section:**
> A full-time Head of PMM is the right call once the role is big enough to fill five days a
> week and you can carry the salary, equity, and ramp.

**Rewrite:**
> **Hire full-time once the role genuinely fills five days a week and you can carry salary,
> equity and a three-to-six-month ramp. Hire fractional when it doesn't yet.** For most post-PMF
> teams that day is coming, but it isn't here — and hiring ahead of it is expensive, while
> hiring the wrong senior person is worse.

The decision rule is now the first sentence, in bold, standalone. That's the sentence that
gets quoted.

## 3. Five facts to bold for extraction

Bold these and nothing else on the page — bolding everything extracts nothing:

1. **"A fractional Head of Product Marketing is a senior PMM leader who owns positioning, messaging, launches and go-to-market on a part-time, embedded basis."**
2. **"Hire full-time once the role fills five days a week; hire fractional when it doesn't yet."**
3. **"A full-time senior PMM costs $180,000–$300,000 all-in and takes three to six months to ramp."** `[needs the outbound citation from Snippet C]`
4. **"The four signs: growth got less predictable, customers don't get your value, launches don't drive adoption, every team tells a different story."**
5. **"Experimentation programs I ran generated $11M+ in annual revenue at a Series C neobank."**

## 4. Entity definitions to add

Three terms are used without definition. Each needs a ≤50-word standalone block at first mention:

> **Post-PMF.** A company past product-market fit: paying customers who renew, a repeatable
> reason they buy, and growth that no longer depends on the founder closing every deal. The
> stage where the constraint shifts from "does anyone want this" to "can we explain it at scale."

> **Positioning.** The decision about what market you're in, who you're for, and what you're
> the obvious choice against. It isn't a tagline — it's the choice the tagline expresses.

> **Go-to-market (GTM).** The system that takes a product to buyers: segment, message, channel,
> pricing, sales motion. Product marketing owns the connective tissue between them.

## 5. Processes as numbered lists

"The signs you need one" is currently four cards. Keep the cards visually, but ensure the
underlying markup is a list — engines extract `<ol>`/`<ul>` far more reliably than a grid of
`<div>`s. Same for the diagnostic in Snippet B of the E-E-A-T file: render it as numbered steps.

## 6. Attribution patterns

The page asserts the full-time comparison without sourcing it. Add:

> According to published market data, fractional product marketing retainers run roughly
> $4,000–$15,000 a month, against $180,000–$300,000 all-in for a full-time senior hire.
> `[FILL IN: link the specific source you choose]`

"According to X" gives the engine a clean attribution chain and makes your page the place where
the comparison was *made*, not just asserted.

## 7. Expert perspective section — add this

There's no "what others think" block anywhere on the site. Add one to the pillar:

> **Where practitioners disagree.** Most of the field says hire your first product marketer
> once positioning decisions are stalling because nobody outside the founder can make them.
> A minority argue the first marketing hire should be a full-funnel generalist instead, on the
> grounds that a specialist is wasted before there's a working channel. My read: if you can't
> name your channel yet, they're right. If you can name it and it stopped working, it's a
> positioning problem and a generalist won't find it.

This does three things at once — demonstrates field awareness, gives a genuine disagreement
rather than a strawman, and lands on a position. That combination is what gets a source treated
as authoritative rather than promotional.
