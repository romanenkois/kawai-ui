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

Components assume they sit on `--kawai-sys-color-surface`; the built-in palettes meet WCAG AA
contrast against it.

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
truncated text (`[data-kawai-truncated]:focus-visible`), `.kawai-label-truncate` and
`.kawai-label-hidden`, are unlayered so global resets don't strip them; override them with a rule at least as specific, loaded after the theme.

```css
/* Restyle a mode. Applies to `light`/`dark` and to `auto` in that mode. Set ref tokens on :root. */
:root {
  --kawai-ref-light-primary: #a3195b;
  --kawai-ref-dark-primary: #f7a8cb;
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
come from its variant (see below), which reads `sys` colors, so a theme or a subtree that changes
the `sys` colors recolors every component in it.

### Variants and sizes

Every component (and `kawaiTooltip`) takes a `variant` (its colors) and a `size` (its lengths),
both names from a registry in `provideKawaiDefaults()`:

```html
<kawai-button variant="primary">Save</kawai-button>
<kawai-button variant="danger-hollow" size="sm">Remove</kawai-button>
<kawai-switch label="Wireframe" size="lg" [(value)]="wireframe" />
```

- **Variants.** Names say the look: `primary`, `secondary` and `danger` are the color, `-hollow`
  outlined instead of filled, `tertiary` the quiet look (text only, or a neutral fill), `bare` a
  button that looks like the text it sits in. Each component ships its own: the button all eight,
  the text field and stepper `primary-hollow`, the spinner `current` (the text color) and
  `primary`, the tooltip `tertiary` and `danger`; ten components also have `glass` (below). A
  variant holds every state (hover, checked, disabled, error, …), so statuses work in any of them.
  Variants hold colors and looks (blur, shadow, gradient border: below); font weight is in a
  variant only where a state changes it (the breadcrumbs' `current.fontWeight`, the segmented
  control's `option.checked.fontWeight`), and a comp token elsewhere
  (`--kawai-comp-button-font-weight`, `--kawai-comp-accordion-header-font-weight`).
- **Sizes.** `sm`, `md` (the default) and `lg`. Controls share one scale, 24, 32 and 40px tall
  (`--kawai-sys-size-control-sm/md/lg`), so a button and a text field of one size line up. A
  size's values are fallbacks of the comp tokens, so a token still wins. `sm` may be smaller than
  the 24px pointer target WCAG 2.5.8 asks for: using it is your choice.
- **One size for a section:** the shared `size` key sets every component below it. A component's
  own key (`button.size`) beats it at any level.

```ts
provideKawaiDefaults({ size: 'sm' }); // a dense panel
```

Add your own, or change a built-in one value by value. `extends` starts from another variant and
gives every value you leave out, states included; `class` adds a class to the host. Without
`extends`, a state you leave out takes your own value without that state (no `hover.background`:
the `background`), except disabled, read-only and error, which must not look idle: those take the
component's default variant's colors.

```ts
provideKawaiDefaults({
  button: {
    variants: {
      brand: {
        extends: 'primary',
        background: 'var(--brand)',
        hover: { background: 'var(--brand-dark)' },
      },
    },
    sizes: { xl: { minSize: '3rem', paddingX: '1.5rem' } },
  },
});
```

Values are CSS values; use `var(…)` references so a variant follows light and dark mode. Register
the new names so templates and the registry type-check them, and a typo doesn't compile:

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

### Glass and looks

The `glass` variant is a frosted, see-through surface for controls over an image or a busy
background, on the accordion, button, checkbox, dropdown, multi-select, number stepper, progress bar, range slider,
segmented control, select, slider, switch, text field and tooltip. Filled parts keep their colors on
it: an on checkbox or switch, the sliders' and the progress bar's fill, and a button's `success` and
`error`.

```html
<kawai-button variant="glass">Play</kawai-button>
```

Glass comes in two levels, set with the `kawai-glass` attribute on `<html>` or any element, like
`kawai-theme`:

| Value                      | Result                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `clear` (default, not set) | a 60% tint with faint hairline borders. The most see-through, but over a busy or matching backdrop text and borders can miss WCAG AA |
| `solid`                    | a 90% tint with real control borders. Keeps 4.5:1 for text and 3:1 for control borders over any backdrop                             |

```html
<html kawai-glass="solid">
  …
