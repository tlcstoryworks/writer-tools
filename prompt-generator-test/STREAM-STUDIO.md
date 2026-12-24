# Prompt Generator Stream Studio — Phase 6 test

This is a separate test page. It does not replace the live Prompt Generator.

## Pages

- Host controls: `stream.html?control`
- OBS / Streamlabs display-only source: `stream.html?viewer`
- Interactive OBS fallback: `stream.html?viewer&control=1`

## Phase 5 — Prompt display

- **Single Prompt Card** — one ingredient at a time; Previous / Reveal Next changes the active card.
- **Ingredient Grid** — all ingredients in the current challenge, grouped by category.
- **Rolling Reveal** — one ingredient at a time with a visible progress count.
- Host can roll a challenge, move forward/backward, reroll the active ingredient, change layout, and reset the prompt display.

## Phase 6A — Event controls

The host can set an event title and round label, start a round, advance to the next numbered round, or end the event. The OBS viewer displays the event title and current round above the prompt display. Ending an event pauses the timer and preserves the prompt display.

## Phase 6B — Writing sprint timer

- Presets: 5, 10, 15, 20, 25, 30, 45, and 60 minutes.
- Custom duration: 1–180 minutes.
- Start, pause, resume, and reset controls.
- Countdown is based on a shared end timestamp, so the viewer does not depend on a background interval staying perfectly on time.
- The host receives a completion message when the timer reaches zero. The event remains active until the host ends it or starts another round.
- Starting a new round resets and starts a fresh sprint using the currently selected duration.

## State sharing

The prompt challenge, event details, round, and timer state synchronize through the same-origin `localStorage` key and `BroadcastChannel`. The timer stores its target end time rather than relying on interval ticks, which keeps the countdown aligned across host and viewer tabs.

OBS Browser Source / Streamlabs storage isolation can vary by setup. Test the viewer URL in the actual streaming application before relying on it live. If the Browser Source cannot share storage with the host page, use the interactive fallback or configure the source to use the same browser storage context where supported.

## Test checklist

### Prompt display
- Open host controls and display-only viewer in separate tabs.
- Roll a challenge and confirm the viewer updates.
- Try all three layouts.
- Reveal forward/backward and reroll the active ingredient.
- Reset and confirm the viewer clears.
- Test the interactive fallback independently.

### Event and timer
- Change event title and round label; confirm both appear in the viewer.
- Start a round and confirm the timer begins on both pages.
- Pause, resume, and reset the timer.
- Apply each preset and a custom duration.
- Advance to the next round and confirm the round number increments and timer restarts.
- End the event and confirm the timer pauses while the prompt display remains.
- For a quick completion test, use a one-minute custom duration and let it reach zero.

### OBS / Streamlabs
- Add the display-only URL as a Browser Source.
- Verify transparency, sizing, readable event banner, timer, and live prompt updates.
- Confirm host controls and viewer stay synchronized in the actual streaming application.


## Phase 6C — Prompt type picker

The host can choose a challenge style before rolling:

- Character spark: WHO, WHY, HOW
- Setting spark: WHERE, WHEN, WHAT
- Conflict spark: WHO, WHAT, WHY, HOW
- Mystery / discovery: WHAT, WHERE, WHY, WHEN
- Relationship spark: WHO, WHY, WHEN
- Scene starter: WHO, WHAT, WHEN, WHERE
- Full story mix: the original random 2–6 category dice rules
- Custom mix: any selected combination of categories

For recipe and custom challenges, each selected category can contribute 1–4 prompts. Changing a category or count switches the selection to Custom mix. The selected prompt type is displayed on the OBS viewer. Existing challenges are not changed when the picker is adjusted; settings apply to the next roll. The interactive OBS fallback includes the same picker.


## Phase 7 — Unified monochrome design system

The shared appearance system now defaults to **Silver**, with **Graphite** available as the dark monochrome preset. Both themes use the same neutral design tokens across the homepage, prompt generator, Stream Studio, timer, and countdown tools. Prompt categories remain distinct through six grayscale tones rather than pastel colors. High Contrast remains available as an accessibility preset.

The Stream Studio viewer has also been tightened: reduced card padding, smaller prompt typography, and narrower spacing help more content fit into an OBS Browser Source while keeping text responsive. The interactive fallback retains usable controls and follows the same palette.

### Phase 7 review checklist
- Confirm Silver is the default on the homepage and each tool.
- Open Appearance and switch to Graphite; confirm all surfaces, text, buttons, borders, and category accents remain monochrome.
- Switch back to Silver and confirm the selection persists across pages.
- Review all six category labels on light and dark backgrounds for readability.
- Check the single-card, ingredient-grid, and rolling-reveal OBS layouts at common browser-source sizes.
- Check the interactive fallback controls and event timer in both themes.
- Verify timer and countdown tools inherit the same theme tokens.
