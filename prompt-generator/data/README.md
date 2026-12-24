# Prompt Generator data

This folder contains the structured Master Prompt Bank used by the TLC Storyworks Prompt Generator.

## Source of truth

- `prompts.json` is the canonical prompt dataset.
- Category order is WHO, WHAT, WHEN, WHERE, WHY, HOW.
- Each Core category contains exactly 100 active prompts.
- Prompt IDs are permanent: `CATEGORY-001` through `CATEGORY-100`.
- Entries beyond the approved Core 100 remain in `reserve` with their original category numbers and are not eligible for Core rolls.

## Entry fields

| Field | Meaning |
|---|---|
| `id` | Permanent identifier, e.g. `WHO-018` |
| `category` | One of the six category codes |
| `number` | Original one-based number within that category |
| `prompt` | Display text |
| `subcategory` | Original subcategory |
| `tags` | Thematic tags for cross-category discovery |
| `notes` | Optional explanatory note |
| `pool` | `core` or `reserve` |
| `active` | Whether the entry belongs to the active Core 100 |

## Editorial rules

- Do not alphabetize, silently renumber, or deduplicate entries.
- Similar or repeated words in different categories are intentional and remain distinct.
- A future correction to wording or metadata must not change an entry's ID or number.
- Reserve entries do not replace Core entries.
- Additions to the Core 100 require an explicit versioned decision.

The initial dataset preserves the supplied wording, subcategories, tags, and notes. The two agreed additions are WHEN #100 “After the storm” and WHY #100 “Revenge”.
