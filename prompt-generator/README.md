# Master Prompt Generator

A six-category, dice-driven writing prompt tool built around the TLC Storyworks Master Prompt Bank.

## Current test build

This branch includes an automated GitHub Pages deployment workflow for the test build.

The test branch is `test/prompt-generator`. The standalone interface lives at `/prompt-generator/` when the repository is served as a static site.

The generator loads the canonical `data/prompts.json` bank and validates the six Core 100 lists before enabling generation. The Core prompt IDs are permanent; the UI never renumbers or edits the source bank.

## Generation

- **Roll the dice** follows the original rules: d6 category count, unique d6 category selection, d4 quantity per category, and d100 prompt selection.
- **Build it myself** lets a writer select one or more categories and choose 1–4 prompts from each.

The generated ingredients are suggestions, not a prescribed premise. Writers decide how to interpret and combine them.

## Prompt controls

- **Keep** marks an ingredient to preserve during a bulk reroll.
- **Lock** protects an ingredient from both individual and bulk rerolls.
- **Reroll** replaces one unlocked ingredient, avoiding IDs already present in that category.
- **Reroll unkept** refreshes every ingredient that is neither kept nor locked.
- **Details** reveals any editorial note attached to the prompt.
- The roll log records the original dice and subsequent rerolls.

New results start unkept and unlocked. The source prompt bank remains unchanged.

## Local testing

Serve the repository root with any static HTTP server, then open `/prompt-generator/`. A server is needed because the page fetches the JSON prompt bank.

Run the data validator and engine tests with Node.js 22 or later:

```sh
node prompt-generator/validate-prompts.js
node --test prompt-generator/engine.test.js
```

The GitHub Actions workflow at `.github/workflows/prompt-generator-test.yml` runs the same checks on pushes to the test branch and on relevant pull requests.

## Not in this phase

The current build is the standalone generator. Host controls, OBS interactive fallback, viewer-only display, saved challenge history, and shareable challenge configurations remain later phases.
