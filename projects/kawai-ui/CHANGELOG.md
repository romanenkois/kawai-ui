# Changelog

Every change apps can notice, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/). Before 1.0, a minor release (0.2.0) may break things
and a patch release (0.2.1) never does, so a `^0.x.y` range only picks up safe updates. Breaking
changes are marked **Breaking**, each with what to change in your app.

## [0.5.0] - Unreleased

### Added

- **Accordion**: the variant value `dividerColor`, a line between the header and the body. The built-in
  ones have none.
- **Checkbox**: `kawai-checkbox`, a native checkbox with its label: "I accept the terms" in a form, a
  row of a list, or the box over them that shows "some chosen". A click on it or its label, Space and
  Enter toggle it; Enter never submits a surrounding form. For a setting that applies at once, use the
  switch.
  - A form control like the switch: bind `[(value)]`, or use it with Signal Forms (`[formField]`),
    reactive forms or `ngModel`. It takes `disabled`, `readonly`, `required`, `invalid`, `touched` and
    `errors`, emits `touch`, and `focus()` focuses it. `required` means "must be on" only with Signal
    Forms' `required()`; reactive forms check that with `Validators.requiredTrue`, which doesn't set
    it. `aria-describedby` is an input that reaches the checkbox.
  - `indeterminate`: a dash for "some chosen" over `value`, which stays `true` or `false`. A click
    clears it, toggles `value` and emits `indeterminateChange`; the dash comes back, without emitting,
    while a one-way `[indeterminate]` is still `true`.
  - `label`: the text or label options, after the box (`position: 'end'`), on one line with a tooltip
    once it is cut off; `truncate: false` wraps it. Put a link beside the checkbox, not in its label.
  - `hint` and `error` show under the label. The error, your own or the first message of a Signal
    Forms field, shows once the checkbox is touched and gives the box a red border.
  - `disabled` and `readonly` keep it focusable and block every toggle. `readonlyStyle` says how
    read-only stands apart: `locked` (default) is a flat gray box with no outline; `hollow` has no
    fill, and a dashed border while empty.
  - `<ng-template kawaiCheckboxMark let-state>` (`KawaiCheckboxMarkDirective`) draws your own mark in
    place of the check and the dash; `state` is `checked` or `indeterminate`.
  - `look` and `disabledStyle` as on every control. `size`: `sm`, `md` (default) or `lg`, boxes of 16, 20
    and 24px; `sm` is smaller than the 24px pointer target WCAG 2.5.8 asks for. `motion`:
    `expressive` also draws the mark and shrinks the box while pressed.
  - `label`, `readonlyStyle`, `disabledStyle`, `look`, `variant`, `size` and `motion` also through
    `provideKawaiDefaults({ checkbox: { … } })`.
  - Styled by the `--kawai-comp-checkbox-*` tokens, e.g. `-box-radius` (`50%` makes it round).
    Exported types: `KawaiCheckboxReadonlyStyle`, `KawaiCheckboxError`, `KawaiCheckboxMarkState`,
    `KawaiCheckboxMarkContext`, `KawaiCheckboxBoxValues`,
    `KawaiCheckboxMarkValues`, `KawaiCheckboxDefaults`, `KawaiCheckboxDefaultsConfig` and the variant
    and size types every component has, with `KAWAI_CHECKBOX_DEFAULTS`.
- **Contrast**: the `kawai-contrast` attribute, on `<html>` or any element, decides how clear the lines
  are, in every look. `auto`, the same as leaving it out, is strong while the system asks for more
  contrast (`prefers-contrast: more`); `strong` always is, `normal` never. Strong draws a clear line,
  3:1, around every control you can use, and makes glass nearly opaque. At normal contrast the lines are
  fainter than the 3:1 WCAG AA asks for.
  - `injectKawaiContrast()` switches it with a fade, as `injectKawaiTheme()` does the theme:
    `contrast.set('strong')`. It remembers nothing.
  - Exported: `KAWAI_CONTRAST_ATTRIBUTE`, `KawaiContrast` and `KawaiContrastSwitch`.
- **Disabled controls**: `disabledStyle` on every control with a label says what fades. `control`
  (default) fades the control and leaves its label readable, `all` fades the label too. Also through
  `provideKawaiDefaults()`, per component (`textField.disabledStyle`) or for all with the shared
  `disabledStyle` key. How much still shows is the new token `--kawai-sys-opacity-disabled` (45%). The
  type is `KawaiDisabledStyle`.
- **Dropdown**: `kawai-dropdown`, a small window next to a button or at a point, for any content: a
  few actions, a filter form, a card. It draws only the box; everything in it is yours.
  - `[kawaiDropdownTrigger]="actions"` on a `<button>` or a `<kawai-button>` opens and closes
    `<kawai-dropdown #actions>`, tells screen readers whether it is open and gets the focus back.
    From code: `show()`, `hide()`, `toggle()` or `[(open)]`; a one-way `[open]` decides, as the
    accordion's `[expanded]` does. Put the dropdown right after its trigger, where screen readers
    read it. Several triggers can share one: it moves to the one pressed.
  - It opens next to its trigger, to `anchor` (an element or a point), or to what
    `show({ anchor: { x, y } })` names. `position`: the `side` (default `bottom`) and `align`
    (default `start`). Without room there it takes another side, and when it fits nowhere it scrolls
    inside.
  - Escape, a click or right-click outside, Tab leaving it and a scroll that moves its anchor close
    it, each turned off with `dismiss` (`{ scroll: false }`). `[dismiss]="false"` makes it stay open
    and follow its anchor, until Escape or your code closes it. One opened from inside another keeps that one open.
    A click inside never closes it: call `hide()` in your action.
  - Opening leaves the focus on the trigger, and Tab goes in; `autofocus` on something inside moves
    it there. It has no role of its own. For a window that is more like a dialog, give it
    `role="dialog"` and an `aria-label`.
  - Content in the element is created with the page and kept while closed.
    `<ng-template kawaiDropdownContent>` is created on opening and destroyed after closing.
  - `render`: `top-layer` (default) is above everything; `inline` stays in the page's stacking, so
    your own drawer can cover it; `contained` stays inside its scroll container, which needs
    `position: relative`. The last two are at `z-index: 1` (`--kawai-comp-dropdown-z-index`), and
    each trigger needs a dropdown of its own.
  - `stopClicks` (default `false`): clicks in it and on its trigger don't reach the elements around
    them, such as a table row that opens on click.
  - `look` as on every component. `size`: `sm`, `md` (default) or `lg`, its padding.
    `motion`: a fade; `expressive` also grows from the anchor.
  - `position`, `dismiss`, `render`, `stopClicks`, `look`, `variant`, `size` and `motion` also through
    `provideKawaiDefaults({ dropdown: { … } })`.
  - Styled by the `--kawai-comp-dropdown-*` tokens, e.g. `-width` (default: as wide as its content).
    Exported types: `KawaiPopupAnchor` (with `KawaiPopupPoint`), `KawaiPopupPositionOptions` (with
    `KawaiPopupSide` and `KawaiPopupAlign`), `KawaiPopupDismissOptions`, `KawaiPopupRender`,
    `KawaiDropdownShowOptions`, `KawaiDropdownDefaults`, `KawaiDropdownDefaultsConfig` and the
    variant and size types every component has, with `KAWAI_DROPDOWN_DEFAULTS`.
- **Haptics**: a short buzz on a phone when the user presses or changes a control, off by default.
  The accordion, button, checkbox, dropdown, menu, multi-select, number stepper, range slider,
  segmented control, select, slider and switch take `haptics` (`KawaiHaptics`). Set it on one
  instance, for one component with `<component>.haptics`, or for everything below a level with the shared
  `haptics` key: `provideKawaiDefaults({ haptics: true })`. A component's own key beats the shared
  one at any level.
  - `true`: the browser's vibration, 24 ms. Only Chrome on Android vibrates; anywhere else it does
    nothing.
  - A function plays your own, such as Capacitor's in an installed app, on an iPhone too. It is
    given what happened (`KawaiHapticKind`): `on`, `off`, `select`, `deselect`, `step`, `limit` (a
    stepper or slider lands on its lowest or highest value), `open`, `close` or `press`.
  - An object sets a length in milliseconds (`0`: silent) or a function for the kinds it names:
    `{ press: 0 }` is everything but presses of plain buttons and menu items.
  - `true` and `false` only switch it on and off; what plays is the nearest number or function. An
    object or a function also switches it on, so let your users' own setting decide every one you
    set, as the README shows.
  - Only the user's own action plays, after the value is set and the outputs have fired: never code
    or a form, nothing while blocked, and nothing on a link (`<a kawai-button>`), for a typed value
    or for opening a select's list. At most one plays every 30 ms on the whole page; `limit` always
    does.
  - It doesn't follow `motion` or `prefers-reduced-motion`, which are about what is seen.
  - Exported types: `KawaiHaptics`, `KawaiHapticKind`, `KawaiHapticFunction` and `KawaiHapticMap`.
- **Label**: one more value of `position`, `end`: after the control, in the same line. Only the
  checkbox has it, as its default; every other control treats it as `top`, so you can set it for the
  whole app. Code that lists every `KawaiLabelPosition` (a `Record`, an exhaustive `switch`) needs it
  too.
- **Label**: a mark after the label of a required control, `*` by default. The checkbox, multi-select,
  number stepper, segmented control, select, switch and text field show it while they are `required`,
  which a form with a required validator sets. A label too long for its place is cut off before it, and
  screen readers skip it, since the control itself says "required".
  - `label.requiredMark`: any other text, or `null` for none. `label.requiredMarkWhen`: `always`
    (default), or `editable` to hide it while the control is disabled or read-only. Both also through
    `provideKawaiDefaults()`, per component or for all with the `label` key.
  - It has the label's color; a variant changes that with `label.requiredMarkColor`.
  - On your own field, put `required` on its label too: `<label kawaiLabel="Email" for="email" required>`.
  - Reactive forms' `Validators.requiredTrue` doesn't make a checkbox or switch `required`. For the mark,
    give the control `[Validators.required, Validators.requiredTrue]`.
  - Not on a segmented control with `semantics="toggle"`, which can't say "required" to screen readers.
  - Exported type: `KawaiLabelRequiredMarkWhen`.
