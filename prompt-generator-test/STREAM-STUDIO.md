# Prompt Generator Stream Studio — Phase 5 test

This is a separate test page. It does not replace the live Prompt Generator.

## Pages

- Host controls: `stream.html?control`
- OBS / Streamlabs display-only source: `stream.html?viewer`
- Interactive OBS fallback: `stream.html?viewer&control=1`

## Layouts

- **Single Prompt Card** — one ingredient at a time; Previous / Reveal Next changes the active card.
- **Ingredient Grid** — all ingredients in the current challenge, grouped by category.
- **Rolling Reveal** — one ingredient at a time with a visible progress count.

## Host controls

Roll a challenge, move forward/backward through ingredients, reroll the active ingredient, change the display layout, or reset the viewer. The prompt bank and dice engine are shared with the test generator.

## State sharing

The first implementation synchronizes same-origin pages with `localStorage` and `BroadcastChannel`. This should work between ordinary browser tabs on the same browser profile. OBS Browser Source / Streamlabs storage isolation can vary by setup, so test the viewer URL in the actual streaming application before relying on it live.

The interactive fallback URL includes its own Roll, Reveal, Previous, Reroll, and Reset controls. Use it when you want the Browser Source itself to operate the generator without a separate host page.

## Test checklist

- Open host controls and display-only viewer in separate tabs.
- Roll a challenge and confirm the viewer updates.
- Try all three layouts.
- Reveal forward/backward and reroll the active ingredient.
- Reset and confirm the viewer clears.
- Test the interactive fallback independently.
- Add the display-only URL as an OBS / Streamlabs Browser Source and verify transparency, sizing, and live updates.
