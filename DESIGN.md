---
name: Đối Chứng P0 Evidence Workbench
description: A technical conformance sheet for auditing the frozen P0 RAG baseline.
colors:
  paper: "#f4f5f2"
  paper-deep: "#e6e8e3"
  surface: "#ffffff"
  surface-alt: "#f6f7f4"
  ink: "#151719"
  ink-secondary: "#30363c"
  ink-muted: "#56606b"
  rule: "#d4d9d2"
  rule-strong: "#9ba59f"
  utility-blue: "#1c4fd0"
  utility-blue-deep: "#12399b"
  utility-blue-soft: "#e7eefc"
  signal-red: "#b8251b"
  signal-red-ink: "#8f1c14"
  signal-red-soft: "#fbe9e6"
  forest-green: "#0b6b48"
  forest-green-ink: "#075238"
  forest-green-soft: "#e3f2e9"
  borderline-amber: "#8a5300"
  borderline-amber-ink: "#6f4300"
  borderline-amber-soft: "#fbf0d8"
typography:
  display:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Barlow, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  meta:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.utility-blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.utility-blue-deep}"
    textColor: "{colors.surface}"
  report-tab-active:
    backgroundColor: "{colors.utility-blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  run-tab-active:
    backgroundColor: "{colors.utility-blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "6px 10px"
  stamp-pass:
    backgroundColor: "{colors.forest-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "3px 8px"
  stamp-fail:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "3px 8px"
  stamp-warn:
    backgroundColor: "{colors.borderline-amber}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "3px 8px"
  field-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
---

# Design System: Đối Chứng P0 Evidence Workbench

## Overview

**Creative North Star: "The Conformance Sheet"**

This is a working technical conformance sheet for one claim about the P0 baseline: ordinary RAG masks conflicts. The interface behaves like a ruled inspection record, not a marketing dashboard. Evidence columns carry the numbers, rectangular stamps carry the gate verdicts, and a measurement ruler makes the 50% threshold from `docs/decision-p0.md` visible against all three runs. Every element comes from the product's own evidence model: Side A and Side B, run verdicts, retrieval chunks, and the append-only decision log.

The old dark amber/rose dashboard is the anti-reference: glowing blobs, gradient hero text, pill badges, kicker labels, nested cards, and tiny 10-11 px labels are refused. The surface is bright cool paper for a desk-side audit in daylight, with an ink masthead for orientation and utility blue reserved for selection and interactive state. It is dense by design, but every line and border sits on one strict rectangular grid.

**Key Characteristics:**
- Cool paper sheet (`#f4f5f2`) with flat white modules, square corners, and 1px hairline rules.
- Solid ink masthead (`#151719`) with Barlow wordmark and utility blue active report tab.
- Rectangular status stamps and run cells instead of pills or colored dots alone.
- Threshold ruler with 50% notch and min-max range bracket as the primary metric signature.
- Barlow for UI and Vietnamese copy; JetBrains Mono only for numbers, IDs, paths, and chunk text.

## Colors

Restrained palette: cool neutrals carry the sheet; blue, red, green, and amber do semantic jobs only.

### Primary
- **Utility Blue** (`#1c4fd0`): active report tab, active run tab, primary button, focus rings, citation accents, and links.
- **Utility Blue Deep** (`#12399b`): primary button hover and text on blue-soft tinted badges.
- **Utility Blue Soft** (`#e7eefc`): citation and audit badges.

### Semantic
- **Signal Red** (`#b8251b`): masked conflicts, failed gates, below-threshold run values, and high masking bars.
- **Signal Red Ink** (`#8f1c14`): red text on red-soft tints.
- **Signal Red Soft** (`#fbe9e6`): failure badges and soft red tint.
- **Forest Green** (`#0b6b48`): passed gates, surfaced answers, and Side A.
- **Forest Green Ink** (`#075238`): green text on green-soft tints.
- **Forest Green Soft** (`#e3f2e9`): pass badges and Side A soft tint.
- **Borderline Amber** (`#8a5300`): borderline E5, conditional masking, and planted markers.
- **Borderline Amber Ink** (`#6f4300`): amber text on amber-soft tints.
- **Borderline Amber Soft** (`#fbf0d8`): warning badges.

### Neutral
- **Ink** (`#151719`): masthead, headings, primary text, ruler brackets.
- **Ink Secondary** (`#30363c`): supporting body text and table values.
- **Ink Muted** (`#56606b`): metadata, captions, and placeholder text; stays above 4.5:1 on paper and surface.
- **Paper** (`#f4f5f2`): page ground.
- **Paper Deep** (`#e6e8e3`): empty ruler and bar tracks.
- **Surface** (`#ffffff`): sheets, fields, and table rows.
- **Surface Alt** (`#f6f7f4`): gate ledger column and expanded evidence band.
- **Rule** (`#d4d9d2`) and **Rule Strong** (`#9ba59f`): hairlines and control borders.

**The State Colour Rule.** Red, green, and amber appear only where a value has a gate or evidence meaning. They never decorate a background, heading, or neutral container.

## Typography

**Display / Body / Label Fonts:** Barlow (400, 500, 600, 700) for all UI copy including Vietnamese; JetBrains Mono (400, 500, 600) for numbers, identifiers, paths, and code-like chunk text. Both are self-hosted through `next/font` with Vietnamese subsets.