- **Looks**: every component and `kawaiTooltip` takes `look`, what it is made of; `variant` stays what it
  is for. `plain` (default) is flat with faint lines, `raised` is new and has soft shadows in place of
  lines, `glass` is frosted and see-through. All three have the same variants, so there is now a `danger`
  button in glass too. The breadcrumbs, the info panel's own texts and the spinner look the same in all.
  - Set it on an instance, per component (`button.look`) or for everything below a level with the shared
    key: `provideKawaiDefaults({ look: 'raised' })`. A component's own key beats the shared one at any
    level. What a component renders inside, tooltips included, follows its own `look`.
  - Write looks of your own, or change a built-in one, under `looks`:
    `provideKawaiDefaults({ looks: { neon: { extends: 'glass', button: { laser: { … } } } } })`. Register
    it in `KawaiLookRegistry` and templates check `variant` against `look`, and a typo in `extends`
    doesn't compile. Name the look of the whole app in `KawaiAppLook`, and a `variant` without a `look`
    is checked against it. The README has the whole example.
  - Exported types: `KawaiLook`, `KawaiLookBuiltIn`, `KawaiLookRegistry`, `KawaiAppLook`,
    `KawaiAppLookName`, `KawaiLookOptions`, `KawaiLookConfig`, `KawaiLookVariant`,
    `KawaiLookAnyVariant`, `KawaiLookComponent`, `KawaiLookBuiltInVariants`, `KawaiLookVariantConfigs`
    and `KawaiTooltipInput`, what `kawaiTooltip` takes.
- **Menu**: `kawai-menu`, a ready-made list of actions that opens next to a button or where the user
  right-clicks. For links to other pages, a form or anything else with controls in it, use the
  dropdown, which it opens, closes and is placed like: what isn't named here is the same.
  - `items` are plain strings, or objects with an `actionId` and a `label` (`KawaiMenuItem`), and fields
    of your own beside them. `disabled` greys one out, still reachable by the keyboard; `danger` puts
    one in the danger color. `itemKeys` reads objects that keep these elsewhere:
    `{ actionId: 'id', label: 'title' }`, by name or with a function.
  - A press closes the menu, gives the focus back, and then emits `action` (the `actionId`, or the
    string, typed by your items) and `itemClicked` (the whole item). Bind the one you need.
  - `[kawaiMenuTrigger]="actions"` on a `<button>` or a `<kawai-button>` opens and closes
    `<kawai-menu #actions>`. Several buttons can share one. From code: `show()`, `hide()`, `toggle()`
    or `[(open)]`.
  - `[kawaiMenuContextTrigger]="actions"` on any element opens it on a right-click there, or Shift+F10
    and the Menu key, in place of the browser's menu; `null` leaves the browser's. `(menuRequested)`
    says what was asked about, right before it opens: the `element`, and the `point` of the mouse, `null`
    for the keyboard. iPhones and some keyboards can't ask for it, so keep a button for the same menu
    beside it, and give the menu an `aria-label`.
  - The focus moves into the menu. The arrow keys go round, Home and End go to the ends, typing finds
    an item, Enter and Space press it, Escape closes, Tab closes and moves on. When the items change
    while it is open, the focus stays on its item.
  - It is as wide as its longest item, up to a limit; a longer one is cut off, with a tooltip.
  - `<ng-template [kawaiMenuItem]="items" let-item>` (`KawaiMenuItemDirective`) draws the inside of each
    item, with an icon, say; it also gets `active`, `disabled` and `danger`. Nothing in it can be pressed.
  - `look` as on every component. `size`: `sm`, `md` (default) or `lg`, items of 24, 32 and 40px, as tall
    as a button. `motion`: a fade; `expressive` also grows from the anchor.
  - `position`, `dismiss`, `render`, `stopClicks`, `look`, `variant`, `size`, `motion` and `haptics` also
    through `provideKawaiDefaults({ menu: { … } })`. The `dropdown` key doesn't reach it.
  - Styled by the `--kawai-comp-menu-*` tokens, e.g. `-max-width` and `-item-gap`, the room between the
    parts of a template. Exported types: `KawaiMenuItem`, `KawaiMenuItemKeys`, `KawaiMenuActionId`,
    `KawaiMenuItemContext`, `KawaiMenuRequest`, `KawaiMenuShowOptions`, `KawaiMenuDefaults`,
    `KawaiMenuDefaultsConfig` and the variant and size types every component has, with
    `KAWAI_MENU_DEFAULTS`.
- **Multi-select**: `kawai-multi-select`, a field that opens a list to choose any number of options
  from: tags, biomes, map layers. To choose one, use the select, which it looks and works like: what
  isn't named here is the same. It has no search yet.
  - `value` is an array in the order the options were chosen, empty for none, and every change emits
    a new one. Its type follows `optionValue`, as on the select. With `valueOrder="options"` a new
    choice goes where the list has it instead (default `chosen`). The list stays open while choosing;
    Enter, Space or a click chooses an option or takes it back.
  - `selectAll` (default `false`) puts a checkbox over the list that chooses every option or takes
    them back, with a dash while only some are chosen; Ctrl+A (⌘A) in the list presses it. Disabled
    options and choices that aren't in the list stay as they are. It also takes `shown`, `all` and
    `both`, which do the same until the list has a search.
  - For buttons of your own, in the popup or anywhere: `chooseAll()`, `chooseNone()` and
    `toggleAll()`, with the signals `allChosen` (`true`, `false` or `mixed`) and `canToggleAll`.
  - `maxLength` limits how many can be chosen: at the limit the other options are disabled until one
    is taken back, or with `maxLengthBehavior="allow"` (default `stop`) more can be chosen. Values you
    set beyond it are kept. It only stops the user; a form needs its own rule. Where it leaves no
    room for all, `selectAllOverflow` says what "select all" does: `fill` chooses the first ones up to
    the limit (default), `disable` turns it off.
  - With a `maxLength`, a counter (`2/3`) sits in the bottom border, as on the text field: always
    (default), from a number or a share of the limit on (`counter="75%"`), or never (`null`). On an
    option that can't be chosen at the limit, a tooltip says why; `limitTooltip` (default `true`)
    turns it off, and screen readers hear it either way.
  - `[multiple]="false"`: at most one, for a field that is sometimes for one, sometimes for several.
    The value stays an array, choosing another option takes the old one's place, and a check at the
    end replaces the checkboxes. If several are chosen when it turns `false`, the value is cut to its
    first and `valueChange` emits that. `deselectable` lets the chosen one be taken back.
  - The field shows the chosen texts with commas between them, and once they don't fit, how many are
    chosen, with the texts in a tooltip. A single text that doesn't fit is cut off.
  - A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms or
    `ngModel`. Signal Forms sets `maxLength` from the schema's `maxLength()`. Its `required()` takes
    an empty array for a value, so add `minLength(path, 1)` to ask for at least one.
  - A chosen value stays, with its text, while a search or another page replaces `options`. One no
    option is known for shows as itself, or with `unknownValue="placeholder"` is left out of the
    texts.
  - `optionDisabled`: those options can be neither chosen nor taken back in the list. The clear button
    (`clearButton`) leaves chosen ones too, unless `clearScope` is `all` (default `enabled`).
  - `optionMark` is `checkbox` by default, `check` with `[multiple]="false"`.
  - `motion="expressive"` also fades the checkboxes out and in when `multiple` changes while the list
    is open.
  - `<ng-template [kawaiMultiSelectValue]="options" let-chosen>` (`KawaiMultiSelectValueDirective`)
    draws the choice, as tags, say; nothing in it can be pressed. It also gets `values` and `text`.
    The other slots are the select's (`kawaiSelectOption`, `kawaiSelectHeader`, …); in
    `kawaiSelectContent`, `toggle` leaves the popup open.
  - `strings`: the select's texts, `selected` (`{count} selected`) and `separator` (`, `) for the
    field, `counter` (`{count} of {max} selected`), heard for the counter, `limit`
    (`You have already selected {count} of {max}`), why no more can be chosen, `selectAll`
    (`Select all`), and `selectAllLimit` (`No more than {max}`), why that is off; also as
    `multiSelect` in the shared `strings` key.
  - What the select takes through `provideKawaiDefaults()`, and `clearScope`, `valueOrder`,
    `maxLengthBehavior`, `counter`, `limitTooltip`, `selectAll` and `selectAllOverflow`, under a key
    of its own: `provideKawaiDefaults({ multiSelect: { … } })`. The `select` key doesn't reach it.
    `multiple` and `deselectable` are set on the instance only.
  - Styled by the `--kawai-comp-multi-select-*` tokens, the same ones as the select's. Exported types:
    `KawaiMultiSelectClearButton`, `KawaiMultiSelectClearScope`, `KawaiMultiSelectValueOrder`,
    `KawaiMultiSelectMaxLengthBehavior`, `KawaiMultiSelectCounter`, `KawaiMultiSelectSelectAll`,
    `KawaiMultiSelectSelectAllOverflow`, `KawaiMultiSelectStrings`, `KawaiMultiSelectValueContext`,
    `KawaiMultiSelectDefaults`, `KawaiMultiSelectDefaultsConfig` and the variant and size types every
    component has, with `KAWAI_MULTI_SELECT_DEFAULTS`.
- **Segmented control**: the tokens `--kawai-comp-segmented-control-padding`, the room between the tray
  and its options, and `-option-radius`.
