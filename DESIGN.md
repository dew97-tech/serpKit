# DESIGN

Design rules for the viewer in `frontend/`. Read this before changing it. If a value is missing, add it here first.

The idea: **show what Google served, and what it did not.** The block map is the navigation, the summary and the one memorable thing on the page. Everything around it is a quiet, familiar tool.

## Color

One rule carries the palette: **blue and green belong to Google's result text, persimmon belongs to SERP KIT.** Result titles are link blue and addresses are green, as on a results page. Persimmon marks what the tool is doing or showing: Run, the current block, a stage in progress, focus.

Tokens live in `frontend/src/styles/tokens.css`. Components never use a literal color.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `table` | `#e8edf0` | `#0f161c` | Page ground |
| `sheet` | `#ffffff` | `#18222b` | Form, result, present blocks |
| `well` | `#f1f5f7` | `#202c36` | Trace track, start page preview, hover |
| `ink` | `#14202b` | `#e9eff3` | Text, finished stages |
| `muted` | `#4c5b68` | `#a6b4bf` | Secondary text |
| `rule` | `#d5dde2` | `#2d3b47` | Lines between rows |
| `control` | `#75838f` | `#73838f` | Field borders, dashed absent blocks |
| `tool` | `#c2370b` | `#ff8a5c` | SERP KIT itself |
| `link` `cite` | blue, green | lighter pair | Result titles, addresses |
| `danger` `warn` | crimson, ochre | lighter pair | Problems, always with words |

No gradients, glass, glow or shadow, except the shadow under a popover.

## Type

Atkinson Hyperlegible Next, with its mono sibling for JSON, codes and locale parameters. It was drawn so that `0 O`, `1 l I` and similar pairs cannot be confused, which is what reading URLs, ranks and codes needs. Both are self-hosted. Japanese uses the system face.

- Body 16px, secondary 15px, nothing below 14px.
- Sentence case. No uppercase labels, no line of small text above a heading.
- Facts are spaced apart. No middle dots, no em dashes.

## Layout

- Form on top, block map (300px) left, sheet right. Below 900px the map becomes a strip that scrolls sideways and sticks to the top.
- Results are rows with lines between them. Never a card inside a card, never a pill.
- The page never scrolls sideways, down to 320px.

## Block map

- One bar per item, up to six. Bar length is the item's text length as a share of the longest one in that block.
- Solid means collected. Dashed means absent, with the reason in words: `Not served`, `Served, not read`, `None`, or `No data` when the page itself was not read.
- The contract does not record where blocks sat on the page. Never present the order as Google's order.

## Run trace

- Times are measured in the viewer from the server's stage events. A stage that only reports `done` gets a mark, not a duration.
- A failed span stays hatched after a retry. An error is never overwritten by the `done` that follows it. A stage still open when the run ends is `Stopped`, not done.

## Motion

Only answers to an action: buttons press to 97%, the copy icon swaps, segments slide, popovers open in under 200ms. No entrance animation, nothing waits for scroll. All off under `prefers-reduced-motion`.

## Copy

Say what happened and what to do next. Name things as the user sees them: market, sample data, not served. Sample data is always labeled as sample data. English and Japanese live side by side in `frontend/src/lib/i18n.ts`.

## Accessibility

WCAG 2.2 AA. Text 4.5:1, control borders 3:1, visible persimmon focus. The map is a `nav` of buttons with `aria-current`. Touch targets are 44px on coarse pointers. Scraped links pass `safeUrl()` before they become an `href`.

## Borrowed components

| Part | From | Changes |
| --- | --- | --- |
| Select, Popover, Segmented Control | affectUI, clean style (MIT) | None. Themed by `--aui-` tokens in `vendor.css` |
| JSON tree | uiarc (MIT) | Plain buttons, translated labels, our tokens |
| Copy icon swap | transitions.dev | Shortened |

Add one only when it does a job the page needs, and map it to the tokens. One icon set: Hugeicons, through `components/Icon.tsx`.