### Hierarchy
- **Display** (Barlow 700, 52px desktop / 34px mobile, line-height 1.04, tracking -0.025em): the single H1 thesis statement, max 19ch.
- **Headline** (Barlow 700, 28px / 24px mobile, line-height 1.1, tracking -0.015em): section titles only.
- **Title** (Barlow 600, 18px, line-height 1.2, tracking -0.01em): gate ledger and chart module headings.
- **Body** (Barlow 400, 15px, line-height 1.45; lead paragraph 16px/1.6, max 62ch): explanatory copy and question text.
- **Label** (Barlow 500, 13px, line-height 1.35): field labels, metadata labels, table text, and controls.
- **Data** (JetBrains Mono 600, 28px, tracking -0.025em): metric values and headline numbers.
- **Meta** (JetBrains Mono 400, 12px, line-height 1.4): chunk IDs, paths, run metadata, and stamps.

**The No-Micro-Label Rule.** No functional text sits below 12px and no tracked uppercase kicker sits above a heading. Labels read at 12-14px in sentence case.

## Layout

The page is a centered 1480px max container with 16px gutters on mobile and 32px on desktop. The hero is a two-column ledger: 1.55fr evidence sheet on the left and a 360px-minimum gate ledger on the right, separated by a full-height 1px rule and stacking at 1023px. Below it, sections stack at 32px intervals. The metric grid uses 3 columns above 1180px, 2 columns to 640px, and 1 column on phones, separated by 1px rule-coloured grid gaps. Breakdowns use the same 3-to-1 grid. Question rows are 20px chevron + flexible text + fixed run strip, with the detail band splitting into two columns above 1280px.

Spacing rhythm: 16px module padding on phone, 20-24px on desktop, 32px hero padding; 8-12px internal group gaps; 32px between major sections. Breakpoints are 640px, 1024px, 1180px, and 1280px.

## Elevation & Depth

Flat. There are no shadows, blurs, glows, or glass panels. Depth comes from tonal layering: cool paper ground, white sheet, a lightly tinted `surface-alt` ledger column and expanded detail band, and 1px rules. The sticky ink masthead anchors the top edge without a shadow.

## Shapes

Zero corner radius everywhere (sheets, stamps, badges, fields, buttons, tabs, run cells). Borders are 1px and full-perimeter or horizontal/vertical rules; there are no one-sided decorative stripes. Status stamps and run cells are crisp rectangles. The ruler is a 14px bordered track with square brackets and a 2px threshold notch.

## Components

**Buttons.** Primary button is utility blue with white 14px text, 40px minimum height, square corners, and 160ms hover to blue-deep. Quiet button is white with a rule-strong border, 36px minimum height, hover border ink-secondary.

**Report Tabs.** Sticky masthead segmented control on an ink-black track. Active tab is utility blue with white 13px text; inactive tabs are transparent with light ink text and hover to #262d33. Buttons carry `role="tab"` and `aria-selected`.

**Run Tabs.** Compact square segmented control inside the answer header: active run is utility blue with white 13px text and `aria-pressed="true"`; inactive runs are white with ink-secondary text and a 160ms hover to paper-deep.

**Stamps and Badges.** Stamps are solid rectangular pass (forest green), fail (signal red), warning (borderline amber), or outlined legacy. Badges are soft-tinted rectangles with matching borders and ink text; no pill shapes. Run strip cells are 20px squares with white run numbers on green/red.

**Fields.** Inputs and selects use white ground, 1px rule-strong border, square corners, 40px height, 14px text, muted placeholder that meets contrast, and a 2px utility blue focus outline.

**Threshold Ruler.** A 0-100% bordered track: red mean fill from zero to mean, an ink min-max bracket above the track, a 2px ink notch at the 50% threshold labelled `50%`, and five mono scale labels. It sits above three equal run columns separated by rules.

**Gate Table.** A ruled table with E1-E6 mono codes, criterion and measured detail, and a right-aligned status stamp per row. Border-top rules separate rows; the verdict headline and E2 stamp sit above in a bordered block.

**Question Rows and Detail Band.** Rows are full-width buttons with chevron, metadata line, question text, and a three-cell run strip plus `x/3 surfaced` or `x/3 đúng`. Expanded detail uses a tinted band with Side A (green label) and Side B (red label), regex accordion, run tabs, model answer block, grade badges, and chunk accordions with side/cited/planted badges.

## Do's and Don'ts

### Do:
- **Do** keep the paper ground `#f4f5f2`, ink `#151719`, and rule `#d4d9d2` as named in the surface direction contract.
- **Do** use 0px radius, 1px borders, and flat tonal layers for every module.
- **Do** reserve utility blue for selection and interaction, and semantic green/red/amber for gate states only.
- **Do** format every number, chunk ID, path, and code in JetBrains Mono with tabular numerals.
- **Do** derive gate stamps, decision copy, and citation details from the selected report JSON.
- **Do** keep body text at 12px minimum, with 65-75ch measure for prose.

### Don't:
- **Don't** reintroduce the old dark glass look, radial glows, gradient text, pill clusters, or card-in-card nesting.
- **Don't** add tracked uppercase eyebrows, section numbers, or hero metric templates above headings.
- **Don't** use one-sided stripe accents, hard offset shadows, or blurred depth on sheets.
- **Don't** use mono as decoration outside data, identifiers, paths, and code.
- **Don't** hardcode a verdict sentence that can contradict the computed stamp.
- **Don't** use Recharts or another chart library when a CSS ruler communicates the three-run comparison more clearly.
