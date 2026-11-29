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
  - `tone="danger"` for destructive actions, in any variant: filled, outlined or text only. Set it
    per button; `provideKawaiDefaults()` has no key for it. Styled by the
    `--kawai-comp-button-danger-*` tokens; a status and `disabled` still win over it.
  - `truncate` keeps the content on one line, cut off with an ellipsis, with the full text in a
    tooltip while it is cut off (hover or keyboard focus). Not on a link.
  - `--kawai-comp-button-*` tokens.
- **Spinner**: `kawai-spinner`, an indeterminate loading indicator sized from the text around it.
  With an `aria-label` it is a named `progressbar`; without one it is decorative. Turns 3× slower
  under reduced motion.
- **Theme**: `--kawai-sys-color-on-primary`, `-success`, `-on-success`, `-danger`,
  `-danger-hover` and `-on-danger`, with light and dark values that pass WCAG AA. Custom themes set
  them too: a dark theme that leaves them out gets the light values.
- **Info panel**: table columns take `{ label, align, template }`. `align` (`start`, `center`,
  `end`) aligns the whole column; `template` names a projected
  `<ng-template kawaiInfoPanelCell="…">` that renders the column's cells.
- **Info panel**: field values, table cells and row headers take numbers as well as strings.
- **Info panel**: `truncatedTabStops` (default `true`). `false` keeps cut-off text from becoming a
  tab stop, so a dense table doesn't cost a Tab press per cell; keyboard users who can see then
  can't open those tooltips.
- **Accordion**: `region` (default `true`). `false` keeps the body out of the landmark list, for
  pages with many accordions.
- **Accordion**: `expandedChange` emits the value `expanded` should take, so `[(expanded)]` works.
  `toggled` still fires with it.
- **Accordion**: `disabled`. The header button stays focusable (`aria-disabled`) but never toggles;
  the body keeps its current state.
- **Number stepper**: works as a form control with Signal Forms (`[formField]`), reactive forms
  (`formControlName`, `[formControl]`) and `ngModel`, disabled state included; it is touched when
  focus leaves it. `value` is optional, and `[(value)]` binds it two-way without a form. Give a
  Signal Forms schema `min()` and `max()` as well if the form should validate the limits.
- **Number stepper**: `disabled`. The field is read-only and the buttons do nothing, but both stay
  focusable (`aria-disabled`), so screen readers still find the field and its value.
- **Segmented control**: `deselectable` (default `false`). Pressing the selected option again then
  clears it: `valueChange` emits `null`. Set it per instance; `provideKawaiDefaults()` has no key
  for it, so `null` never reaches a parent that isn't written for it.
- **Segmented control**: works as a form control with Signal Forms (`[formField]`), reactive forms
  (`formControlName`, `[formControl]`) and `ngModel`, disabled state included; it is touched when
  focus leaves it. `value` is optional (default `null`), and `[(value)]` binds it two-way.
- **Segmented control**: `disabled` on the control, and `disabled` on a single option. Disabled
  options stay focusable (`aria-disabled`) and in the arrow-key order, but can't be pressed; a
  pressed one stays pressed.

### Changed

- **Breaking** **Peer dependencies**: `@angular/forms` `^22.0.0` is a new peer dependency, for the
  form support of the number stepper and segmented control. Install it if your app doesn't have
  it yet (`npm install @angular/forms`); Angular CLI apps include it.
- **Breaking** **Info panel**: links and button items are small secondary `kawai-button`s: bold,
  in the small font size, with more padding and the button's hover and focus ring. Long text
  still stays on one line with a tooltip. Restyle them with `--kawai-comp-button-*` set on the
  panel (`kawai-info-panel { --kawai-comp-button-radius: 0 }`).
- **Breaking** **Info panel**: table columns are aligned to the start by default; in 0.1.0 every
  column was aligned to the end. Set `align: 'end'` on number columns:
  `columns: ['Planet', { label: 'Moons', align: 'end' }]`.
- **Breaking** **Accordion**: the landmark moved from the `kawai-accordion` host to its expanded
  body, named by the header button, as the ARIA accordion pattern describes; a collapsed accordion
  is no landmark. Tests or styles that looked for `role="region"` on the host now find the body.
- **Breaking** **Segmented control**: each option is a toggle button (`aria-pressed`) in a group
  named by the label, no longer a native radio. Every option is a Tab stop and Enter or Space
  selects it; the arrow keys no longer change the value. Left and Right move focus between options
  (swapped right to left), Home and End to the first and last, without selecting. Screen readers
  say "toggle button, pressed" instead of "radio button, 2 of 3". Tests that looked for
  `input[type="radio"]` or `:checked` now find `button[aria-pressed="true"]`.
- **Breaking** **Segmented control**: `value` takes `null` (no option pressed), and `valueChange`
  is typed `T | null`. A press only emits `null` with `deselectable` (a form that writes `null`
  emits it too), but a handler that sets a non-null signal, `(valueChange)="range.set($event)"` on
  a `signal<Range>`, no longer compiles: widen the signal to `signal<Range | null>`, or skip
  `null` in a method.
- **Breaking** **Number stepper**: `min` and `max` are renamed `minValue` and `maxValue`, because
  Signal Forms sets a form control's `min` and `max` itself. Write
  `[minValue]="1" [maxValue]="10"` instead of `[min]="1" [max]="10"`.
- **Breaking** **Number stepper**: `value` takes `null`, an empty field, and `valueChange` is typed
  `number | null`. Clearing the field emits `null` at once; in 0.1.0, leaving it empty put the
  last value back. − and + on an empty field start at `minValue`. A handler that sets a
  `signal<number>` no longer compiles: widen it to `signal<number | null>`.
- **Breaking** **Number stepper**, **Segmented control**: they now set their own `value` when the
  user changes it. A one-way `[value]` whose handler ignores a change no longer keeps the old value
  shown, so a parent can't turn a change down that way. Bind `[(value)]` (or update `value` in the
  handler); to stop a change, use `disabled` or validate in a form.
- **Info panel**: link values are generic. `InfoLink<T>` and `InfoItem<T>` take your own value
  type, and `InfoPanelComponent<T>` infers it from `items`, so `linkClicked` emits it. Left out,
  `T` is `string | null`, as in 0.1.0, so untyped items need no change.
- **Tooltip**: on a host that can't take focus (`<kawai-button kawaiTooltip>`), the tooltip
  describes the focused element inside it, so screen readers hear it, also on a disabled button.
- **Tooltip**: a cut-off label opens its tooltip while the control it names (`aria-labelledby`) has
  keyboard focus, instead of becoming a tab stop itself (the button's field label). Only native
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

### Removed

- **Breaking** **Info panel**: the `--kawai-comp-info-panel-button-*` tokens (`padding`,
  `padding-x`, `padding-y`, `border-color`, `radius`, `min-size`, `color`, `color-hover`,
  `background-hover`) and `--kawai-comp-info-panel-focus-ring-color`, now that the panel's links
  and buttons are `kawai-button`s. Set the matching `--kawai-comp-button-*` token on the panel
  instead, e.g. `--kawai-comp-button-padding-x` for `--kawai-comp-info-panel-button-padding-x`.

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
