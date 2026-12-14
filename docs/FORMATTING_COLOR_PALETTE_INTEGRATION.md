# Formatting colour palette integration

Brightdesk Design System provides an optional local palette in `css/formatting-palette.css`, containing 242 neutral swatches for user-defined list content. It is separate from Brightdesk workspace colours and application accents.

Canonical stylesheet: [Brightdesk Design System formatting palette](https://github.com/conz20/Brightdesk-Design-System/blob/main/css/formatting-palette.css).
Usage guide: [FORMATTING_COLOR_PALETTE.md](https://github.com/conz20/Brightdesk-Design-System/blob/main/docs/FORMATTING_COLOR_PALETTE.md).

## Lists use cases

Lists may use the palette for user-defined tags, category labels, table highlights and chart colours where those capabilities exist in the product.

## Product rules

- Keep the palette optional and apply it only to user-authored content.
- Do not use the formatting palette for system status, warning, error, completion or priority semantics.
- Retain product-owned semantic tokens for status and accessibility states.
- Provide meaningful accessible names and contrast checks for labelled chips and text/background pairs.
- Preserve chosen colours in local persistence, import/export and supported backups.
- Do not silently recolour existing lists or tags.

This is integration guidance only; it does not claim that new tag or colour-picker controls have been implemented.