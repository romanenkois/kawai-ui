# kawai-ui

Accessible, themable Angular components built on signals and CSS design tokens.

**[Live demos and API docs (Storybook)](https://romanenkois.github.io/kawai-ui/)** ·
**[Changelog](https://github.com/romanenkois/kawai-ui/blob/master/projects/kawai-ui/CHANGELOG.md)**
(also in the package as `CHANGELOG.md`)

## Install

```bash
npm install kawai-ui
```

Needs Angular 22.0 or later (`@angular/core` and `@angular/common`).

## Quick start

1. Add the theme stylesheet to your app (details in [Theming](#theming)):

   ```jsonc
   // angular.json → projects.<app>.architect.build.options
   "styles": ["node_modules/kawai-ui/styles/kawai-theme.css", "src/styles.css"]
   ```

2. Import a component and use it:

   ```ts
   import { Component, signal } from '@angular/core';
   import { KawaiAccordionBodyDirective, KawaiAccordionComponent } from 'kawai-ui';

   @Component({
     selector: 'app-faq',
     imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
     template: `
       <kawai-accordion heading="Shipping" [(expanded)]="open">
         <ng-template kawaiAccordionBody>Orders ship within two days.</ng-template>
       </kawai-accordion>
     `,
   })
   export class Faq {
     protected readonly open = signal<boolean>(false);
   }
   ```

Components that show a state you change, such as the accordion's `expanded`, keep it themselves:
a press of its header opens and closes it with no binding at all. Bind it two-way
(`[(expanded)]`) to read or set it from your app, or listen to `(expandedChange)`. A one-way
`[expanded]` decides: when your handler doesn't bind the new value (to keep one section of a group
open, say), the accordion goes back to yours. State only your app knows, such as a button's
`status`, is yours to set.

The checkbox, the multi-select, the number stepper, the segmented control, the select, the slider, the range slider, the switch
and the text field also set their own `value` when the user changes it, so a one-way `[value]` with no handler
doesn't hold them at that value; bind `[(value)]` or a form. They are form controls: they work with Signal Forms
(`[formField]`), reactive forms (`formControlName`, `[formControl]`) and `ngModel`, including
disabled and touched, through Angular's signal form-control contract (no `ControlValueAccessor`).
A value the form writes doesn't emit `valueChange`; only the user's changes do. The forms also pass
in their state: all take `required` and `invalid` (screen readers say "required", and "invalid
entry" once the control is touched; the segmented control says "required" only as a radio group,
its default), and with Signal Forms the stepper's `min`, `max` and `readonly` and the checkbox's
and switch's `readonly` come from the schema (`min(path.guests, 0)`), so don't bind `[min]` next to
`[formField]`. On the checkbox and the switch, `required` means "must be on" only with Signal Forms' `required()`;
reactive forms check that with `Validators.requiredTrue`, which doesn't set it. The multi-select's value is an array, and Signal Forms' `required()` takes an empty one for a value:
add `minLength(path, 1)` to ask for at least one. `maxLength(path, 3)` there, or `[maxLength]` without Signal Forms, also stops the list at three. Link your error
text with `[aria-describedby]` on any of them.

The text field, the select and the multi-select show their own hint and error. The error text is the `message` of a Signal Forms rule
(`required(path.name, { message: 'Give it a name' })`), or the `error` input, which wins and works
without a form too; reactive forms and `ngModel` have no messages, so bind `error` there. Put
`novalidate` on a plain `<form>` with `required` fields, or the browser stops the submit with its own
message first (Angular's form directives, `[formRoot]` included, add it themselves). The error shows
once the field is touched:

```html
<form (submit)="goToTile($event)">
  <kawai-text-field
    label="Go to tile"
    hint="For example 07-mb"
    [error]="tileError()"
    [(value)]="tile"
  >
    <ng-template kawaiTextFieldPrefix><my-icon name="search" aria-hidden="true" /></ng-template>
  </kawai-text-field>
</form>
```

Hint and error sit in the box's bottom border, or below it (`hintPosition`, `errorPosition`). Long
text scrolls sideways, faded at a side where it goes on, except near the caret (the
`--kawai-comp-text-field-fade-size` token; `0px` turns it off); `overflow="grow"` wraps it while Enter still submits the form, and
`lineBreaks` makes it a text area. `maxLength` adds a character counter, and `type="password"` a
show/hide button: set `autocomplete` on passwords (`current-password` or `new-password`).

The checkbox shows its own hint and error under its label, from the same places. `indeterminate`
draws a dash for "some chosen" over its `value`, which stays `true` or `false`: a click clears the
dash and toggles `value`, and the dash comes back while your `[indeterminate]` is still `true`. A box
over a list:

```html
<kawai-checkbox
  label="All"
  [value]="all()"
  [indeterminate]="some()"
  (valueChange)="chooseAll($event)"
/>
```

```ts
private readonly choosable = computed(() => this.rows().filter((row) => !row.disabled));
// `every()` is `true` for an empty list, so ask for at least one row.
readonly all = computed(
  () => this.choosable().length > 0 && this.choosable().every((row) => row.chosen),
);
readonly some = computed(
  () => this.rows().some((row) => row.chosen) && !this.rows().every((row) => row.chosen),
);
```

Put a link beside a checkbox, not in its label: screen readers don't say a label holds one. A label
that has to be read in full wraps with `{ text: 'I accept…', truncate: false }`. For a setting that
takes effect at once, use the switch.

The switch also takes `loading` while your app applies a slow change: a spinner sits on the thumb,
nothing toggles it, and screen readers hear `strings.status.loading` once it has lasted
`statusAnnounceDelay`. Bind `[(value)]` to update at once, or bind `[value]` one way and set it
only once the change has worked: if it fails and you turn `loading` off without setting it, the
switch goes back to your value and emits it in `valueChange`, so ignore a change equal to your own
value:

```ts
protected save(next: boolean): void {
  if (next === this.bounds()) return; // the switch going back after a failure
  this.saving.set(true);
  this.api.saveBounds(next).subscribe({
    next: () => this.bounds.set(next),
    finalize: () => this.saving.set(false),
  });
}
```

## Components and directives

| Name              | Selector                          | What it is                                                                 |
| ----------------- | --------------------------------- | -------------------------------------------------------------------------- |
| Accordion         | `kawai-accordion`                 | [Collapsible section with a header button][accordion]                      |
| Breadcrumbs       | `kawai-breadcrumbs`               | [Path of links or buttons that ends at the current item][breadcrumbs]      |
| Button            | `kawai-button`, `a[kawai-button]` | [Button or button-styled link, with a field label and a status][button]    |
| Checkbox          | `kawai-checkbox`                  | [Labelled checkbox: on, off or some chosen, with hint and error][checkbox] |
| Dropdown          | `kawai-dropdown`                  | [Small window for any content, next to a button or a point][dropdown]      |
| Info panel        | `kawai-info-panel`                | [Titles, text, label/value fields, tables and buttons from data][info]     |
| Menu              | `kawai-menu`                      | [List of actions, by a button or a right-click][menu]                      |
| Multi-select      | `kawai-multi-select`              | [Field that opens a list to choose any number of options from][multi]      |
| Number stepper    | `kawai-number-stepper`            | [Labelled whole-number field with − and + buttons][stepper]                |
| Progress bar      | `kawai-progress-bar`              | [Labelled bar for a long task, with known or unknown progress][progress]   |
| Range slider      | `kawai-range-slider`              | [Slider with two handles that picks a start and an end][range]             |
| Segmented control | `kawai-segmented-control`         | [Row or column of mutually exclusive options, one button each][segmented]  |
| Select            | `kawai-select`                    | [Field that opens a list to choose one option from][select]                |
| Slider            | `kawai-slider`                    | [Slider that picks a number, with an optional field to type in][slider]    |
| Spinner           | `kawai-spinner`                   | [Indeterminate loading indicator, sized from the text around it][spinner]  |
| Switch            | `kawai-switch`                    | [Labelled on/off switch for a setting that applies at once][switch]        |
| Text field        | `kawai-text-field`                | [Labelled text box: one line, growing, password or text area][text-field]  |
| Label             | `kawaiLabel`                      | [The one-line label every component uses, for your own controls][label]    |
| Tooltip           | `kawaiTooltip`                    | [Plain-text tooltip on hover and keyboard focus][tooltip]                  |

[accordion]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-accordion--docs
[breadcrumbs]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-breadcrumbs--docs
[button]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-button--docs
[checkbox]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-checkbox--docs
[dropdown]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-dropdown--docs
[info]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-info-panel--docs
[menu]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-menu--docs
[multi]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-multi-select--docs
[stepper]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-number-stepper--docs
[progress]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-progress-bar--docs
[range]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-range-slider--docs
[segmented]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-segmented-control--docs
[select]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-select--docs
[slider]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-slider--docs
[spinner]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-spinner--docs
[switch]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-switch--docs
[text-field]: https://romanenkois.github.io/kawai-ui/?path=/docs/components-text-field--docs
[label]: https://romanenkois.github.io/kawai-ui/?path=/docs/directives-label--docs
[tooltip]: https://romanenkois.github.io/kawai-ui/?path=/docs/directives-tooltip--docs

The dropdown is opened by `kawaiDropdownTrigger` on your button, or from code. It draws only the
box, and a click inside doesn't close it, so your actions call `hide()`:

```html
<kawai-button [kawaiDropdownTrigger]="actions" aria-label="More actions">⋯</kawai-button>
<kawai-dropdown #actions>
  <kawai-button variant="tertiary" (click)="actions.hide(); rename()">Rename</kawai-button>
</kawai-dropdown>
```

`show({ anchor: { x: event.clientX, y: event.clientY } })` opens it at a point. Opening leaves focus
on the button, and Tab goes in; `autofocus` on a field inside moves it there. Escape, a click
outside, Tab leaving it and a scroll that moves its button close it; `[dismiss]="false"` keeps it
open. It sits in the browser's top layer, above everything. If your app has drawers of its own that
should cover it, set `provideKawaiDefaults({ dropdown: { render: 'inline' } })`; in a scrolling list,
`render="contained"` keeps it inside. Both are drawn at `z-index: 1`
(`--kawai-comp-dropdown-z-index`).

A click in the dropdown or on its button also reaches the elements around it, as clicks do. In a
table row that opens on click, `[stopClicks]="true"` keeps it from the row, or for the whole app
`provideKawaiDefaults({ dropdown: { stopClicks: true } })`.

The menu is a ready-made list of actions in such a window. Give it strings, or objects with an
`actionId` and a `label`, and `action` tells you which was pressed, after the menu has closed:

```html
<kawai-button [kawaiMenuTrigger]="actions" aria-label="More actions">⋯</kawai-button>
<kawai-menu #actions [items]="['Edit', 'Copy', 'Delete']" (action)="run($event)" />
```

An item can be `disabled`, or `danger` for what can't be undone. Objects that keep these elsewhere
need no mapping: `[itemKeys]="{ actionId: 'id', label: 'title' }"`. An `<ng-template [kawaiMenuItem]>`
draws the inside of each item, an icon say; the keyboard and the press stay the menu's.
`[kawaiMenuContextTrigger]="actions"` on any element opens it on a right-click there, and `null`
leaves the browser's own menu. Its `(menuRequested)` says what was asked about, before the menu
opens: `element`, and the `point` of the mouse, `null` for the keyboard. iPhones and some keyboards
can't ask for it at all, so keep a button for the same menu beside it.

The sliders are form controls like the number stepper, without `required` (a slider always has a
value). `value` changes live while dragging; `valueCommit` fires once the user lets go, for slow
work. The slider's bounds are `min` and `max`, which Signal Forms can fill; the range slider's are
`floor` and `ceiling`, which forms never set. `handle` picks the handle's shape, or draw your own:

```html
<kawai-slider label="Volume" handle="pin" [(value)]="volume" (valueCommit)="save($event)" />

<kawai-range-slider label="Price" [ceiling]="500" [(value)]="price">
  <ng-template kawaiRangeSliderHandle let-text="text" let-handle="handle">
    <span class="tag">{{ handle === 'start' ? 'from' : 'to' }} {{ text }}</span>
  </ng-template>
</kawai-range-slider>
```

Breadcrumbs with a `link` are plain links. To open them with the router instead of reloading the
page, handle `linkClicked` (clicks that open a new tab never reach it):

```ts
protected open({ item, event }: KawaiBreadcrumbsLinkClick): void {
  event.preventDefault();
  void this.router.navigateByUrl(item.link);
}
```

The attribute form of the button is only for links (`<a kawai-button routerLink="…">`):
`<button kawai-button>` matches nothing, so write `<kawai-button>` for a button.

## Theming

kawai-ui is styled entirely through CSS custom properties. Import the theme stylesheet once,
before your own styles:

```jsonc
// angular.json → projects.<app>.architect.build.options
"styles": ["node_modules/kawai-ui/styles/kawai-theme.css", "src/styles.css"]
```

or `@import 'kawai-ui/styles/kawai-theme.css';` at the top of your global stylesheet.

Components assume they sit on `--kawai-sys-color-surface`. On it, all text meets WCAG AA; the
lines around controls are fainter than WCAG asks for, unless you turn on
[strong contrast](#contrast).

### Choosing a theme

The library never picks a theme on its own. Set the `kawai-theme` attribute on `<html>` or on
any element to theme that subtree:

| Value       | Result                                              |
| ----------- | --------------------------------------------------- |
| _(not set)_ | light; the OS setting is ignored                    |
| `light`     | light, and `color-scheme: light` for native widgets |
| `dark`      | dark, and `color-scheme: dark`                      |
| `auto`      | follows the OS `prefers-color-scheme`               |

```html
<html kawai-theme="dark">
  …
  <aside kawai-theme="light">…</aside>
</html>
```

Switching, persisting the choice and any toggle UI are up to your app. In a template, bind it
with `[attr.kawai-theme]="theme()"`. The `KAWAI_THEME_ATTRIBUTE` constant and the
`KawaiBuiltInTheme` type are exported for this.

To fade from one theme to the other instead of snapping, switch it with `injectKawaiTheme()`. It
sets the attribute inside a view transition: a crossfade of the page, or with `from` a circle
growing out of the control that was pressed. It doesn't fade on the server, in browsers without
view transitions, under reduced motion or with `motion: 'none'` (below).

```ts
private readonly _theme = injectKawaiTheme(); // in a field initializer

toggle(event: MouseEvent): void {
  void this._theme.set(this.dark() ? 'light' : 'dark', { from: event.currentTarget as Element });
}
```

`target` sets it on another element than `<html>`. Which theme, and remembering it, stays your
app's job.

### Contrast

By default the library draws for looks: faint lines around controls, and see-through glass. For
people who need more, the `kawai-contrast` attribute on `<html>` or any element turns on clear
lines (3:1) in every look, and glass opaque enough to read over anything:

| Value                 | Result                                                                    |
| --------------------- | ------------------------------------------------------------------------- |
| `auto` (or _not set_) | strong while the system asks for more contrast (`prefers-contrast: more`) |
| `strong`              | always strong                                                             |
| `normal`              | never strong                                                              |

```html
<html kawai-contrast="strong">
  …
</html>
```

For a switch in your app's settings, `injectKawaiContrast()` works like `injectKawaiTheme()`: it
writes the attribute with a fade and remembers nothing.

```ts
private readonly _contrast = injectKawaiContrast(); // in a field initializer

protected setContrast(contrast: KawaiContrast): void {
  void this._contrast.set(contrast);
}
```

Faint and strong are about lines and glass. Text on the page meets 4.5:1 at both.

### Tokens

All tokens are prefixed by tier, so names never collide:

| Tier   | Pattern                                                  | Use it to                    |
| ------ | -------------------------------------------------------- | ---------------------------- |
| `ref`  | `--kawai-ref-<light\|dark>-<role>`                       | restyle one mode             |
| `sys`  | `--kawai-sys-<category>-<name>`                          | change a value for all modes |
| `comp` | `--kawai-comp-<component>[-<part>]-<property>[-<state>]` | change one component's sizes |

The full list is exported as `KAWAI_TOKENS` with the `KawaiToken` type.

The tokens sit in `@layer kawai`, so any normal rule in your app wins, whatever its selector
or order. The only style rules in the stylesheet, `.kawai-tooltip`, the focus ring of
truncated text (`[data-kawai-truncated]:focus-visible`), `.kawai-label-truncate` (a grid while the label
has a required mark) with `.kawai-label-text` in it, `.kawai-label-hidden`, and the required mark
(`[data-kawai-required-mark]::after`), are unlayered so global resets don't strip them; override them with a rule at least as specific, loaded after the theme.

```css
/*
 * Restyle a mode. Applies to `light`/`dark` and to `auto` in that mode. Set ref tokens on :root.
 * A color comes with its hover, the text on it (`on-`) and the text in it (`-text`): dark's white
 * `on-primary` couldn't be read on a light pink.
 */
:root {
  --kawai-ref-light-primary: #a3195b;
  --kawai-ref-light-primary-hover: #82144a;
  --kawai-ref-light-primary-text: #a3195b;

  --kawai-ref-dark-primary: #f7a8cb;
  --kawai-ref-dark-primary-hover: #f58dbb;
  --kawai-ref-dark-on-primary: #2b0a1a;
  --kawai-ref-dark-primary-text: #f7a8cb;
}

/* Change a value for every mode, globally or for one subtree. */
:root {
  --kawai-sys-radius-md: 0.75rem;
  --kawai-sys-font-family: 'Nunito', system-ui, sans-serif; /* unset = inherit your app font */
}

/* Change one component's spacing or sizes, globally, for a subtree, or on one instance. */
.sidebar {
  --kawai-comp-accordion-header-padding: 0.5rem 1rem;
}
```

Comp tokens cover lengths: padding, sizes, radii, font sizes, gaps, motion. A component's colors
come from its look and variant (see below), which read `sys` colors, so a theme or a subtree that
changes the `sys` colors recolors every component in it.

`--kawai-sys-color-primary` is for fills, and `--kawai-sys-color-primary-text` for text in the
primary color: one red can't do both in the dark.

### Looks

`look` says what the controls are made of, for one component or the whole app:

| Look     | What it is                                                                   |
| -------- | ---------------------------------------------------------------------------- |
| `plain`  | The default: flat, with faint lines                                          |
| `raised` | Soft shadows in place of lines, so controls stand up from the page           |
| `glass`  | Frosted and see-through, for controls over an image, a map or a colored page |
| your own | See [Looks of your own](#looks-of-your-own)                                  |

```html
<kawai-button look="glass">Play</kawai-button>
```

```ts
provideKawaiDefaults({ look: 'raised' }); // every component below
provideKawaiDefaults({ button: { look: 'raised' } }); // only buttons; beats the shared key at any level
```

The breadcrumbs, the info panel and the spinner have no surface of their own, so they look the same
in all three; only the info panel's buttons follow the look.

**Glass** shows what is behind it, so over a busy backdrop its text and lines can miss WCAG AA.
[Strong contrast](#contrast) makes it nearly opaque, and `prefers-reduced-transparency: reduce` and
forced colors fully. The blur costs frames over a moving backdrop (a canvas, a video): set
`--kawai-sys-glass-backdrop-filter: none` there. A part with a shadow or a blur is its own stacking
context: a popup of yours in the prefix or suffix of a raised or glass field, or in the body of such
an accordion, stays under what follows it unless it opens as a popover or in an overlay. The
library's own popups do.

### Variants and sizes

Every component (and `kawaiTooltip`) takes a `variant` (what the control is for) and a `size` (its
lengths):

```html
<kawai-button>Save</kawai-button>
<kawai-button variant="danger-hollow" size="sm">Remove</kawai-button>
<kawai-switch label="Wireframe" size="lg" [(value)]="wireframe" />
```

- **Variants.** Every built-in look has the same ones, so switching the look changes no variant.
  The button has eight: `primary` (the default), `secondary` and `danger`, each also as `-hollow`,
  outlined instead of filled; `tertiary`, text only; and `bare`, which looks like the text it sits
  in. The tooltip has `primary` and `danger`, the spinner `current` (the text color, its default) and
  `primary`. All others have only `primary`. A variant holds every state (hover, checked, disabled,
  error, …), so statuses work in any of them.
- **Sizes.** `sm`, `md` (the default) and `lg`. Controls share one scale, 24, 32 and 40px tall
  (`--kawai-sys-size-control-sm/md/lg`), so a button and a text field of one size line up. A
  size's values are fallbacks of the comp tokens, so a token still wins. `sm` may be smaller than
  the 24px pointer target WCAG 2.5.8 asks for: using it is your choice.
- **One size for a section:** the shared `size` key sets every component below it. A component's
  own key (`button.size`) beats it at any level.

```ts
provideKawaiDefaults({ size: 'sm' }); // a dense panel
```

Add a variant to a look, or change a built-in one value by value. `extends` starts from another
variant of that look and gives every value you leave out, states included; `class` adds a class to
the host. Without `extends`, a state you leave out takes your own value without that state (no
`hover.background`: the `background`), except disabled, read-only and error, which must not look
idle: those take the component's default variant's colors. So a variant in a new color leaves
`extends` out: with it, the variant would turn back into the other one's color on hover, while
loading and on success, unless it sets those states too.

```ts
provideKawaiDefaults({
  looks: {
    plain: {
      button: {
        brand: {
          color: 'var(--on-brand)',
          background: 'var(--brand)',
          borderColor: 'transparent',
          hover: { background: 'var(--brand-dark)' },
        },
      },
    },
  },
  button: { sizes: { xl: { minSize: '3rem', paddingX: '1.5rem' } } },
});
```

Values are CSS values; use `var(…)` references so a variant follows light and dark mode. Register
the new names so templates and the defaults type-check them, and a typo doesn't compile:

```ts
declare module 'kawai-ui' {
  interface KawaiButtonVariantRegistry {
    brand: true;
  }
  interface KawaiButtonSizeRegistry {
    xl: true;
  }
}
```

A name that is registered but given no values at any level warns in dev mode and falls back to
the name a farther level chose, then to the component's default. The shared `size` key takes any
name one component has registered; the components you didn't define it for fall back the same way.

### Looks of your own

A look is one constant with the components it changes. `extends` names the look everything else comes
from; without it, a component you leave out is drawn as in `plain`.

```ts
const LIME = { background: '#b6ff00', color: '#111111' };

export const NEON = {
  extends: 'glass',
  button: {
    // Changed. Glass's `primary` has colors of its own in these states, so they change too.
    primary: { ...LIME, hover: LIME, loading: LIME, success: LIME },
    // Added. It has no others, so its states follow it.
    laser: { background: '#ff00e5', color: '#111111' },
  },
} as const satisfies KawaiLookOptions;

declare module 'kawai-ui' {
  interface KawaiLookRegistry {
    neon: typeof NEON;
  }
}

provideKawaiDefaults({ looks: { neon: NEON } });
```

Templates then accept `look="neon"`, and with it the variants the look has: `laser`, and all of
glass's. If it is the look of the whole app, say so too, and every `variant` is checked against it
without a `look` on each component:

```ts
declare module 'kawai-ui' {
  interface KawaiAppLook {
    look: 'neon';
  }
}

provideKawaiDefaults({ look: 'neon', looks: { neon: NEON } });
```

Every surface part of a variant (a button's face, a switch's track and thumb, a slider's track,
fill, handle and tooltip, …) takes, next to its colors, `backdropFilter` (a blur behind the part),
`shadow` (`box-shadow`) and `borderGradient` (any CSS gradient drawn as the border, also around a
see-through background), in any state. One set in one state reaches the part's other states, except
disabled, read-only and error, which have none unless you set it there. The tokens the built-in
looks are made of are there to build on: `--kawai-sys-color-tile`, `--kawai-sys-shadow-tile` and
`--kawai-sys-shade-filled` of `raised`, `--kawai-sys-color-glass`, `--kawai-sys-color-glass-hover-layer`
and `--kawai-sys-shadow-glass` of `glass`, and more in `KAWAI_TOKENS`.

Hover paints its background and border over the idle ones and fades them in, so two gradients
fade into each other; a see-through hover color stacks on the idle background. Contrast over your
own blur or gradient is yours to check.

### Read-only and disabled

Outlined means a control can be used, filled means it can't. A read-only one is a flat gray fill
with its text as usual; a disabled one is the same, faded.

- **`readonlyStyle`**, on the checkbox, the switch and the sliders: `locked` (the default) is that gray
  fill. `hollow` keeps the color in the outline and the mark instead. The sliders also take
  `normal` and `track`.
- **`disabledStyle`**, on every component with a label: `control` (the default) fades the control and
  leaves its label readable, `all` fades the label too. A shared key sets it for the app. How much
  still shows is `--kawai-sys-opacity-disabled`.

```ts
provideKawaiDefaults({ disabledStyle: 'all', switch: { readonlyStyle: 'hollow' } });
```

### Motion

Every component (and `kawaiTooltip`) takes `motion`: `subtle` (the default, the motion it always
had), `expressive` or `none`.

- **`expressive`** adds press feedback (a small shrink), entrances (the tooltip fades in and out,
  the text field's and the selects' hint and error fade in, the breadcrumbs' hidden crumbs grow in), the segmented
  control's highlight sliding to the chosen option (in browsers with CSS anchor positioning), the
  dropdown and the menu growing from their button and the selects' lists from their field, the
  button's success check drawing itself and a shake on error, and the number stepper's value rolling after − and +.
- **`none`** stops everything, the spinner and the progress bar's running stripe included.

```ts
provideKawaiDefaults({ motion: 'expressive' }); // every component below
provideKawaiDefaults({ button: { motion: 'none' } }); // only buttons; beats the shared key at any level
```

A component's own `motion` also reaches the parts it renders: its spinner, its inner buttons and
the tooltips it opens (a truncated label's full text, the switch's state). Left out on the
instance, those tooltips follow `tooltip.motion` and the shared key, like any tooltip. A
`kawaiTooltip` you put on a component yourself is yours, and always follows the tooltip chain.

A spinner `shape` that is your own component can't be stopped by the spinner's stylesheet. Read
the spinner's level from `KAWAI_SPINNER_MOTION` and stand still under `none`:

```ts
protected readonly motion = inject(KAWAI_SPINNER_MOTION); // '[class.still]': "motion() === 'none'"
```

Under `prefers-reduced-motion: reduce` the animations are off whatever `motion` says; the spinner
and the running stripe keep a calmer reduced form there. Most durations and easings come from the
`--kawai-comp-<component>-motion-duration` and `-motion-easing` tokens (the progress bar has a
pair each for its `fill` and `stripe`). The button's success check and error shake take
`--kawai-comp-button-mark-motion-duration` and the button's easing. The info panel has no tokens of
its own, since only its link buttons move, and the theme fade of `injectKawaiTheme()` takes
`--kawai-sys-motion-duration-lg`.

### Haptics

Controls can give a short buzz on a phone when the user presses or changes them. It is off by default;
switch it on for every control below a level, or per component or instance with `haptics`:

```ts
provideKawaiDefaults({ haptics: true });
```

`true` uses the browser's vibration, 24 ms each time. **Only Chrome on Android vibrates**: on an iPhone,
in Safari and in Firefox it does nothing. An app installed with Capacitor can play the phone's own
haptics instead, which feel better and work on an iPhone too, with a function:

```ts
import { Haptics, ImpactStyle } from '@capacitor/haptics';

provideKawaiDefaults({ haptics: () => void Haptics.impact({ style: ImpactStyle.Light }) });
```

The function is given what happened (`KawaiHapticKind`), and an object sets a length in milliseconds
(`0`: silent) or a function for the kinds it names:

| Kind                 | When                                                                               |
| -------------------- | ---------------------------------------------------------------------------------- |
| `on`, `off`          | a switch or checkbox was toggled                                                   |
| `select`, `deselect` | an option of a segmented control, select or multi-select was chosen, or taken back |
| `step`, `limit`      | a number stepper or slider moved, or landed on its lowest or highest value         |
| `open`, `close`      | an accordion, dropdown or menu was opened or closed                                |
| `press`              | a button or an item of a menu was pressed                                          |

```ts
provideKawaiDefaults({ haptics: { press: 0 } }); // everything but plain button presses
provideKawaiDefaults({ haptics: true, slider: { haptics: { step: 0 } } }); // sliders at their ends only
provideKawaiDefaults({ haptics: { limit: () => navigator.vibrate?.([24, 50, 24]) } }); // a double buzz
```

Only the user's own action plays, never a change from your code or a form, and nothing while a control
is blocked. At most one plays every 30 ms on the whole page; only `limit` always does.

`true` and `false` only switch haptics on and off, and what plays comes from the nearest number or
function: `[haptics]="true"` on one control of a page that turned them off still plays your app's
function. An object or a function also switches them on, so let your users' own setting, which you
should offer, decide every key and every input you set:

```ts
const haptics = signal(true); // the user's setting

provideKawaiDefaults(
  computed(() => ({
    haptics: haptics(),
    slider: { haptics: haptics() && { step: 0 } },
  })),
);
```

```html
<kawai-range-slider label="Price" [haptics]="haptics() && { step: 0 }" />
```

### Custom themes

A theme is any selector that sets `sys` tokens. Tokens a theme leaves out are inherited from the
enclosing theme:

```css
[kawai-theme='sepia'] {
  color-scheme: light;
  --kawai-sys-color-surface: #f4ecd8;
  --kawai-sys-color-text: #3b2f1e;
  --kawai-sys-color-primary: #8a4b0f;
  --kawai-sys-color-primary-hover: #6e3b0b;
  --kawai-sys-color-primary-text: #8a4b0f; /* text in the primary color */
  --kawai-sys-color-border-normal: #d8caa8; /* not `border`, see below */
  --kawai-sys-color-border-strong: #7a6748;
}
```

Some colors are calculated, so that they follow the [contrast](#contrast). Set what they come from,
never the color itself, which would stop following it:

- **With a `-normal` twin** (`border`, `divider`, `track`, `fill-value`, `raised-switch-off`, and of
  glass `fill`, `fill-strong`, `fill-value`, `tray`, `thumb`, `track` and `switch-off`): the twin,
  `--kawai-sys-color-border-normal`, is the color at normal contrast. At strong, `border`, `divider`
  and `fill-value` are `border-strong`, `track` is `track-strong`, and a raised switch that is off
  is `switch-off`, like in the other looks.
- **Without one**: `border-contrast`, `glass`, `glass-hover`, `glass-hover-layer`, `glass-border` and
  the filled glass colors (`glass-primary`, …) come from the surface, text and button colors.

Prefer `kawai-theme` values for custom themes. Tooltips render at `<body>` (in the browser's top
layer, so they need no z-index) and copy the nearest `kawai-theme` value, but they don't see
tokens set by other selectors on their host's ancestors.

Custom themes are responsible for their own contrast: text colors need 4.5:1 against the
surface colors, focus rings 3:1, and so does `--kawai-sys-color-border-strong`, which
[strong contrast](#contrast) draws lines with. The built-in palettes are checked against these
ratios. Text in the primary color is `primary-text`, not `primary`. A dark custom theme sets every
`--kawai-sys-color-*` token that isn't calculated, the ones a release adds too (the CHANGELOG
lists them): any it leaves out keep their light values.

## Defaults

Components take configuration like layout or tooltip position as inputs. Anything an instance
doesn't set comes from `provideKawaiDefaults()`, so you can set it once for the whole app, and
differently for one route or feature:

```ts
// app.config.ts
providers: [provideKawaiDefaults({ accordion: { layout: { border: false } }, tooltip: { position: 'top' } })];

// a feature component: only what differs there
@Component({ providers: [provideKawaiDefaults({ accordion: { layout: 'separated' } })], … })
```

Each value is resolved from the nearest place that sets it:

**instance input → nearest `provideKawaiDefaults()` → … → app-level `provideKawaiDefaults()` → library defaults**

- Every level is partial. Nested options merge, so `{ layout: { border: false } }` keeps the
  inherited `body` and `innerCorners`.
- `null` turns an option off from that level down, e.g. `{ accordion: { indicator: null } }`. A
  nearer level or an instance can turn it back on.
- Several `provideKawaiDefaults()` calls in one `providers` array stack in order, a later one
  winning field by field, e.g. a shared base config followed by a feature's own.
- Pass a signal instead of an object to change defaults at runtime, e.g. from a user setting.
  Components update live.
- Content such as heading or tooltip text is never a default.
- The library defaults are exported per component, e.g. `KAWAI_ACCORDION_DEFAULTS`.

### Labels

`kawaiLabel` is the label every kawai-ui component uses, and you can put it on your own elements
to label your controls the same way: one line with an ellipsis, the full text in a tooltip while
it is cut off, and an alignment.

```html
<label kawaiLabel="Email" for="email"></label>
<input id="email" />

<span id="range" [kawaiLabel]="{ text: 'Range', align: 'end', truncate: false }"></span>
```

It takes the text or `KawaiLabelOptions` (`text`, `truncate`, `tooltip`, `align`, `position`, `requiredMark`, `requiredMarkWhen`) and writes the
text into its host, replacing any content. The host stays your element, so `for`, `id` and
`aria-labelledby` work as usual. Truncation makes the host `display: block` (the
`.kawai-label-truncate` rule in the theme stylesheet), so give it a width or put it in a grid or
flex column.

Components that pair a label with a control (multi-select, number stepper, segmented control, select, switch, text field, button, progress bar) put it on top
by default, across their full width, so `align` moves it left, centre or right over the control.
`position: 'start'` puts it beside the control in the same line instead, in a column whose width
is the `--kawai-comp-<component>-label-width` token. `position: 'hidden'` leaves it to screen readers
only, with no space kept, and `position: 'border'` puts it in the top border of the text field or the selects. The checkbox has its
label after the box, `position: 'end'`, unless you set another for the whole app. Controls that don't have
`border` or `end` treat them as `top`, so you can set any for the whole app. `position` has no effect on a bare
`kawaiLabel`, which sits where you put it.

A required control has a `*` after its label. It follows the control's own `required`, so a form with a
required validator sets it for you. Reactive forms' `Validators.requiredTrue` doesn't: give a checkbox
or switch that must be on `[Validators.required, Validators.requiredTrue]`. A label too long for its
place is cut off before the mark. Screen readers skip it, since they already say "required". For everyone else, say once what it
means, such as "* required" above the form. `requiredMark` changes or removes it, and `requiredMarkWhen: 'editable'`
hides it while the control is disabled or read-only:

```ts
provideKawaiDefaults({ label: { requiredMark: null } }); // no mark anywhere
provideKawaiDefaults({ label: { requiredMark: '(required)' } }); // your own text
```

It has the label's color; a variant changes that with `label.requiredMarkColor`. The segmented control
has no mark with `semantics: 'toggle'`, where screen readers can't say "required" either. On your own
field, tell its `kawaiLabel`:

```html
<label kawaiLabel="Email" for="email" required></label> <input id="email" required />
```

The `label` key of `provideKawaiDefaults()` sets these options for every label and heading at
once, `kawaiLabel` and component labels alike. A component's own key beats it:

```ts
provideKawaiDefaults({
  label: { align: 'end' }, // every label and heading
  accordion: { heading: { align: 'start' } }, // except accordion headings
});
```

Labels resolve as **instance input → the component's own key (nearest level first) → the shared
`label` key (nearest level first) → library defaults**. So a component key always wins over the
shared key, even when the shared key is set at a nearer level: a route-level `label` doesn't
change a component whose own key is set at the app level.

## Accessibility

- **Truncated text** shows in full in a tooltip on hover. The keyboard reaches it too: text
  inside a control (an accordion heading, a segmented option, a field label) opens when that
  control has keyboard focus, and other clipped text becomes a tab stop while it is clipped. Your
  own `kawaiLabel` counts as a control's when it is its `<label>`, or when the control names it
  through `aria-labelledby` (a button, an input, a `radiogroup` or `listbox`); a heading that
  titles a section or dialog isn't a control's label, so it becomes a tab stop. In a
  dense info panel table that can mean many Tab presses: `truncatedTabStops: false` (on the
  panel or in `provideKawaiDefaults({ infoPanel })`) turns those tab stops off, at the cost that
  keyboard users who can see can't open the tooltips (screen readers still read the full text).
- **Tooltips** open after `showDelay` (300 ms) on hover and at once on keyboard focus, stay open
  while the pointer is on them, and close `hideDelay` (100 ms) after it leaves, or at once on
  Escape. Both delays are tooltip options, so `provideKawaiDefaults({ tooltip: { showDelay: 0 } })`
  changes them app-wide.
- **Landmarks**: an expanded accordion body is a `region` landmark named by its header button.
  Where many accordions sit together, `provideKawaiDefaults({ accordion: { region: false } })`
  (or `region="false"` on one) keeps them out of the landmark list.
- **Heading levels**: the accordion renders `<h2>` and info panel titles `<h3>` by default. Set
  `headingLevel` (on an instance or in `provideKawaiDefaults()`) to fit the page
  outline around them.
- **Breadcrumbs**: a path with any `link` is a navigation landmark and its last crumb the "current
  page"; a path of buttons only is a group. So give the current item of a page path its `link` too.
  Name each path with `aria-label` when a page has several. When the crumb that has focus goes
  away, focus moves to what took its place, unless your app moved it elsewhere. Translate its
  text with `strings` (below).
- **Buttons**: `<kawai-button>` renders its own `<button>`, so ARIA for it goes through the
  button's inputs: `aria-label` (for content that isn't words, such as `×` or an icon),
  `aria-expanded`, `aria-controls`, `aria-haspopup` and `aria-describedby`. Bind them as
  `[aria-expanded]="open"`, not `[attr.aria-expanded]`, which stays on `<kawai-button>` (a
  dev-mode warning says so). Its `focus()` focuses that inner button, e.g. to return focus to a
  menu's trigger. On `<a kawai-button>` the link is the element, so ARIA written on it either way
  stays there.
- **Translating built-in text**: every text the library writes itself (button names such as
  `Decrease {label}`, status announcements, the switch's `On` and `Off`) is in one place, the
  shared `strings` key, by component. Placeholders such as `{label}` (the label text) and
  `{count}` stay as they are, wherever the translation puts them. Translate only the components
  you use: a text you leave out stays in English (`KAWAI_STRINGS_EN`, the library's own, to start
  from). `KawaiStringsFor<…>` checks the translation is complete for the components you name, and
  nothing else, so a new component in a later release never breaks it:

  ```ts
  import { KawaiStringsFor, provideKawaiDefaults } from 'kawai-ui';

  const STRINGS_DE = {
    numberStepper: { decrease: '{label} verringern', increase: '{label} erhöhen' },
    button: { status: { loading: 'Wird geladen', success: 'Fertig', error: 'Fehlgeschlagen' } },
    switch: { on: 'An', off: 'Aus', status: { loading: '{label} wird angewendet' } },
    textField: {
      clear: '{label} leeren',
      counter: { left: 'Zeichen übrig: {count}', over: 'Zeichen zu viel: {count}' },
      password: { show: '{label} anzeigen', hide: '{label} verbergen', shown: '…', hidden: '…' },
    },
  } satisfies KawaiStringsFor<'numberStepper' | 'button' | 'switch' | 'textField'>;

  provideKawaiDefaults({ strings: STRINGS_DE });
  ```

  For a looser check, `satisfies KawaiStringsDefaultsConfig` takes any subset of the texts and
  still catches a misspelt key. A text the library adds to a component you named in
  `KawaiStringsFor` shows up as a compile error, so you can translate it.

  Pass a signal to switch languages live. Each component also takes the same texts as its own
  `strings` input and `<component>.strings` key (`[strings]="{ decrease: 'Less' }"`), which beat
  the shared key at any level.

- **Progress bars**: screen readers don't announce a progress bar that changes, so
  `kawai-progress-bar` says it itself, politely: its label at the start, the value every 25 %,
  reached checkpoints, and `Done` or `Failed`, each with its label (`Copying: 25 %`). `announce`
  changes that (`[announce]="10"`, or `null` when your app announces it). A `value` that goes down
  after going up counts as a new task and is announced from the start. Translate its text with
  `strings` (above) and `format`. Each checkpoint is
  a tab stop, so keep them few; `checkpointStyle` and the `kawaiProgressBarCheckpoint` template
  only change how they look.
- **Contrast**: text on the page meets 4.5:1 (1.4.3). By default the lines around controls don't reach
  the 3:1 of 1.4.11, `raised` has none, and over a busy backdrop text on `glass` can miss 1.4.3: these
  defaults are chosen for their looks. Strong contrast meets both in every look. People who ask their
  system for more contrast get it without your doing anything; where everyone needs AA, set
  `kawai-contrast="strong"` ([Contrast](#contrast)).
- **Read-only and disabled** are told apart from usable by shape, not by color alone: filled, with no
  outline ([Read-only and disabled](#read-only-and-disabled)). Both states are also attributes, so
  screen readers say them. A disabled control is exempt from the contrast minimums and fades, but by
  default its label stays readable; hints and errors never fade.

## License

[Apache-2.0](https://github.com/romanenkois/kawai-ui/blob/master/LICENSE.txt)