- **Select**: `kawai-select`, a field that opens a list to choose one option from: a country, a
  category, a preset. It looks like the text field and lines up with it. For a few short options that
  fit side by side, use the segmented control. It has no search yet.
  - `options` are your own objects, or plain strings or numbers. `optionLabel` says which key is the
    text and `optionValue` which is the value, by name (the compiler checks it, and types `value` by
    it) or with a function; without `optionValue` the value is the whole option. `optionDisabled`
    says which can't be chosen; the keyboard still reaches them. What they hold fades.
  - `optionId` tells apart options with the same value, so only the one clicked is marked. Without
    it, `compare` says when two values are the same: `content` (default, objects field by field),
    `reference` or your own function.
  - A chosen value stays when its option isn't in the list. Its text comes from `knownOptions`, else
    from the option as last seen; for one never seen, `unknownValue` shows the `value` itself
    (default) or the `placeholder`.
  - A form control like the text field: bind `[(value)]`, `null` for nothing chosen, or use it with
    Signal Forms (`[formField]`), reactive forms or `ngModel`. It takes `disabled`, `readonly`,
    `required`, `invalid`, `touched` and `errors`, emits `touch`, and `focus()` focuses it.
    `aria-describedby` is an input that reaches the field.
  - `label` (also in the top border, `position: 'border'`), `hint`, `error`, `hintPosition` and
    `errorPosition` work as on the text field. `clearButton` adds a button that empties the field;
    `true` leaves it out of a `required` one, `always` doesn't.
  - `deselectable` (default `false`): choosing the chosen option again takes it back, and `value` is
    `null`. Without it that only closes the list. Set on the instance only.
  - Down, Up, Enter, Space and letters open the list, at the chosen option. There the arrows, Home,
    End, Page Up, Page Down and typing move, Enter and Space choose, Escape and Tab close it without
    choosing. From code: `show()`, `hide()` or `[(open)]`; a one-way `[open]` decides, as on the
    dropdown.
  - For options from a server: `loading` while they are on their way, which shows a spinner with
    `strings.loading` below the options there, and `hasMore` while there are more; `loadMore` fires
    near the end of the list. If loading ends without new options, it fires again only when the user
    goes on down the list or opens it again.
  - `disabled` and `readonly` keep it focusable, with the list closed. `readonlyOpen` lets a read-only
    one open for looking only, with the `chosen` option or `all`.
  - `optionMark`: a `check` after the chosen option (default), a `checkbox` before every option, or
    `none`. `optionOverflow`: option texts wider than the list are cut off with a tooltip
    (`truncate`, default) or `wrap`.
  - Slots, each an `ng-template`: `kawaiSelectOption` and `kawaiSelectValue` draw an option and the
    choice, `kawaiSelectIndicator` the arrow, `kawaiSelectPrefix` and `kawaiSelectSuffix` sit in the
    field, `kawaiSelectHeader` and `kawaiSelectFooter` above and below the list, `kawaiSelectEmpty`
    in an empty one, and `kawaiSelectLoading` while `loading`. Hand the options over once more
    (`[kawaiSelectOption]="tracks"`) and the compiler checks the template. `kawaiSelectContent`
    replaces the whole popup; its keyboard and what screen readers hear are then yours.
  - `position`, `render` and `stopClicks` work as on the dropdown.
  - `look`, for the field and its list, and `disabledStyle` as on every control. `size`: `sm`, `md`
    (default) or `lg`, 24, 32 and 40px tall, the options too. `motion`: the list fades and the arrow
    turns; with `expressive` the list also grows from the field, a disabled option shakes when it is
    pressed, and "Loading" breathes.
  - `strings`: `placeholder` (`Choose…`), `clear` (`Clear {label}`), `loading` (`Loading`), `empty`
    (`Nothing to choose from`) and `readonly` (`Read only`), also as `select` in the shared `strings`
    key.
  - `label`, `hintPosition`, `errorPosition`, `compare`, `unknownValue`, `optionMark`,
    `optionOverflow`, `readonlyOpen`, `clearButton`, `position`, `render`, `stopClicks`, `look`,
    `variant`, `disabledStyle`, `size`, `motion` and `strings` also through `provideKawaiDefaults({ select: { … } })`.
  - Styled by the `--kawai-comp-select-*` tokens, e.g. `-list-max-size` (default: eight and a half
    options) and `-list-width` (`0px` makes the list exactly as wide as the field). Exported types:
    `KawaiSelectOptionKey`, `KawaiSelectOptionValue`, `KawaiSelectCompare`,
    `KawaiSelectUnknownValue`, `KawaiSelectOptionMark`, `KawaiSelectOptionOverflow`,
    `KawaiSelectReadonlyOpen`, `KawaiSelectClearButton`, `KawaiSelectMessagePosition`,
    `KawaiSelectError`, `KawaiSelectStrings`, `KawaiSelectSlotOption`, a `KawaiSelect…Directive` per
    slot and a `KawaiSelect…Context` for those that get one, `KawaiSelectDefaults`,
    `KawaiSelectDefaultsConfig` and the variant and size types every component has, with
    `KAWAI_SELECT_DEFAULTS`.
- **Theme**: color tokens for what the looks are made of, to build your own on; `KAWAI_TOKENS` lists all.
  - `--kawai-sys-color-primary-text` is text in the primary color, which `primary` itself is too dark for
    in dark mode.
  - `divider`, `fill`, `fill-strong`, `fill-value`, `fill-thumb`, `track` and `switch-off`: popup edges, flat
    gray parts, and the empty part of sliders, progress bars and switches. `border-strong` is the line
    under strong contrast, `border-contrast` one that shows only then.
  - Of `raised`: `tile`, `tile-hover`, `raised-tray`, `raised-switch-off`, `--kawai-sys-shade-filled` and the
    shadows `--kawai-sys-shadow-tile`, `-tile-popup`, `-filled`, `-filled-primary`, `-filled-danger`, `-well`,
    `-handle` and `-thumb`. Of `glass`: a `glass-*` color for each part and each filled button,
    `--kawai-sys-glass-filled-opacity` and `--kawai-sys-shadow-glass-thumb`.
  - Colors that strong contrast changes have a `-normal` twin, which is the one a theme sets (see Changed).

### Changed

- **Breaking** **All components**: a new default look and palette, so everything looks different without a
  change in your code. Lines around controls are faint, grays are neutral, labels are in the text color.
  Accordions and the segmented control are flat gray, with no outline, and slider handles are white with a
  red ring. Corners are 6 and 8px (`--kawai-sys-radius-sm`, `-md`), bold is 600. Read-only and disabled
  controls are a flat gray fill with no outline, and disabled ones fade. Dark mode has the deep red with
  white text in place of salmon pink with dark text. For clear lines everywhere, set
  `kawai-contrast="strong"` on `<html>`.
