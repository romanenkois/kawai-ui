# Changelog

Every change apps can notice, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/). Before 1.0, a minor release (0.2.0) may break things
and a patch release (0.2.1) never does, so a `^0.x.y` range only picks up safe updates. Breaking
changes are marked **Breaking**, each with what to change in your app.

## [0.2.0] - Unreleased

### Added

- **Button**: `kawai-button`, a native `<button>` with an optional field label, and
  `a[kawai-button]`, which styles your own link, so `routerLink` and `href` keep working.
  - Variants `primary`, `secondary` (default) and `tertiary`; sizes `sm`, `md` (default) and `lg`,
    which apps change or extend with `provideKawaiDefaults({ button: { sizes } })`.
  - `width`: `content` (default), `full`, or a CSS width such as `12rem`. A percentage is of the
    container.
  - `status`: `loading`, `success` and `error` show a spinner, ✓ or ! in place of the text, each
    announced once in words from `statusLabels` (translatable). The `kawaiButtonLoading`,
    `kawaiButtonSuccess` and `kawaiButtonError` templates replace them.
  - `disabled` and `loading` keep the button focusable (`aria-disabled`) and block clicks and form
    submits; `clicked` never fires then. Inside a `<fieldset disabled>` it looks disabled too.
    `type` defaults to `button`.
  - `aria-label` (a name for an icon or `×`), `aria-expanded`, `aria-controls`, `aria-haspopup` and
    `aria-describedby` are inputs that reach the inner button. Bind them as `[aria-expanded]`:
    `[attr.aria-*]` stays on `<kawai-button>`, and a dev-mode warning says so. On a link, your own
    `[attr.aria-*]` bindings keep working.
  - `focus()` focuses the inner button (or the link), e.g. to return focus to a menu's trigger.
  - `--kawai-comp-button-*` tokens.
- **Spinner**: `kawai-spinner`, an indeterminate loading indicator sized from the text around it.
  With an `aria-label` it is a named `progressbar`; without one it is decorative. Turns 3× slower
  under reduced motion.
- **Theme**: `--kawai-sys-color-on-primary`, `-success`, `-on-success`, `-danger` and `-on-danger`,
  with light and dark values that pass WCAG AA.
- **Info panel**: table columns take `{ label, align, template }`. `align` (`start`, `center`,
  `end`) aligns the whole column; `template` names a projected
  `<ng-template kawaiInfoPanelCell="…">` that renders the column's cells.
- **Info panel**: field values, table cells and row headers take numbers as well as strings.
- **Info panel**: `truncatedTabStops` (default `true`). `false` keeps cut-off text from becoming a
  tab stop, so a dense table doesn't cost a Tab press per cell; keyboard users who can see then
  can't open those tooltips.
- **Accordion**: `region` (default `true`). `false` keeps the body out of the landmark list, for
  pages with many accordions.

### Changed

- **Breaking** **Info panel**: table columns are aligned to the start by default; in 0.1.0 every
  column was aligned to the end. Set `align: 'end'` on number columns:
  `columns: ['Planet', { label: 'Moons', align: 'end' }]`.
- **Breaking** **Accordion**: the landmark moved from the `kawai-accordion` host to its expanded
  body, named by the header button, as the ARIA accordion pattern describes; a collapsed accordion
  is no landmark. Tests or styles that looked for `role="region"` on the host now find the body.
- **Info panel**: link values are generic. `InfoLink<T>` and `InfoItem<T>` take your own value
  type, and `InfoPanelComponent<T>` infers it from `items`, so `linkClicked` emits it. Left out,
  `T` is `string | null`, as in 0.1.0, so untyped items need no change.
- **Tooltip**: on a host that can't take focus (`<kawai-button kawaiTooltip>`), the tooltip
  describes the focused element inside it, so screen readers hear it, also on a disabled button.
- **Tooltip**: a cut-off label opens its tooltip while the control it names (`aria-labelledby`) has
  keyboard focus, instead of becoming a tab stop itself (button, segmented control). Only native
  controls and widget roles (`radiogroup`, `listbox`, `toolbar`, …) count: a heading that titles a
  section or dialog stays a tab stop, as in 0.1.0.
- **Tooltip**: never covers the control its host labels; it opens on the other side instead.
- **Tooltip**: truncation tooltips share one `ResizeObserver` and measure before they write, so
  many truncated texts (info panel cells) cost one layout per render.
- **Peer dependencies**: Angular `^22.0.0` (was `^22.2.0`), checked by building against 22.0.0.

### Fixed

- **Defaults**: several `provideKawaiDefaults()` calls in one `providers` array now stack, a later
  one winning field by field. Before, only the last one counted.
- **Tooltip**: has a visible edge in forced-colors mode (Windows High Contrast).

## [0.1.0] - 2026-11-17

First release.

### Added

- **Accordion** (`kawai-accordion`): collapsible section with a header button inside a heading
  (`headingLevel`) and an animated body; `heading`, `indicator`, `layout` (`attached` or
  `separated`, border, inner corners) and `overflow`; heading, indicator and body templates.
- **Info panel** (`kawai-info-panel`): titles, text, label/value fields with clickable links,
  tables and buttons, rendered from data; `linksOverflow` and `titleLevel`.
- **Number stepper** (`kawai-number-stepper`): labelled whole-number field with − and + buttons
  between `min` and `max`; translatable button names (`decreaseLabel`, `increaseLabel`).
- **Segmented control** (`kawai-segmented-control`): row of mutually exclusive options on native
  radios.
- **Label** (`kawaiLabel`): the one-line label every component uses, with truncation, alignment
  and a full-text tooltip, for your own controls too.
- **Tooltip** (`kawaiTooltip`): plain-text tooltip on hover and keyboard focus, in the top layer.
- **Defaults**: `provideKawaiDefaults()` at app, route and component level, live with signals, and
  a shared `label` key for every label and heading.
- **Theme**: `kawai-ui/styles/kawai-theme.css` with light, dark and auto palettes, and `ref`, `sys`
  and `comp` token tiers.
- **Peer dependencies**: Angular `^22.2.0`.

[0.1.0]: https://www.npmjs.com/package/kawai-ui/v/0.1.0