</html>
```

`KAWAI_GLASS_ATTRIBUTE` and `KawaiGlassLevel` are exported for this. A tooltip takes the level
of the element it belongs to. Under `prefers-reduced-transparency: reduce` and forced colors both
levels turn opaque, with real borders and no blur. The blur costs frames over a moving backdrop
(a canvas, a video): set `--kawai-sys-glass-backdrop-filter: none` there.

Your own variants can use the same looks. Every surface part of a variant (a button's face, a
switch's track and thumb, a slider's track, fill, handle and tooltip, …) takes, next to its
colors, `backdropFilter` (a blur behind the part), `shadow` (`box-shadow`) and `borderGradient`
(any CSS gradient drawn as the border, also around a see-through background), in any state. A
look set in one state reaches the part's other states, except disabled, read-only and error,
which have none unless you set it there. The glass tokens (`--kawai-sys-color-glass`,
`--kawai-sys-color-glass-hover-layer`, `--kawai-sys-color-glass-edge`,
`--kawai-sys-shadow-glass`, …) are there to build on:

```ts
provideKawaiDefaults({
  button: {
    variants: {
      aurora: {
        extends: 'glass',
        borderGradient:
          'linear-gradient(135deg, var(--kawai-sys-color-primary), var(--kawai-sys-color-secondary))',
      },
    },
  },
});
```

Hover paints its background and border over the idle ones and fades them in, so two gradients
fade into each other; a see-through hover color stacks on the idle background. Contrast over your
own blur or gradient is yours to check. A part that draws looks is its own stacking context: a
popup of yours in a glass text field's prefix or suffix, or in a glass accordion's body, stays
under what follows it unless it opens as a popover or in an overlay.

### Motion

Every component (and `kawaiTooltip`) takes `motion`: `subtle` (the default, the motion it always
had), `expressive` or `none`.

- **`expressive`** adds press feedback (a small shrink), entrances (the tooltip fades in and out,
  the text field's and the selects' hint and error fade in, the breadcrumbs' hidden crumbs grow in), the segmented
  control's highlight sliding to the chosen option (in browsers with CSS anchor positioning), the
  dropdown growing from its button and the selects' lists from their field, the button's success check
  drawing itself and a shake on error, and the number stepper's value rolling after − and +.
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
| `open`, `close`      | an accordion or dropdown was opened or closed                                      |
| `press`              | a button was pressed                                                               |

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
}
```

Prefer `kawai-theme` values for custom themes. Tooltips render at `<body>` (in the browser's top
layer, so they need no z-index) and copy the nearest `kawai-theme` value, but they don't see
tokens set by other selectors on their host's ancestors.

Custom themes are responsible for their own contrast: text colors need 4.5:1 against the
surface colors, borders and focus rings 3:1. The built-in palettes are checked against these
ratios, with one exception: on `surface-hover`, text uses `primary-hover`, not `primary`, as the
components do. A dark custom theme sets every `--kawai-sys-color-*` token, the ones a release adds too
(the CHANGELOG lists them): any it leaves out keep their light values.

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

It takes the text or `KawaiLabelOptions` (`text`, `truncate`, `tooltip`, `align`, `position`) and writes the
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
- **Glass**: the default `clear` glass level is chosen for its look, and over a busy backdrop or
  one close to its tint, text (1.4.3) and control borders (1.4.11) can miss WCAG AA contrast.
  Where you need AA, set `kawai-glass="solid"` ([Glass and looks](#glass-and-looks)).
- **Read-only checkboxes** have no fill, and a dashed border while empty; `readonlyStyle: 'filled'`
  works as on the switch (next).
- **Read-only switches**: a read-only switch stands apart from one that can be used by its
  `readonlyStyle`: `hollow` (the default) draws its thumb as a ring, and `filled` gives every other
  switch's off track a faint fill, so only the read-only one is outlined. Set it once for the app,
  so all switches agree: `provideKawaiDefaults({ switch: { readonlyStyle: 'filled' } })`.

## License

[Apache-2.0](https://github.com/romanenkois/kawai-ui/blob/master/LICENSE.txt)