- **Breaking** **Accordion**: text is a step larger in `md` (14px) and `lg`, with more room around the
  heading. To keep the old `md`, give it its old values back: `provideKawaiDefaults({ accordion: { sizes:
{ md: { fontSize: 'var(--kawai-sys-font-size-sm)', headerPaddingY: 'var(--kawai-sys-space-sm)' } } } })`.
- **Breaking** **Accordion**, **Breadcrumbs**, **Info panel**, **Segmented control**, **Tooltip**,
  **Number stepper**, **Text field**: the only variant (the tooltip's default one) is now called `primary`.
  Replace `tertiary`, and `primary-hollow` on the stepper and the text field, or leave `variant` out.
  The button keeps both names.
- **Breaking** **Button**: a button without a `variant` is `primary`, filled. Set
  `variant="primary-hollow"` where you want it outlined as before, or for the whole app
  `provideKawaiDefaults({ button: { variant: 'primary-hollow' } })`. `tertiary` and `secondary-hollow`
  buttons have neutral text.
- **Breaking** **Glass**: a look, no longer a variant. `variant="glass"` is `look="glass"`, on a button
  `look="glass" variant="secondary-hollow"`, in a tooltip's options `{ look: 'glass' }`.
- **Breaking** **Number stepper**, **Segmented control**, **Switch**, **Text field**: a `required` one shows a
  `*` after its label. If your label says it already, as in "Name (required)", take that out of the text,
  or turn the mark off for the whole app: `provideKawaiDefaults({ label: { requiredMark: null } })`. Code
  that builds a whole `KawaiLabelOptions` object needs `requiredMark` and `requiredMarkWhen` too.
- **Breaking** **Range slider**, **Slider**, **Switch**: `readonlyStyle` is `locked` by default, a flat gray
  fill. For the old default, `provideKawaiDefaults({ switch: { readonlyStyle: 'hollow' } })`, and the same
  for the sliders. In a variant, `readonly` now holds the values of `locked`, and the new `hollow` those
  of `hollow`.
- **Breaking** **Text field**: `atMaxLength` is now `maxLengthBehavior`, the name the multi-select has
  too, and the type `KawaiTextFieldAtMaxLength` is `KawaiTextFieldMaxLengthBehavior`. Rename the input
  (`maxLengthBehavior="stop"`), the `textField.maxLengthBehavior` default and the type; the values are
  the same.
- **Breaking** **Theme**: apps with their own colors have three things to check.
  - If you set `primary`, set `primary-hover`, `on-primary` and the new `primary-text` with it: dark mode's
    `on-primary` is white now, hard to read on a light color, and text in the primary color is
    `primary-text`. In your own CSS, use `--kawai-sys-color-primary-text` for such text.
  - A theme that sets `--kawai-sys-color-border` should set `--kawai-sys-color-border-normal` and
    `-border-strong` instead: `border` is calculated from the two, and set directly it no longer follows
    the contrast.
  - A dark theme of your own also needs the new colors, or it shows their light values. The README says
    which ones are calculated and not to be set.
- **Breaking** **Variants**: your own variants and changes to built-in ones move from the component's key
  to a look. `provideKawaiDefaults({ button: { variants: { brand: { … } } } })` is
  `provideKawaiDefaults({ looks: { plain: { button: { brand: { … } } } } })`. In the exported
  `KAWAI_<COMPONENT>_DEFAULTS`, `variants` is `looks.<look>`. `KawaiVariantBase` and `KawaiVariantConfig`
  take one type argument less, the variant's name.
- **Bundle**: each component that has a surface brings all three looks: the button, which has the most
  variants, is about 93 kB minified in place of 73 (18 kB gzipped), the others grow less.
- **Defaults**: the shared `size` key (`KawaiSharedSize`) takes any size name one component has
  registered, so an app's own size no longer has to be registered for every component. The
  components you didn't define it for keep the size a farther level chose, else their default, and
  say so in dev mode.

### Fixed

- **Accordion**: in an app with zone.js, the `expandedChange` that goes back to a bound `[expanded]`
  now fires inside Angular's zone, so what your handler starts there (a timer, a request) updates
  the page.
- **Accordion**: with `layout="separated"`, the shadow of an open body is no longer cut off.
- **Number stepper**: the + button's outer corners are rounded again, like the − button's.
- **Slider**: while disabled, the value text beside it says so to screen readers too.
- **Text field**: a right click on the box beside the text (on a prefix icon, say), or Ctrl and a
  click there, no longer moves focus into the field.

### Removed

- **Breaking** **Glass**: the `kawai-glass` attribute, `KAWAI_GLASS_ATTRIBUTE` and `KawaiGlassLevel`. Use
  `kawai-contrast`: `solid` is `strong`, and `clear` is `normal`. Left out, glass is now nearly opaque for
  people whose system asks for more contrast.
- **Breaking** **Switch**: `readonlyStyle: 'filled'` and the variant's `filledTrack` values. `locked`, the
  new default, does what it was for.
- **Breaking** **Variants**: `label.disabled`, the label's color while disabled. Use `disabledStyle: 'all'`
  to fade it.

## [0.4.0] - 2026-12-13

### Added

- **Variants and sizes**: every component and `kawaiTooltip` takes `variant` (its colors) and
  `size` (its lengths), names from registries in `provideKawaiDefaults()`: `<component>.variants`
  and `<component>.sizes` (`button.variants`, `switch.sizes`, …).
  - Built-in variants, each the look so far: the button `primary`, `primary-hollow` (default),
    `secondary`, `secondary-hollow`, `danger`, `danger-hollow`, `tertiary` and `bare` (below); the
    number stepper and text field `primary-hollow`; the switch, slider, range slider and progress
    bar `primary`; the accordion, breadcrumbs, info panel and segmented control `tertiary`; the
    spinner and tooltip, below. A variant holds every state (hover, checked, disabled, error, …).
  - Built-in sizes `sm`, `md` (default, the look so far, except the changes below) and `lg`.
    Controls share one height scale, 24, 32 and 40px, so a button and a text field of one size
    line up. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for.
  - The shared `size` key sizes every component and tooltip below its level
    (`provideKawaiDefaults({ size: 'sm' })` for a dense panel); a component's own `size` beats it
    at any level. It takes the names every component has (`KawaiSharedSize`).
  - Add your own, or change a built-in one value by value at any level. `extends` starts a variant
    from another, and `class` adds a class to the host. Without `extends`, a state you leave out
    takes your own value without that state, except disabled, read-only and error, which take the
    component's default variant's colors so they never look idle. Register new names for type
    checking: `declare module 'kawai-ui' { interface KawaiButtonVariantRegistry { brand: true } }`. A
    name no level defines warns in dev mode and falls back to the name a farther level chose, then
    to the default.
  - A size's values are fallbacks of the `--kawai-comp-*` length tokens, so a token still wins.
    New ones: `--kawai-comp-info-panel-font-size`, `--kawai-comp-number-stepper-font-size`,
    `--kawai-comp-number-stepper-min-size`, `--kawai-comp-progress-bar-font-size`,
    `--kawai-comp-segmented-control-font-size` and `--kawai-comp-text-field-font-size`.
  - Exported types, per component: `Kawai<Component>Variant`, `Kawai<Component>BuiltInVariant`,
    `Kawai<Component>VariantValues` (every field a variant has), `Kawai<Component>VariantConfig`,
    `Kawai<Component>VariantRegistry`, `Kawai<Component>Size`, `Kawai<Component>BuiltInSize`,
    `Kawai<Component>SizeOptions` and `Kawai<Component>SizeRegistry` (`KawaiButtonVariantValues`,
    `KawaiSwitchSizeRegistry`, …), with `KawaiButtonColors`, `KawaiVariantBase`,
    `KawaiVariantConfig` and `KawaiSharedSize`.
- **Variants**: looks beyond colors. The surface parts of a variant (a button's face, a switch's
  track and thumb, a slider's track, fill, handle and tooltip, …) take `backdropFilter` (a blur
  behind the part), `shadow` (`box-shadow`) and `borderGradient` (any CSS gradient drawn as the
  border, also around a see-through background), in any state (`KawaiVariantLooks`). Set in one
  state, a look reaches the part's other states; disabled, read-only and error have none unless
  set.
  - Hover now paints its background and border color over the idle ones and fades them in, so
    two gradients fade into each other too. An opaque hover color looks as before; a see-through
    one stacks on the idle background.
  - New color fields for the looks: the number stepper's and segmented control's `background` (the
    box behind the field and buttons, the track behind the options; transparent when left out),
    and the slider's and range slider's `track.borderColor` (a ring inside the track's edge).
  - A drawn slider handle (`triangle`, `pin`) or one of your own takes no looks. Under forced
    colors none is drawn: no blur, no shadow, a plain system-colored border. Contrast over your
    own blur or gradient is yours to check.
  - A part that draws looks is its own stacking context: a popup of yours in a glass text field's
    prefix or suffix, or in a glass accordion's body, stays under what follows it unless it opens
    as a popover or in an overlay. Without looks, they stack as before.
  - New types: `KawaiVariantLooks`, `KawaiButtonFace` (a button face's colors and looks) and
    `KawaiNumberStepperButtonColors`.
- **Glass**: a built-in `glass` variant, a frosted, see-through surface for controls over an image
  or a busy background, on the accordion, button, number stepper, progress bar, range slider,
  segmented control, slider, switch, text field and tooltip (`variant="glass"`). Filled parts keep
  their colors on it: the switch fills with the primary color when on, the sliders' fill and the
  progress bar's fill stay as they were, and a `glass` button turns solid green or red on
  `success` or `error`.
  - Two levels, chosen with the `kawai-glass` attribute on `<html>` or any element, like
    `kawai-theme` (`KAWAI_GLASS_ATTRIBUTE`, `KawaiGlassLevel`): `clear`, the default, a 60% tint
    with faint hairline borders, and `solid`, a 90% tint with real control borders. `clear` does
    not meet WCAG AA over a busy or matching backdrop: text and control borders can lose
    contrast there. `solid` keeps 4.5:1 for text and 3:1 for control borders on the glass over
    any backdrop. A tooltip copies the level of the element it belongs to.
  - Both turn opaque, with real borders and no blur, under `prefers-reduced-transparency: reduce`
    and forced colors. The blur costs frames over a moving backdrop: set
    `--kawai-sys-glass-backdrop-filter: none` there.
- **Library text**: every text the library writes itself (accessible names, announcements, the
  switch's `On` and `Off`) is translatable in one place, the shared `strings` key of
  `provideKawaiDefaults()`, by component (`strings: { button: { status: { loading: 'Lädt' } } }`).
  The breadcrumbs, button, number stepper, progress bar, range slider, switch and text field also
  take it as their own `strings` input and `<component>.strings` key, which beat the shared key
  at any level (they replace the separate text inputs, see Changed). Translate only the components
  you use: a text left out stays in English. Types: `KawaiStrings` (every text),
  `KawaiStringsDefaultsConfig` (any subset), `KawaiStringsFor<'button' | …>` (every text of the
  components named, so the compiler checks a translation is complete for them), and per component
  `Kawai<Component>Strings` (`KawaiButtonStrings`, `KawaiTextFieldPasswordStrings`, …).
  `KAWAI_STRINGS_EN` is the library's English to start from.
- **Motion**: every component and `kawaiTooltip` takes `motion`: `subtle` (the default, the
  motion they had so far), `expressive` or `none` (`KawaiMotion`). Set it on one instance, for
  one component with `<component>.motion` (`tooltip.motion` too), or for everything below a level
  with the shared `motion` key: `provideKawaiDefaults({ motion: 'expressive' })`. A component's
  own key beats the shared one at any level.
  - `expressive` adds press feedback to the button, breadcrumb links, segmented options and the
    number stepper's − and + (a small shrink; the hit area keeps its size), the tooltip fading and
    growing in and fading out, the text field's hint and error fading in, the breadcrumbs' hidden
    crumbs growing in, the segmented control's highlight sliding to the chosen option (in browsers
    with CSS anchor positioning), the button's success check drawing itself and a shake on error,
    and the number stepper's value rolling after a step.
  - `none` stops everything: the accordion opens at once, the progress bar's fill jumps, and the
    spinner and the running stripe stand still. What they say still reaches screen readers.
  - A component's `motion` reaches the parts it renders: the spinner in a loading button or
    switch, the info panel's link buttons, and the tooltips it opens (a truncated label's full
    text, the switch's state). A `kawaiTooltip` you put on a component yourself follows the
    tooltip's own chain.
  - Under `prefers-reduced-motion: reduce` the animations are off whatever `motion` says.
  - The host gets the class `kawai-motion-none` or `kawai-motion-expressive` (none for `subtle`).
  - New tokens: `--kawai-comp-<component>-motion-duration` and `-motion-easing` for the
    breadcrumbs, number stepper, segmented control, text field and tooltip, and
    `--kawai-comp-button-mark-motion-duration` for the button's check and shake.
  - A spinner `shape` that is your own component reads the spinner's level from
    `KAWAI_SPINNER_MOTION` (a signal), to stand still under `none`.
- **Accordion**: `expanded` is optional, collapsed by default, and the header button opens and
  closes an accordion with no binding at all. `[(expanded)]` works as before.
- **Button**: variants `secondary` (filled with the secondary color, see Changed),
  `secondary-hollow`, `danger` and `danger-hollow`, which replace `tone` (see Removed), and `bare`:
  no fill, border or padding, in the color of the text around it, for a clickable word or icon.
  Pair it with the new size `none` (no padding, border or minimum height, in the font of the text
  around it). Both keep the focus ring, keyboard, `disabled` and the statuses.
- **Progress bar**: the variant's `fill.color` (with `success` and `error`) is the text on the
  fill, a reached `number` checkpoint's digits. `segment.complete.background`,
  `buffer.background` and `checkpoint.reached.background` and `.color` follow the fill (its
  status included) unless a variant sets them, so a variant that only changes `fill` colors the
  whole bar.
- **Segmented control**: `orientation` through `provideKawaiDefaults()`
  (`segmentedControl: { orientation: 'vertical' }`), like the sliders'. A control's own
  `orientation` still wins.
- **Spinner**: `variant`, its color: `current` (default, the text color, as so far) or `primary`,
  for a spinner on its own. `size`: `sm`, `md` (default) and `lg`, 0.75, 1 and 1.5 times the
  text's size. The spinner in a loading button or switch keeps `current` and `md` whatever the
  spinner defaults say, and follows their `shape` and `ghost`.
- **Tooltip**: `variant` (`tertiary`, the default, or `danger`) and `size` as options:
  `[kawaiTooltip]="{ text: 'Not saved', variant: 'danger' }"`. Also through
  `provideKawaiDefaults({ tooltip: { variant, size, variants, sizes } })`. Its built-ins are
  exported as `KAWAI_TOOLTIP_STYLE_DEFAULTS` (`KawaiTooltipStyleDefaults`).
- **Theme**: `--kawai-sys-size-control-sm`, `-md` and `-lg` (24, 32 and 40px), the shared height
  scale. `--kawai-sys-color-secondary-hover` and `--kawai-sys-color-on-secondary` (light
  `#3f434b` and white, dark `#aab1bf` and `#0c0e14`), for the filled `secondary` button. A palette
  of your own sets `--kawai-ref-<light|dark>-secondary-hover` and `-on-secondary` too.
- **Theme**: `injectKawaiTheme()`, to switch themes with a fade instead of a snap.
  `set(theme, { target, from })` sets `kawai-theme` inside a view transition: a crossfade of the
  page, or with `from` (an element, such as the toggle pressed, or a point) a circle of the new
  theme growing from there. `target` puts the attribute on another element than `<html>`. It
  takes `--kawai-sys-motion-duration-lg`, and doesn't fade on the server, in browsers without view
  transitions, under reduced motion or with the shared `motion` key set to `none`. Which theme, and
  remembering it, stays your app's job. Types: `KawaiThemeSwitch`, `KawaiThemeSwitchOptions`.
- **Theme**: the glass tokens, for the `glass` variants and your own. Colors:
  `--kawai-sys-color-glass` (the surface at the glass opacity, glass's background),
  `--kawai-sys-color-glass-hover` (the hover surface at the glass hover opacity, a resting glass
  that stands out a little), `--kawai-sys-color-glass-hover-layer` (glass's hover background,
  painted over the tint), `--kawai-sys-color-glass-edge` (the decorative top-edge highlight),
  `--kawai-sys-color-glass-border` (the border of glass controls) and `--kawai-sys-shadow-glass`.
  Set by the level: `--kawai-sys-glass-opacity`, `-glass-hover-opacity`,
  `-glass-hover-layer-opacity`, `-glass-border-mix` (how much `text-muted` the border takes) and
  `-glass-backdrop-filter` (the blur).

### Changed

- **Breaking** **All components and directives**: every exported class, interface and type now
  starts with `Kawai` and the full name of its component or directive, so they no longer clash
  with your own names or get auto-imported by mistake. Rename your imports:
  - Most take the prefix: `ButtonComponent` is `KawaiButtonComponent`, `TooltipPosition`
    `KawaiTooltipPosition`, `LabelDirective` `KawaiLabelDirective`, `SliderFormat`
    `KawaiSliderFormat`. Classes keep their `Component` or `Directive` suffix.
  - The info panel's `Info*` types are `KawaiInfoPanel*` (`InfoLink` is `KawaiInfoPanelLink`,
    `InfoTableColumn` `KawaiInfoPanelTableColumn`), and the breadcrumbs' `Breadcrumb*` types
    `KawaiBreadcrumbs*` (`BreadcrumbItem` is `KawaiBreadcrumbsItem`, `BreadcrumbBase`
    `KawaiBreadcrumbsItemBase`).
  - The `*Labels` types of library text are `Kawai*Strings` (`BreadcrumbsLabels` is
    `KawaiBreadcrumbsStrings`, `TextFieldPasswordLabels` `KawaiTextFieldPasswordStrings`); see the
    `strings` entry below.
  - `SliderRange` is `KawaiRangeSliderValue`, and `SegmentedOption`
    `KawaiSegmentedControlOption`.
  - Names that already started with `Kawai` (`KawaiLabelOptions`, `KawaiHeadingLevel`,
    `KawaiDefaultsConfig`, the token types), `provideKawaiDefaults()`, the `KAWAI_*` constants,
    the selectors and the inputs and outputs don't change with it (a few inputs are renamed:
    below).
- **Breaking** **Breadcrumbs**, **Button**, **Number stepper**, **Progress bar**,
  **Range slider**, **Switch**, **Text field**: the inputs and `provideKawaiDefaults()` keys for
  library text are one `strings` input and `<component>.strings` key each (see Added). Move the
  texts into it:
  - Breadcrumbs: `labels` is `strings` (same `path` and `more`).
  - Button: `statusLabels` is `strings.status` (`[strings]="{ status: { loading: 'Lädt' } }"`).
  - Number stepper: `decreaseLabel` and `increaseLabel` are `strings.decrease` and
    `strings.increase`.
  - Progress bar: `statusLabels`, `checkpointLabels` and `announceLabels` are `strings.status`,
    `strings.checkpoint` and `strings.announce`.
  - Range slider: `startHandleLabel` and `endHandleLabel` are `strings.startHandle` and
    `strings.endHandle`.
  - Switch: `stateLabels` is `strings.on` and `strings.off`, and `statusLabels.loading`
    `strings.status.loading`.
  - Text field: `clearLabel`, `counterLabels` and `passwordLabels` are `strings.clear`,
    `strings.counter` and `strings.password`.
- **Breaking** **Button**: `secondary` is now a button filled with the secondary color. The
  outlined look it had is `primary-hollow`, the new default: replace `variant="secondary"` with
  `variant="primary-hollow"`, or leave it out. `primary` and `tertiary` look as before. The host
  classes `kawai-button-primary`, `-secondary`, `-tertiary` and `-danger` are gone: give your
  variant a `class` to target it from CSS.
- **Breaking** **Button**: `size` takes only registered names (`KawaiButtonSize`). A size of your
  own in `button.sizes` needs
  `declare module 'kawai-ui' { interface KawaiButtonSizeRegistry { xl: true } }`, or `size="xl"`
  no longer compiles.
- **Breaking** **Button**: the status `default` is now `idle` (`KawaiButtonStatus`): replace
  `status="default"` and `status.set('default')` with `idle`, or leave `status` out.
- **Breaking** **Info panel**: `titleLevel` is `headingLevel`, as on the accordion, for the input
  and the `infoPanel` key of `provideKawaiDefaults()`.
- **Breaking** **Slider**, **Range slider**: `readonlyStyle: 'outlined'` (the default) is
  `'hollow'`, as on the switch. Only apps that set `outlined` change it.
- **Breaking** **Spinner**: its shape is now `shape`; `variant` is its color (see Added). Replace
  `variant="comet"` with `shape="comet"`, and `provideKawaiDefaults({ spinner: { variant } })`
  with `{ spinner: { shape } }`. The types are now `KawaiSpinnerShape` and
  `KawaiSpinnerBuiltInShape`; `KawaiSpinnerVariant` and `KawaiSpinnerBuiltInVariant` name the
  colors.
- **Breaking** **Number stepper**: at least 32px tall (`--kawai-sys-size-control-md`), like the
  button, where it was about 24px, with 6px at the sides of its field (was 4px). For the old look,
  set `--kawai-comp-number-stepper-min-size: 1.5rem` and
  `--kawai-comp-number-stepper-input-padding-x: 0.25rem`, or use `size="sm"` (smaller text too).
- **Breaking** **Text field**: 32px tall, like the button (it was about 33px), with 4px by 12px of
  padding (was 6px by 8px). For the old padding, set
  `--kawai-comp-text-field-padding: 0.375rem 0.5rem`.
- **Breaking** **Info panel**, **Number stepper**, **Progress bar**, **Segmented control**,
  **Text field**: they set their own font size, 14px at `md` (`--kawai-sys-font-size-md`), where
  they took the size of the text around them. In an app whose text isn't 14px they change size.
  To keep taking it, set `--kawai-comp-<component>-font-size: 1em`
  (`--kawai-comp-info-panel-font-size: 1em`).
- **Accordion**: a bound `[expanded]` decides. When your `(expandedChange)` handler doesn't
  bind the new value (to keep one section of a group open, say), the accordion goes back to your
  value once your page has rendered, and emits it in `expandedChange`, so ignore a change equal
  to your own value. A handler that ignores `$event` and refuses a press is called twice.
- **All components and directives**: smaller in an app's bundle. Each component's code no longer
  carries the defaults of the others: `provideKawaiDefaults()` alone went from 20.4 kB to 1.1 kB
  minified, and each component is about 18 kB smaller (the spinner 40 to 21 kB). `KAWAI_TOKENS`
  drops out of apps that don't read it.
- **All components and directives**: their private members are renamed, each now starting with
  `_`, so code that reads one anyway no longer compiles or finds it (a number stepper's
  `stepper['clamp']` is now `stepper['_clamp']`). They were never public API, and may change in
  any release: use the inputs, outputs and public methods. Protected members keep their names
  and types (the renamed public types aside, see above). Every class is also laid out the same way (injections,
  inputs and outputs, queries, state, derived state, lifecycle, then methods), so the shipped code
  and its type declarations read alike from one component to the next.

### Removed

- **Breaking** **Theme**: every color comp token: the `color`, `background`, `border-color`,
  `shadow` and `focus-ring-color` ones of every component and the tooltip, with
  `--kawai-comp-breadcrumbs-current-font-weight` and
  `--kawai-comp-segmented-control-option-font-weight-checked` (171 tokens). Colors come from the
  variant now. Set what a token set in the component's default variant, or in a variant of your
  own; the name maps on its fields, states nested
  (`--kawai-comp-switch-track-background-checked` is `track.checked.background`,
  `--kawai-comp-text-field-error-color` is `errorText.color`):

  ```ts
  provideKawaiDefaults({
    switch: { variants: { primary: { track: { checked: { background: 'var(--brand)' } } } } },
  });
  ```

  A level in a component's `providers` replaces a token set on a subtree; for one instance, pass
  a variant of your own. `Kawai<Component>VariantValues` lists every field.

- **Breaking** **Button**: `tone` and `ButtonTone`. `tone="danger"` on a `primary` button is
  `variant="danger"`, on a `secondary` one `variant="danger-hollow"`. For a text-only one, add a
  variant:
  `{ extends: 'tertiary', color: 'var(--kawai-sys-color-danger)', hover: { color: 'var(--kawai-sys-color-danger-hover)' } }`.

## [0.3.0] - 2026-12-07

### Added

- **Breadcrumbs**: `kawai-breadcrumbs`, a path from `items`, root first, that ends at the current
  item. The crumbs before it are links (`{ text, link }`) or buttons that act in place
  (`{ text, value }`).
  - A button emits `itemClicked` with its item, and your app passes the shorter path. A link emits
    `linkClicked` (`{ item, event }`): call `event.preventDefault()` and navigate with the router,
    or the browser follows the link and reloads the page. Clicks that open a new tab or window
    aren't emitted. Type the items as `BreadcrumbItem<T>[]` to type their values.
  - `overflow`, for a path too long for its row: `scroll` (default) keeps one line that scrolls
    sideways, starting at the current crumb and faded where it goes on
    (`--kawai-comp-breadcrumbs-fade-size: 0px` turns the fade off); `wrap` takes more lines;
    `expand` hides crumbs after the first behind a `…` button that shows them all, until the path
    changes. A crumb that is cut off has its full text in a tooltip.
  - `icon` on an item names an `<ng-template kawaiBreadcrumbsIcon="home">`, shown before the text,
    or instead of it with `iconOnly` (never on the current crumb), where the text becomes the
    tooltip. `separator` is the text between crumbs (default `›`);
    `<ng-template kawaiBreadcrumbsSeparator>` draws your own.
  - With any `link` in it, the path is a navigation landmark and its last crumb the "current page";
    without one it is a group, and its last crumb the "current location". So give the current item
    of a page path its `link` too; it isn't drawn as a link. Name each path with `aria-label` when
    a page has several.
  - When the crumb that has focus goes away, focus moves to what took its place, unless your app
    moved it elsewhere.
  - `overflow`, `separator` and `labels` (the texts to translate, default `Breadcrumbs` and
    `Show {count} more`) also through `provideKawaiDefaults({ breadcrumbs: { … } })`.
  - Styled by the `--kawai-comp-breadcrumbs-*` tokens. Exported types: `BreadcrumbItem` (with
    `BreadcrumbLinkItem`, `BreadcrumbButtonItem` and `BreadcrumbBase`), `BreadcrumbLinkClick`,
    `BreadcrumbsOverflow`, `BreadcrumbsLabels`, `BreadcrumbsIconTemplateContext`,
    `BreadcrumbsDefaults` and `BreadcrumbsDefaultsConfig`, with `KAWAI_BREADCRUMBS_DEFAULTS`.
- **Label**: two more values of `position`, per control or for the whole app. `hidden` leaves a
  control's label to screen readers, with no space kept for it and no tooltip. `border` puts it in
  the top border of the new text field (below); every other control treats it as `top`.
- **Progress bar**: `kawai-progress-bar`, a labelled bar for a task that takes a while. It fills
  from `min` to `max` (default 0 and 100) as `value` grows, or shows a moving stripe while
  `indeterminate`, in the same element, so a task can start unknown and fill later without the
  layout moving. Under reduced motion the stripe pulses and the fill jumps.
  - `status` ends the task: `success` fills the bar, `error` leaves it where it stopped (empty while
    `indeterminate`), each with a mark and the `statusLabels` text (default `Done` and `Failed`).
    Say why a task failed in your own text and link it with `aria-describedby`, an input that
    reaches the bar.
  - Screen readers don't announce a bar that changes, so it says it itself, politely: its label at
    the start, the value every 25 %, reached checkpoints and the end. `announce` changes that
    (`[announce]="10"`, options, or `null` for nothing). `announceLabels` words it, by default with
    the label (`Copying: 25 %`), so several bars can be told apart. A `value` that goes down after
    going up starts a new task, announced from the start.
  - `display`: the value text at the `end` of the bar (default), at the `top` or `bottom`, with
    `align`, or `null` for none; the status text still shows then. `format` writes the value
    wherever it is shown or heard. Default a rounded percentage, `58 %`.
  - `segments` splits the track into equal parts (`5`) or at given values (`[10, 40, 70, 100]`).
    `buffer` draws a lighter second fill, and `endMark` a dot where "full" is.
  - `checkpoints` (`{ value, label }`) are points on the bar with their text in a tooltip. Each is a
    tab stop, so keep them few; `checkpointLabels` translates what screen readers hear. One at `min`
    or `max` makes the track a little shorter there.
  - `checkpointStyle`: `circle` (default), `square`, `diamond`, `bar`, `check` or `number`. Where
    segments meet, the track opens around a checkpoint; `{ onSegments: 'overlay' }` puts it on top
    instead. `<ng-template kawaiProgressBarCheckpoint let-reached>` draws your own.
  - The label options, `format`, `display`, `statusLabels`, `checkpointLabels`, `checkpointStyle`,
    `announce`, `announceLabels` and `endMark` also through
    `provideKawaiDefaults({ progressBar: { … } })`.
  - Styled by the `--kawai-comp-progress-bar-*` tokens, e.g. `-track-size` (the bar's thickness) and
    `-fill-background`. Exported types: `ProgressBarStatus`, `ProgressBarCheckpoint`,
    `ProgressBarCheckpointStyle` (with `ProgressBarCheckpointShape` and
    `ProgressBarCheckpointOnSegments`), `ProgressBarCheckpointLabels`,
    `ProgressBarCheckpointTemplateContext`, `ProgressBarDisplayOptions` (with
    `ProgressBarDisplayPosition` and `ProgressBarDisplayAlign`), `ProgressBarStatusLabels`,
    `ProgressBarAnnounceOptions`, `ProgressBarAnnounceLabels`, `ProgressBarFormat`,
    `ProgressBarDefaults` and `ProgressBarDefaultsConfig`, with `KAWAI_PROGRESS_BAR_DEFAULTS`.
- **Range slider**: `kawai-range-slider`, a slider with two handles that picks a range,
  `{ start, end }` (`SliderRange`). Works like the new slider (below), with the same options,
  keys, handle shapes and form support, except:
  - Its bounds are `floor` and `ceiling` (default 0 and 100), not `min` and `max`: Angular wants
    those typed like the value, so Signal Forms never sets them. Bind them yourself, next to
    `[formField]` too.
  - `collision`: a handle that reaches the other stops there (`block`, default) or moves it along
    (`push`). `minGap` (default 0) keeps them apart either way. With both on one value, the
    direction you drag picks the handle.
  - Pressing the track moves the nearer handle. The text display reads "3 – 6", and
    `display="field"` shows two fields. A number typed past the other end moves that end along,
    also with `block`, so a new range can be typed in any order.
  - Screen readers hear a group named by the label, with the handles named by `startHandleLabel`
    and `endHandleLabel` (default `Minimum {label}` and `Maximum {label}`), which an app translates
    once through `provideKawaiDefaults({ rangeSlider: { … } })`.
  - One `<ng-template kawaiRangeSliderHandle>` draws both handles; `handle` in its context
    (`start` or `end`) tells them apart.
  - Styled by its own `--kawai-comp-range-slider-*` tokens. Exported types: `SliderRange`,
    `RangeSliderCollision`, `RangeSliderHandleContext`, `RangeSliderDefaults` and
    `RangeSliderDefaultsConfig`, with `KAWAI_RANGE_SLIDER_DEFAULTS` and
    `KAWAI_RANGE_SLIDER_TICK_DEFAULTS`.
- **Segmented control**: `orientation="vertical"` puts the options in a column, each as wide as
  the control and at least `--kawai-sys-size-target-min` (24px) tall. Up and Down move between the
  options, Left and Right too with radio semantics, and a label at the start sits level with the
  first option, however tall the options are. Set it per control; `provideKawaiDefaults()` has no
  key for it. Its type is exported as `SegmentedControlOrientation`.
- **Segmented control**: `--kawai-comp-segmented-control-option-min-size` sets the options'
  minimum height, in a row and in a column (e.g. `2.75rem` for larger touch targets). Left unset,
  a row is as tall as before and a column's options are 24px.
- **Segmented control**: `optionAlign` (`start`, `center`, `end`) places each option's text within
  the option. Default `center` in a row and `start` in a column. Also through
  `provideKawaiDefaults({ segmentedControl: { optionAlign } })`. Its type is exported as
  `SegmentedControlOptionAlign`.
- **Slider**: `kawai-slider`, a labelled slider that picks a number between `min` and `max`
  (default 0 and 100) in steps of `step` (default 1, decimals allowed). Drag the handle, press the
  track, or use the keys: arrows by `step`, Page Up, Page Down and Shift+arrow by `largeStep`
  (default a tenth of the range), Home and End. The handle is a native range input, so touch
  screen readers can adjust it.
  - `value` changes live while dragging; `valueCommit` fires once a change is finished (the
    pointer let go, a key, the typed field), for work too slow to redo on every move. When a touch
    turns out to scroll the page, `value` goes back and nothing is committed.
  - A form control like the number stepper: bind `[(value)]`, or use it with Signal Forms
    (`[formField]`, which also sets `min`, `max` and `readonly` from the schema), reactive forms
    or `ngModel`. It takes `disabled`, `readonly`, `invalid` and `touched`, emits `touch`, and
    `focus()` focuses the handle. There is no `required`: a slider always has a value.
    `aria-describedby` is an input that reaches the handle and the field.
  - `display`: the value as `text` (default) or a `field` to type an exact number into, which
    applies on blur or Enter; beside, above or below the track (`position`, `align`), or `null`
    for none.
  - `format` writes every value shown or heard (`(value) => value + ' MB'`), except in the typed
    field. Default: the number with as many decimals as `step`.
  - `tooltip` shows the value at the handle while it is dragged or has keyboard focus; `ticks`
    marks every step or chosen values, with `labels` if wanted; `endLabels` writes `min` and `max`
    `below` or `beside` the track's ends. All off by default.
  - `handle`: `circle` (default), `square`, `bar` or `diamond` on the line, `triangle` or `pin`
    pointing down at it from above, and `triangle-opposite` or `pin-opposite` pointing up from
    below (from the sides on a vertical slider). `<ng-template kawaiSliderHandle let-text="text">`
    draws your own instead.
  - `orientation="vertical"` makes it a column with `min` at the bottom, its track as long as
    `--kawai-comp-slider-track-length` (default 12rem).
  - `disabled` and `readonly` keep it focusable and block every change. Disabled looks muted; a
    `<fieldset disabled>` mutes and blocks it too. `readonlyStyle` draws read-only `outlined`
    (default), `normal` or as the `track` alone, without a handle.
  - The label, `display`, `format`, `tooltip`, `ticks`, `endLabels`, `handle`, `readonlyStyle` and
    `orientation` also through `provideKawaiDefaults({ slider: { … } })`.
  - Styled by the `--kawai-comp-slider-*` tokens, e.g. `-track-size` (the line's thickness) and
    `-handle-size`. Exported types: `SliderDisplayOptions` (with `SliderDisplayKind`,
    `SliderDisplayPosition` and `SliderDisplayAlign`), `SliderTickOptions`, `SliderEndLabels`,
    `SliderFormat`, `SliderHandleShape`, `SliderHandleContext`, `SliderReadonlyStyle`,
    `SliderOrientation`, `SliderDefaults` and `SliderDefaultsConfig`, with `KAWAI_SLIDER_DEFAULTS`
    and `KAWAI_SLIDER_TICK_DEFAULTS`.
- **Spinner**: a choice of looks, set per spinner or for the whole app with
  `provideKawaiDefaults({ spinner: { variant, ghost } })`, which the spinner in a loading
  `kawai-button` follows too.
  - `variant`: `arc` (default, the look so far), `breathing` (the arc grows and shrinks as it
    turns), `comet` (it fades from its tail to a bright, round head), `dual` (two short arcs on
    opposite sides), `orbit` (a dot circling the ring), `pulse` (a ring growing from the center
    and fading out), `ripple` (two such rings, one after the other), `segments` (eight spokes
    lighting up in turn), `dots` (three dots growing in turn), `bars` (three bars rising in turn)
    or `grid` (a 3×3 grid lighting up in a diagonal wave). Under reduced motion every look moves
    slower, and `breathing` stops growing and shrinking.
  - `variant` also takes your own component class, drawn inside the spinner's box instead. The
    spinner keeps its `aria-label` and `progressbar` role and hides your component from screen
    readers; your component slows its own animation under reduced motion and must contain
    nothing focusable. A `kawai-spinner` inside your component never draws your component again:
    it takes the nearest built-in look set above it, else `arc`.
  - `ghost`: a still, faint copy of the shape behind it (the full ring behind the ring looks,
    every dot, bar, spoke or cell dimmed behind the others), colored by
    `--kawai-comp-spinner-ghost-color`. Ignored with your own component, and hidden under forced
    colors.
  - `--kawai-comp-spinner-motion-easing`: the easing of the breathing arc.
- **Switch**: `kawai-switch`, a labelled on/off switch for a setting that applies at once: a
  native checkbox with the `switch` role, drawn as a track and thumb. A click on it, its label or
  its state text, Space and Enter toggle it; Enter never submits a surrounding form. Some screen
  readers (NVDA with Firefox, iOS VoiceOver) call it a checkbox.
  - A form control like the number stepper and segmented control: bind `[(value)]`, or use it
    with Signal Forms (`[formField]`), reactive forms or `ngModel`. It takes `disabled`,
    `readonly`, `required`, `invalid` and `touched`, emits `touch`, and `focus()` focuses it.
    `required` means "must be on" only with Signal Forms' `required()`; reactive forms check that
    with `Validators.requiredTrue`, which doesn't set it. `aria-describedby` is an input that
    reaches the switch.
  - `label`: the text or label options, above the switch, or beside it with
    `position: 'start'` in a column as wide as `--kawai-comp-switch-label-width`.
  - `indicator`: what shows the state besides colour, hidden from screen readers: `icons`
    (default, a check when on and a dash when off, on the thumb), `text` (`stateLabels` after
    the track, default `On` and `Off`), `both`, or `null` for nothing. State text with too little
    room is cut off with an ellipsis, and its tooltip shows the whole word.
  - `disabled`, `readonly` and `loading` keep it focusable and block every toggle. Disabled looks
    muted, also inside a `<fieldset disabled>`. `readonlyStyle` says how read-only stands apart:
    `hollow` (default) draws its thumb as a ring, `filled` gives every other switch's off track a
    faint fill, so only the read-only one is outlined.
  - `loading`, set while your app applies a slow change, puts a spinner on the thumb (following
    the `spinner` defaults); once it has lasted `statusAnnounceDelay` (default 2000 ms), screen
    readers hear `statusLabels.loading` (default `Applying {label}`, where `{label}` is the label
    text). When `loading` ends and a one-way `[value]` was never set to the user's toggle (the
    apply failed), the switch goes back to your value and emits it in `valueChange`, so ignore a
    change equal to your own value. `[(value)]` and forms aren't affected.
  - Every option also through `provideKawaiDefaults({ switch: { … } })`, so `stateLabels` and
    `statusLabels` are translated once for the app. Exported types: `SwitchIndicator`,
    `SwitchReadonlyStyle`, `SwitchStateLabels`, `SwitchStatusLabels`, `SwitchDefaults` and
    `SwitchDefaultsConfig`, with `KAWAI_SWITCH_DEFAULTS`.
  - Styled by the `--kawai-comp-switch-*` tokens for the track, thumb, icons, state text, label,
    gaps, focus ring and motion, with `-checked`, `-readonly` and `-disabled` versions where a
    state changes the color.
- **Text field**: `kawai-text-field`, a labelled box for typed text: names, searches, passwords,
  notes. It renders the native `<input>` or `<textarea>` itself, with the label, hint, error and
  character counter linked to it.
  - A form control like the number stepper: bind `[(value)]`, or use it with Signal Forms
    (`[formField]`, which also sets `maxLength`, `readonly` and `name`), reactive forms or
    `ngModel`. It takes `disabled`, `readonly`, `required`, `invalid`, `touched` and `errors`, and
    emits `touch`. `focus()` focuses it, and `select()` also selects its text, so typing replaces
    it. Enter submits a surrounding form.
  - `hint` and `error` sit in the bottom border on one line, where the error takes the hint's
    place, or `below` the box (`hintPosition`, `errorPosition`). The error shows once the field is
    touched: your `error` text, else the first `message` among the Signal Forms errors. Reactive
    forms and `ngModel` have no messages, so bind `error` there. A new error is announced while
    focus is in the field. Put `novalidate` on a plain `<form>` with `required` fields, or the
    browser shows its own message first.
  - `overflow`: text wider than the box scrolls sideways (`scroll`, default), faded at a side where
    it goes on (`--kawai-comp-text-field-fade-size: 0px` turns that off), or wraps while the field
    gets taller (`grow`, with `minLines` and `maxLines`). Enter still submits a growing field, and
    pasted line breaks become spaces.
  - `lineBreaks` makes it a text area, where Enter starts a new line. Set it per field;
    `provideKawaiDefaults()` has no key for it.
  - `type`: `text` (default), `password`, `email`, `url`, `tel` or `search`. Only `text` can grow or
    take line breaks. A password has a show/hide button (`passwordButton`) and is hidden again when
    the form is submitted or reset, or the field is `disabled`. In a `<fieldset disabled>` a shown
    password is only drawn as dots, and screen readers may still read it. Set `autocomplete` on it
    (`current-password` or `new-password`).
  - `maxLength` adds a character counter, from the start or later (`[counter]="120"`,
    `counter="75%"`, `null` for never). Longer text is allowed and makes the field look invalid;
    `atMaxLength="stop"` stops typing there instead. Blocking the form takes the form's own rule.
  - `clearButton` adds a button that empties the field. `<ng-template kawaiTextFieldPrefix>` and
    `<ng-template kawaiTextFieldSuffix>` put your own icons, text or buttons inside the box.
  - `placeholder`, `autocomplete`, `inputmode`, `enterkeyhint`, `autocapitalize`, `spellcheck`,
    `name` and `aria-describedby` are inputs that reach the native element.
  - `disabled` and `readonly` keep it focusable and block every change. Disabled looks muted, also
    inside a `<fieldset disabled>`, and is left out of the submitted form, like a native disabled
    field; read-only is filled.
  - The label options, `hintPosition`, `errorPosition`, `overflow`, `atMaxLength`, `counter`,
    `clearButton` and `passwordButton` also through `provideKawaiDefaults({ textField: { … } })`,
    and so are `clearLabel`, `passwordLabels` and `counterLabels`, the texts to translate.
  - Styled by the `--kawai-comp-text-field-*` tokens. Exported types: `TextFieldType`,
    `TextFieldOverflowOptions` (with `TextFieldOverflowMode`), `TextFieldMessagePosition`,
    `TextFieldAtMaxLength`, `TextFieldCounter`, `TextFieldCounterLabels`, `TextFieldPasswordLabels`,
    `TextFieldError`, `TextFieldTemplateContext`, `TextFieldDefaults` and `TextFieldDefaultsConfig`,
    with `KAWAI_TEXT_FIELD_DEFAULTS`.
- **Theme**: `--kawai-sys-color-surface-active`, one step beyond `surface-hover` (light `#e6e6e6`,
  dark `#242a38`), for the hover of a filled switch track and the progress bar's track. A palette of
  your own that sets `surface-hover` should set it too.

### Changed

- **Breaking** **Theme**: the default palettes are red and near-black instead of blue. Light:
  primary `#e41138` on white, with near-black text. Dark: primary `#f4627d` on a `#0c0e14` surface.
  `secondary` is now the same gray as `text-muted`; success and danger keep their colors. To keep
  the 0.2.0 colors, set them in your global styles:

  ```css
  :root {
    --kawai-ref-light-surface-hover: #eef1f4;
    --kawai-ref-light-surface-active: #dde3e9;
    --kawai-ref-light-text: #1f2328;
    --kawai-ref-light-text-muted: #57606a;
    --kawai-ref-light-primary: #0a58b8;
    --kawai-ref-light-primary-hover: #08458f;
    --kawai-ref-light-secondary: #3e5068;
    --kawai-ref-light-border: #808a95;

    --kawai-ref-dark-surface: #1b1e23;
    --kawai-ref-dark-surface-hover: #2a2f37;
    --kawai-ref-dark-surface-active: #353b44;
    --kawai-ref-dark-surface-raised: #2c3139;
    --kawai-ref-dark-text: #e6e9ed;
    --kawai-ref-dark-text-muted: #a3abb5;
    --kawai-ref-dark-primary: #79b8ff;
    --kawai-ref-dark-primary-hover: #a8d1ff;
    --kawai-ref-dark-on-primary: #1b1e23;
    --kawai-ref-dark-secondary: #b9c4d4;
    --kawai-ref-dark-border: #6f7885;
    --kawai-ref-dark-on-success: #1b1e23;
    --kawai-ref-dark-on-danger: #1b1e23;
  }
  ```

- **Breaking** **Theme**: `--kawai-sys-color-primary` text no longer reaches 4.5:1 on
  `--kawai-sys-color-surface-hover` in the default light palette. Where your own CSS puts primary
  text on it, use `--kawai-sys-color-primary-hover`, as the components do.
- **Number stepper**, **Segmented control**: their elements are now `position: relative`, which a
  hidden label needs. If your global CSS gives one another `position`, put that on an element around
  it instead.
- **Segmented control**: with radio semantics, the group tells assistive technology which way its
  options run (`aria-orientation`): `horizontal` in a row, `vertical` in a column.
- **Spinner**: the `kawai-spinner` element is now `inline-grid` (it was `inline-block`), so the
  ghost and your own component sit in the spinner's box. If your CSS sets its `display`, use
  `grid` or `inline-grid`, or the ghost ends up below the shape.

### Fixed

- **Tooltip**: typing in a text box no longer closes an open tooltip when the box scrolls its own
  text.
- **Tooltip**: near the side of the window, a tooltip wider than its text could cover the text or
  its control. It now slides into the window and opens on the side that has room.

## [0.2.0] - 2026-12-01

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
    per button; `provideKawaiDefaults()` has no key for it. A status and `disabled` still win over
    it. Styled by `--kawai-comp-button-danger-color` and `-danger-color-hover` (outlined and text
    only), `-primary-danger-color`, `-primary-danger-background` and
    `-primary-danger-background-hover` (filled), and `-secondary-danger-border-color`.
  - `overflow`: content wider than the button wraps (`wrap`, default), stays on one line
    (`truncate`) or wraps onto at most `n` lines (`{ lines: n }`), cut off with an ellipsis. Cut
    off, its full text opens in a tooltip on hover or keyboard focus, but not while a status shows,
    nor when your own `kawaiTooltip` on the button opens instead (a truncation-only one doesn't, so
    the full text stays). Also through `provideKawaiDefaults({ button: { overflow } })`. Not on a
    link.
  - `--kawai-comp-button-*` tokens.
- **Spinner**: `kawai-spinner`, an indeterminate loading indicator sized from the text around it.
  With an `aria-label` it is a named `progressbar`; without one it is decorative. Turns 3× slower
  under reduced motion.
- **Theme**: `--kawai-sys-focus-ring-offset`, the gap between the stepper's and segmented
  control's parts and their focus ring.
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
- **Accordion**: `disabled`. The header button stays focusable (`aria-disabled`) but never toggles;
  the body keeps its current state. Inside a `<fieldset disabled>` the header looks disabled too.
- **Number stepper**: works as a form control with Signal Forms (`[formField]`), reactive forms
  (`formControlName`, `[formControl]`) and `ngModel`, through Angular's signal form-control
  contract, so it needs no `@angular/forms` of its own. The form sets `disabled`, and marks the
  stepper touched when focus leaves it, or when − or + is clicked without taking focus (Safari and
  Firefox on macOS); the new `touch` output signals it. A value the form writes doesn't emit
  `valueChange`. `value` is optional, and `[(value)]` binds it two-way without a form.
- **Number stepper**: `required`, `invalid` and `touched`, which forms set themselves: screen
  readers say "required" on the field, and "invalid entry" once it is touched, not before the user
  has been through it. Bound by hand without `[touched]`, `invalid` is heard at once (`touched`
  defaults to `true`). With Signal Forms, `min`, `max` and `readonly` come from the schema
  (`min(path.guests, 0)`), so don't bind `[min]` next to `[formField]`.
- **Number stepper**: `readonly`: nothing changes the value, but the stepper doesn't look
  disabled; screen readers say "read only".
- **Number stepper**, **Segmented control**: `aria-describedby`, an input that reaches the field
  (or the group of options), e.g. for your error text; `[attr.aria-describedby]` stays on the host,
  and a dev-mode warning says so. `focus()` focuses the field (or the selected option, else the
  first), and Signal Forms' `focusBoundControl()` uses it.
- **Number stepper**: `disabled`. The field is read-only and the buttons do nothing, but both stay
  focusable (`aria-disabled`), so screen readers still find the field and its value.
- **Segmented control**: `deselectable` (default `false`). Pressing the selected option again then
  clears it: `valueChange` emits `null`, and the options are toggle buttons unless `semantics`
  says otherwise. Set it per instance; `provideKawaiDefaults()` has no key for it, so `null` never
  reaches a parent that isn't written for it.
- **Segmented control**: works as a form control with Signal Forms (`[formField]`), reactive forms
  (`formControlName`, `[formControl]`) and `ngModel`, through Angular's signal form-control
  contract. The form sets `disabled`, and marks the control touched when focus leaves it, or when
  an option is clicked without taking focus (Safari and Firefox on macOS); the new `touch` output
  signals it. A value the form writes doesn't emit `valueChange`. `value` is optional (default
  `null`), and `[(value)]` binds it two-way.
- **Segmented control**: `required`, `invalid` and `touched`, which forms set themselves: screen
  readers say "required" on a radio group (toggle buttons can't say it), and "invalid entry" once
  the control is touched. Bound by hand without `[touched]`, `invalid` is heard at once.
- **Segmented control**: `disabled` on the control, and `disabled` on a single option. Disabled
  options stay focusable (`aria-disabled`) but can't be selected, and arrow keys that select skip
  them; a selected one stays selected.
- **Segmented control**: `semantics`: `radio` (default) makes the options radio buttons in a
  radio group: screen readers say "Grid, radio button, selected, 2 of 3", the group is one Tab
  stop, and Up and Down work like Left and Right. `toggle` (the default with `deselectable`) makes
  them toggle buttons, each a Tab stop: "Grid, toggle button, pressed". Also through
  `provideKawaiDefaults({ segmentedControl: { semantics } })`, which beats the `deselectable`
  default.
- **Segmented control**: `arrowKeys`: `select` (default) moves to the neighbouring option and
  selects it; `focus` only moves focus, and Enter or Space selects. Also through
  `provideKawaiDefaults()`.

### Changed

- **Breaking** **Info panel**: links and button items are small secondary `kawai-button`s: bold,
  in the small font size, with more padding and the button's hover and focus ring. Long text
  still stays on one line with a tooltip. Restyle them with `--kawai-comp-button-*` set on the
  panel (`kawai-info-panel { --kawai-comp-button-radius: 0 }`). The panel sets their width and
  overflow itself, so `button` defaults for those don't reach them; `button.sizes.sm` does.
- **Breaking** **Info panel**: table columns are aligned to the start by default; in 0.1.0 every
  column was aligned to the end. Set `align: 'end'` on number columns:
  `columns: ['Planet', { label: 'Moons', align: 'end' }]`.
- **Breaking** **Accordion**: the landmark moved from the `kawai-accordion` host to its expanded
  body, named by the header button, as the ARIA accordion pattern describes; a collapsed accordion
  is no landmark. Tests or styles that looked for `role="region"` on the host now find the body.
- **Breaking** **Segmented control**: each option is a button, no longer a native radio. By
  default it is still announced as a radio button in a radio group named by the label ("radio
  button, 2 of 3", one Tab stop), with `role="radio"` and `aria-checked`. Enter or Space selects;
  Left and Right still select the neighbouring option (swapped right to left), Home and End the
  first and last. Tests that looked for `input[type="radio"]` or `:checked` now find
  `[role="radio"][aria-checked="true"]`, or `button[aria-pressed="true"]` on a `deselectable`
  control (toggle buttons) or with `semantics: 'toggle'`.
- **Breaking** **Segmented control**: `value` takes `null` (no option selected), and
  `valueChange` is typed `T | null`. A press only emits `null` with `deselectable`, but a handler
  that sets a non-null signal, `(valueChange)="range.set($event)"` on a `signal<Range>`, no longer
  compiles: widen the signal to `signal<Range | null>`, or skip `null` in a method.
- **Breaking** **Number stepper**: `value` takes `null`, an empty field, and `valueChange` is typed
  `number | null`. Clearing the field emits `null` at once; in 0.1.0, leaving it empty put the
  last value back. − and + on an empty field start at 0, or the nearest limit when 0 is outside
  them. A handler that sets a `signal<number>` no longer compiles: widen it to
  `signal<number | null>`.
- **Breaking** **Number stepper**, **Segmented control**: they now set their own `value` when the
  user changes it. A one-way `[value]` whose handler ignores a change no longer keeps the old value
  shown, so a parent can't turn a change down that way. Bind `[(value)]` (or update `value` in the
  handler); to stop a change, use `disabled` or validate in a form.
- **Number stepper**: `min` and `max` are optional; left out, that side has no limit.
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
- **Tooltip**: `onlyWhenTruncated` also opens for text that wraps and is cut off at the bottom (a
  line clamp, or a box with a fixed height), not only at the end of a line. One line that fits
  never counts, even under a `line-height` tighter than its glyphs.
- **Tooltip**: truncation tooltips share one `ResizeObserver` and measure before they write, so
  many truncated texts (info panel cells) cost one layout per render.
- **Peer dependencies**: Angular `^22.0.0` (was `^22.2.0`), checked by building against 22.0.0.

### Fixed

- **Defaults**: several `provideKawaiDefaults()` calls in one `providers` array now stack, a later
  one winning field by field. Before, only the last one counted.
- **Tooltip**: has a visible edge in forced-colors mode (Windows High Contrast).
- **Number stepper**: − and + work when `value` is outside `min`..`max` or not a whole number (a
  form wrote it): they step to the nearest whole number inside the limits. Before, they did
  nothing.
- **Number stepper**: a native form reset (`<button type="reset">`) no longer empties the field
  while `value` keeps its number.
- **Number stepper**, **Segmented control**: inside a `<fieldset disabled>` they look disabled, and
  in forced-colors mode disabled parts use the system's gray; the selected option uses the
  system's highlight.

### Removed

- **Breaking** **Accordion**: `toggled`. Use `expandedChange`, which fires in the same cases with
  the value `expanded` should take: `(toggled)="toggle()"` becomes
  `(expandedChange)="toggle()"`, or bind `[(expanded)]`.
- **Breaking** **Info panel**: the `--kawai-comp-info-panel-button-*` tokens and
  `--kawai-comp-info-panel-focus-ring-color`, now that the panel's links and buttons are
  `kawai-button`s. Set these on the panel instead (on `kawai-info-panel` they also reach the
  `kawai-button`s in your cell templates):

  | Removed                                           | Use instead                                      |
  | ------------------------------------------------- | ------------------------------------------------ |
  | `--kawai-comp-info-panel-button-padding`          | `--kawai-comp-button-padding`                    |
  | `--kawai-comp-info-panel-button-padding-x`        | `--kawai-comp-button-padding-x`                  |
  | `--kawai-comp-info-panel-button-padding-y`        | `--kawai-comp-button-padding-y`                  |
  | `--kawai-comp-info-panel-button-radius`           | `--kawai-comp-button-radius`                     |
  | `--kawai-comp-info-panel-button-min-size`         | `--kawai-comp-button-min-size`                   |
  | `--kawai-comp-info-panel-button-color`            | `--kawai-comp-button-secondary-color`            |
  | `--kawai-comp-info-panel-button-color-hover`      | `--kawai-comp-button-secondary-color-hover`      |
  | `--kawai-comp-info-panel-button-background-hover` | `--kawai-comp-button-secondary-background-hover` |
  | `--kawai-comp-info-panel-button-border-color`     | `--kawai-comp-button-secondary-border-color`     |
  | `--kawai-comp-info-panel-focus-ring-color`        | `--kawai-comp-button-focus-ring-color`           |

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

[0.4.0]: https://www.npmjs.com/package/kawai-ui/v/0.4.0
[0.3.0]: https://www.npmjs.com/package/kawai-ui/v/0.3.0
[0.2.0]: https://www.npmjs.com/package/kawai-ui/v/0.2.0
[0.1.0]: https://www.npmjs.com/package/kawai-ui/v/0.1.0
