# Book Page Generator · Decoration Library

**Status:** System blueprint and collection template. This is planning/data structure only; the decoration picker, rendering engine, built-in artwork, uploads, and personal library are not implemented yet.

## Purpose

The Decoration Library adds optional artwork and ornaments to generated book pages without tying a writer to one page design. Page design controls (Classic Novel, Modern Minimalist, Gothic Nocturne, Botanical Romance) remain separate from decoration collections. A writer can, for example, use a Botanical Romance page design with a Celestial or Mystery collection.

## Collection families

Collections are grouped for browsing, not locked to a particular page design.

| Family | Collection | Scope |
|---|---|---|
| Nature & beauty | Botanical | Leaves, flowers, vines, branches, natural studies |
| Nature & beauty | Romance | Roses, lace, ribbons, letters, delicate flourishes |
| Classic & archival | Ornamental | Borders, corner pieces, dividers, typographic ornaments |
| Classic & archival | Vintage Print | Engravings, aged illustrations, antique print textures |
| Classic & archival | Mystery | Keys, magnifying glasses, clocks, clues, case-file motifs |
| Dark & atmospheric | Gothic | Gothic architecture, arches, ironwork, ravens, ornate tracery |
| Dark & atmospheric | Horror | Haunted places, unsettling silhouettes, shadows, bones, eerie textures |
| Speculative | Celestial | Stars, moons, constellations, astronomical diagrams |
| Speculative | Sci-Fi | Spacecraft, planets, nebulae, circuitry, schematics, retro-futurist motifs |

The first planned collection set is the nine collections above. **Fantasy, Adventure, Historical Fiction, Western, and Cozy** are future candidates, not part of the initial commitment. Romance is included as a broad visual collection, not as a new page template.

## Separation of concerns

- **Page designs** define the page's overall frame and chapter treatment.
- **Collections** group artwork by visual subject or genre.
- **Assets** are individual reusable images or ornaments with rights/credit metadata.
- **Placements** describe reusable positions such as page corners, top/bottom center, side accents, chapter-heading accent, or background texture.
- **Recommendations** suggest collections/assets for a page design; they never hide or disable other collections.

## Asset record requirements

Every built-in asset must carry:
- Stable ID and display name.
- Collection and descriptive tags.
- Relative asset path and format.
- Useful alt text / accessible description.
- Creator or institution, source title, and direct source/item URL.
- Rights or license statement and a direct rights URL when available.
- Modification note (including “No changes” when applicable).
- Suggested placement, default scale, and optional opacity.
- Design recommendations, with all designs remaining compatible unless an actual technical limitation is documented.

Do not add an image to the built-in library based only on a repository or institution homepage. Verify the individual item page and its reuse terms. Keep a source/rights record even when an asset is public domain.

## Placement vocabulary

Initial placement presets:
- Page corner: top-left, top-right, bottom-left, bottom-right.
- Edge accent: top, bottom, left, right.
- Center accent: top-center, bottom-center, chapter-heading.
- Texture: page-background (subtle, behind text).

Preset placement is the first release. Scale, opacity, rotation, duplicate, and remove controls follow. Free positioning is a later enhancement, not a prerequisite.

## Storage behavior

- User uploads are temporary by default and remain available only in the current browser session unless the user chooses to save them.
- The optional personal library is stored locally in the browser using IndexedDB.
- Built-in assets are shipped with the site and do not require an upload.
- Do not upload manuscript text or user artwork to a server.

## Initial working catalog

The first integrated catalog is stored in `catalog.json`. It currently contains the first five uploaded Rawpixel assets from Botanical, Christmas, Horror, and Romance. Rawpixel item URLs are intentionally marked pending until the exact item pages and license terms are verified. The interface links to Rawpixel in the meantime and displays the pending status rather than implying that item-level attribution is complete.

The first browser implementation provides collection filtering, image selection, placement presets, opacity, canvas rendering, and PNG export integration. The first pass supports one selected decoration at a time; multiple layered assets, scaling/rotation, temporary uploads, and IndexedDB storage remain later enhancements.

## Suggested build order

1. Finalize collection taxonomy, metadata rules, placement vocabulary, and source/rights checklist.
2. Implement the decoration data model and canvas renderer (preview and PNG export must use the same composition). **Initial single-decoration renderer and catalog are now in progress/implemented.**
3. Build the collection picker, asset browsing, design recommendations, and attribution display.
4. Add temporary uploads and basic asset validation.
5. Add placement presets and editing controls (scale, opacity, rotation, duplicate, remove, layer order).
6. Add opt-in IndexedDB personal-library storage and restore/remove management.
7. Complete accessibility, responsive layout, export fidelity, storage-failure handling, and documentation QA.

## Collection authoring template

Use `collection-template.json` as the starter record for new collections. Keep the collection ID stable once assets or user data refer to it. Add a new genre only after deciding its family, scope, tags, and initial asset sourcing plan.

## Asset sourcing checklist

Before an asset is included:
1. Open the direct item/source page.
2. Confirm creator/institution and item title.
3. Confirm the exact rights or license and any attribution requirements.
4. Record the direct source URL and rights URL.
5. Record edits such as crop, recolor, cleanup, or compositing.
6. Prepare useful alt text and check that the image remains legible at book-page scale.
7. Keep a copy of the source record with the asset in the repository.
