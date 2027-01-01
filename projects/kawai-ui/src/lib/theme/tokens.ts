/**
 * Every CSS custom property kawai-ui reads or declares. Types only, no runtime behavior.
 * Kept in sync with `styles/kawai-theme.css` and component styles by `npm run check:theme`.
 *
 * Naming: `--kawai-<tier>-…`
 *   ref   `--kawai-ref-<mode>-<role>`                         raw palette per mode
 *   sys   `--kawai-sys-<category>-<name>`                     semantic, what themes set
 *   comp  `--kawai-comp-<component>[-<part>]-<property>[-<state>]`  per component, unset by default
 */

/** Attribute an app sets on any element to choose the theme for that subtree. */
export const KAWAI_THEME_ATTRIBUTE = 'kawai-theme';

/** Built-in values for {@link KAWAI_THEME_ATTRIBUTE}. Apps may define their own values too. */
export type KawaiBuiltInTheme = 'light' | 'dark' | 'auto';

/** Attribute an app sets on `<html>` or any element to choose the contrast (a {@link KawaiContrast}). */
export const KAWAI_CONTRAST_ATTRIBUTE = 'kawai-contrast';

/**
 * Values for {@link KAWAI_CONTRAST_ATTRIBUTE}, for every look:
 * - `auto`, the same as leaving the attribute out: `strong` while the system asks for more contrast
 *   (`prefers-contrast: more`), else `normal`.
 * - `normal`: faint lines and see-through glass. The edges that mark a control are below 3:1, and
 *   text on glass can lose contrast over a busy or matching backdrop, so it does not meet WCAG AA
 *   there.
 * - `strong`: clear lines around every control, 3:1, and glass opaque enough that text on it keeps
 *   4.5:1 over any backdrop. Labels, value texts and focus rings outside the glass sit on the
 *   app's backdrop, as in any look.
 */
export type KawaiContrast = 'auto' | 'normal' | 'strong';

export const KAWAI_REF_TOKENS = [
  '--kawai-ref-light-surface',
  '--kawai-ref-light-surface-hover',
  '--kawai-ref-light-surface-active',
  '--kawai-ref-light-surface-raised',
  '--kawai-ref-light-text',
  '--kawai-ref-light-text-muted',
  '--kawai-ref-light-primary',
  '--kawai-ref-light-primary-hover',
  '--kawai-ref-light-on-primary',
  '--kawai-ref-light-primary-text',
  '--kawai-ref-light-secondary',
  '--kawai-ref-light-secondary-hover',
  '--kawai-ref-light-on-secondary',
  '--kawai-ref-light-border',
  '--kawai-ref-light-border-strong',
  '--kawai-ref-light-divider',
  '--kawai-ref-light-fill',
  '--kawai-ref-light-fill-strong',
  '--kawai-ref-light-fill-value',
  '--kawai-ref-light-fill-thumb',
  '--kawai-ref-light-tile',
  '--kawai-ref-light-tile-hover',
  '--kawai-ref-light-raised-tray',
  '--kawai-ref-light-raised-switch-off',
  '--kawai-ref-light-track',
  '--kawai-ref-light-track-strong',
  '--kawai-ref-light-switch-off',
  '--kawai-ref-light-shadow',
  '--kawai-ref-light-shadow-thumb',
  '--kawai-ref-light-shadow-raised',
  '--kawai-ref-light-shadow-tile',
  '--kawai-ref-light-shadow-tile-popup',
  '--kawai-ref-light-shadow-filled',
  '--kawai-ref-light-shadow-well',
  '--kawai-ref-light-success',
  '--kawai-ref-light-on-success',
  '--kawai-ref-light-danger',
  '--kawai-ref-light-danger-hover',
  '--kawai-ref-light-on-danger',
  '--kawai-ref-dark-surface',
  '--kawai-ref-dark-surface-hover',
  '--kawai-ref-dark-surface-active',
  '--kawai-ref-dark-surface-raised',
  '--kawai-ref-dark-text',
  '--kawai-ref-dark-text-muted',
  '--kawai-ref-dark-primary',
  '--kawai-ref-dark-primary-hover',
  '--kawai-ref-dark-on-primary',
  '--kawai-ref-dark-primary-text',
  '--kawai-ref-dark-secondary',
  '--kawai-ref-dark-secondary-hover',
  '--kawai-ref-dark-on-secondary',
  '--kawai-ref-dark-border',
  '--kawai-ref-dark-border-strong',
  '--kawai-ref-dark-divider',
  '--kawai-ref-dark-fill',
  '--kawai-ref-dark-fill-strong',
  '--kawai-ref-dark-fill-value',
  '--kawai-ref-dark-fill-thumb',
  '--kawai-ref-dark-tile',
  '--kawai-ref-dark-tile-hover',
  '--kawai-ref-dark-raised-tray',
  '--kawai-ref-dark-raised-switch-off',
  '--kawai-ref-dark-track',
  '--kawai-ref-dark-track-strong',
  '--kawai-ref-dark-switch-off',
  '--kawai-ref-dark-shadow',
  '--kawai-ref-dark-shadow-thumb',
  '--kawai-ref-dark-shadow-raised',
  '--kawai-ref-dark-shadow-tile',
  '--kawai-ref-dark-shadow-tile-popup',
  '--kawai-ref-dark-shadow-filled',
  '--kawai-ref-dark-shadow-well',
  '--kawai-ref-dark-success',
  '--kawai-ref-dark-on-success',
  '--kawai-ref-dark-danger',
  '--kawai-ref-dark-danger-hover',
  '--kawai-ref-dark-on-danger',
] as const;

export const KAWAI_SYS_TOKENS = [
  '--kawai-sys-color-surface',
  '--kawai-sys-color-surface-hover',
  '--kawai-sys-color-surface-active',
  '--kawai-sys-color-surface-raised',
  '--kawai-sys-color-text',
  '--kawai-sys-color-text-muted',
  /** The fill of a primary part, focus rings and marks. Red text is `primary-text`. */
  '--kawai-sys-color-primary',
  '--kawai-sys-color-primary-hover',
  /** Text and marks on a filled `primary` background. */
  '--kawai-sys-color-on-primary',
  /** Primary-colored text on a surface: `primary` itself is too dark to read in dark mode. */
  '--kawai-sys-color-primary-text',
  '--kawai-sys-color-secondary',
  '--kawai-sys-color-secondary-hover',
  '--kawai-sys-color-on-secondary',
  /**
   * The edge of a control: faint, below 3:1, until the contrast (`kawai-contrast`) is strong.
   * Calculated, like every color with a `-normal` twin: a theme sets the twin, which is the color at
   * normal contrast, and never the color itself, or it stops following the contrast.
   */
  '--kawai-sys-color-border',
  '--kawai-sys-color-border-normal',
  /** The same edge under strong contrast: 3:1 on every surface. */
  '--kawai-sys-color-border-strong',
  /** The edge of a part that has none until the contrast is strong: an accordion, a slider's rail. */
  '--kawai-sys-color-border-contrast',
  /** How much of `border-strong` those edges take: 0% at normal contrast, 100% at strong. */
  '--kawai-sys-border-mix',
  /** Lines that only separate: a popup's edge, the lines in a list or a table. */
  '--kawai-sys-color-divider',
  '--kawai-sys-color-divider-normal',
  /** A flat gray part: an accordion, a segmented control's tray, a control that can't be changed. */
  '--kawai-sys-color-fill',
  /** The same for a small part, which needs more to be seen: a checkbox, a switch, a slider's rail. */
  '--kawai-sys-color-fill-strong',
  /** What says the value on a `fill-strong`: the fill and handle of a slider that can't be moved. */
  '--kawai-sys-color-fill-value',
  '--kawai-sys-color-fill-value-normal',
  /** The chosen part on a `fill`: the segmented control's pill. */
  '--kawai-sys-color-fill-thumb',
  /** The empty part of a slider or a progress bar. Under strong contrast the fill is 3:1 on it. */
  '--kawai-sys-color-track',
  '--kawai-sys-color-track-normal',
  /** The same under strong contrast. */
  '--kawai-sys-color-track-strong',
  /** The track of a switch that is off. */
  '--kawai-sys-color-switch-off',
  '--kawai-sys-color-shadow',
  /** Success text and marks on a surface, and the fill of a filled success state. */
  '--kawai-sys-color-success',
  /** Text and marks on a filled `success` background. */
  '--kawai-sys-color-on-success',
  /** Error and destructive text and marks on a surface, and the fill of a filled error state. */
  '--kawai-sys-color-danger',
  /** Hover of `danger`: text, and the fill of a filled danger button. */
  '--kawai-sys-color-danger-hover',
  /** Text and marks on a filled `danger` background. */
  '--kawai-sys-color-on-danger',
  /** The shadow of what floats above the page: a popup, a tooltip. */
  '--kawai-sys-shadow-raised',
  /** The small shadow of the segmented control's pill. */
  '--kawai-sys-shadow-thumb',
  /** A part that stands up from the page in the `raised` look: a field, a tile, an outlined button. */
  '--kawai-sys-color-tile',
  /** The hover background of one. */
  '--kawai-sys-color-tile-hover',
  /** The soft shadow around one, in place of a border. */
  '--kawai-sys-shadow-tile',
  /** The shadow of what floats above the page in `raised`. */
  '--kawai-sys-shadow-tile-popup',
  /** The pressed-in tray of a raised segmented control, and the shadow inside it. */
  '--kawai-sys-color-raised-tray',
  '--kawai-sys-shadow-well',
  /** A raised switch that is off: `switch-off` under strong contrast. */
  '--kawai-sys-color-raised-switch-off',
  '--kawai-sys-color-raised-switch-off-normal',
  /**
   * What `raised` paints over the color of a filled part, a little darker to the bottom. It goes
   * first in a `background`: `var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary)`.
   * `none` turns it off.
   */
  '--kawai-sys-shade-filled',
  /** The shadow of a filled part in `raised`, and of one in the primary or the danger color. */
  '--kawai-sys-shadow-filled',
  '--kawai-sys-shadow-filled-primary',
  '--kawai-sys-shadow-filled-danger',
  /** The shadow under the white handle of a raised slider or switch. */
  '--kawai-sys-shadow-handle',
  /**
   * How opaque the glass tint is. Set by the contrast (`kawai-contrast`): 60% at normal, 90% at
   * strong, where text on glass keeps 4.5:1 over any backdrop.
   */
  '--kawai-sys-glass-opacity',
  /** How opaque the glass hover tint is: 70% at normal contrast, 95% at strong. */
  '--kawai-sys-glass-hover-opacity',
  /**
   * How opaque the glass hover layer is. Hover paints it over the glass tint, so the two stack:
   * 25% at normal contrast (over 60%, it shows 70%), 50% at strong (over 90%, it shows 95%).
   */
  '--kawai-sys-glass-hover-layer-opacity',
  /**
   * How much `text-muted` the border of glass controls takes, the rest being the faint edge: 0%
   * at normal contrast, 100% at strong (3:1).
   */
  '--kawai-sys-glass-border-mix',
  /** The surface at the glass opacity: the background of the `glass` look. */
  '--kawai-sys-color-glass',
  /**
   * The surface hover color at the glass hover opacity: a resting glass that stands out a little
   * (a read-only text field, a switch's filled track).
   */
  '--kawai-sys-color-glass-hover',
  /**
   * The surface hover color at the glass hover layer opacity: the hover background of the
   * `glass` look. Hover paints it over the glass tint, so what shows is about as opaque as
   * `glass-hover`.
   */
  '--kawai-sys-color-glass-hover-layer',
  /** How opaque a filled button is in `glass`: 82% at normal contrast, 100% at strong. */
  '--kawai-sys-glass-filled-opacity',
  /** The colors of filled glass buttons, at that opacity. */
  '--kawai-sys-color-glass-primary',
  '--kawai-sys-color-glass-primary-hover',
  '--kawai-sys-color-glass-secondary',
  '--kawai-sys-color-glass-secondary-hover',
  '--kawai-sys-color-glass-success',
  '--kawai-sys-color-glass-danger',
  '--kawai-sys-color-glass-danger-hover',
  /** The blur behind glass. `none` under reduced transparency and forced colors. */
  '--kawai-sys-glass-backdrop-filter',
  /** The decorative highlight along glass's top edge. Needs no contrast. */
  '--kawai-sys-color-glass-edge',
  /** The border of glass controls it identifies (a text field's frame): 3:1 at strong contrast. */
  '--kawai-sys-color-glass-border',
  /** Glass's edge highlight plus a soft drop shadow. */
  '--kawai-sys-shadow-glass',
  /**
   * The parts of `glass` that aren't the tint: see-through at normal contrast, and at strong what
   * `plain` has there. The tray of a segmented control is the tint itself then.
   */
  '--kawai-sys-color-glass-fill',
  '--kawai-sys-color-glass-fill-normal',
  '--kawai-sys-color-glass-fill-strong',
  '--kawai-sys-color-glass-fill-strong-normal',
  '--kawai-sys-color-glass-fill-value',
  '--kawai-sys-color-glass-fill-value-normal',
  '--kawai-sys-color-glass-tray',
  '--kawai-sys-color-glass-tray-normal',
  '--kawai-sys-color-glass-thumb',
  '--kawai-sys-color-glass-thumb-normal',
  '--kawai-sys-color-glass-track',
  '--kawai-sys-color-glass-track-normal',
  '--kawai-sys-color-glass-switch-off',
  '--kawai-sys-color-glass-switch-off-normal',
  /** The pill of a glass segmented control: a highlight along its top and a small shadow. */
  '--kawai-sys-shadow-glass-thumb',
  /** Not declared by default, so components inherit the app's font. */
  '--kawai-sys-font-family',
  '--kawai-sys-font-size-sm',
  '--kawai-sys-font-size-md',
  '--kawai-sys-font-size-lg',
  '--kawai-sys-line-height-tight',
  '--kawai-sys-line-height-normal',
  '--kawai-sys-font-weight-regular',
  '--kawai-sys-font-weight-bold',
  '--kawai-sys-space-2xs',
  '--kawai-sys-space-xs',
  '--kawai-sys-space-sm',
  '--kawai-sys-space-md',
  '--kawai-sys-space-lg',
  '--kawai-sys-space-xl',
  '--kawai-sys-radius-sm',
  '--kawai-sys-radius-md',
  '--kawai-sys-border-width',
  '--kawai-sys-focus-ring-width',
  /** Gap between a control and its focus ring, for controls with close neighbours. */
  '--kawai-sys-focus-ring-offset',
  '--kawai-sys-size-target-min',
  '--kawai-sys-size-control-sm',
  '--kawai-sys-size-control-md',
  '--kawai-sys-size-control-lg',
  /** How much of something that can't be used now still shows: a disabled control's contents. */
  '--kawai-sys-opacity-disabled',
  '--kawai-sys-motion-duration-sm',
  '--kawai-sys-motion-duration-md',
  '--kawai-sys-motion-duration-lg',
  '--kawai-sys-motion-easing-standard',
] as const;

export const KAWAI_COMP_TOKENS = [
  '--kawai-comp-accordion-radius',
  '--kawai-comp-accordion-border-width',
  '--kawai-comp-accordion-body-gap',
  '--kawai-comp-accordion-font-size',
  '--kawai-comp-accordion-header-gap',
  '--kawai-comp-accordion-header-padding',
  '--kawai-comp-accordion-header-padding-y',
  '--kawai-comp-accordion-header-padding-x',
  '--kawai-comp-accordion-header-font-weight',
  '--kawai-comp-accordion-body-padding',
  '--kawai-comp-accordion-body-padding-y',
  '--kawai-comp-accordion-body-padding-x',
  '--kawai-comp-accordion-indicator-size',
  '--kawai-comp-accordion-motion-duration',
  '--kawai-comp-accordion-motion-easing',

  '--kawai-comp-breadcrumbs-gap',
  '--kawai-comp-breadcrumbs-font-size',
  '--kawai-comp-breadcrumbs-min-size',
  '--kawai-comp-breadcrumbs-fade-size',
  '--kawai-comp-breadcrumbs-motion-duration',
  '--kawai-comp-breadcrumbs-motion-easing',

  '--kawai-comp-button-gap',
  '--kawai-comp-button-label-width',
  '--kawai-comp-button-padding',
  '--kawai-comp-button-padding-y',
  '--kawai-comp-button-padding-x',
  '--kawai-comp-button-radius',
  '--kawai-comp-button-min-size',
  '--kawai-comp-button-font-size',
  '--kawai-comp-button-font-weight',
  '--kawai-comp-button-border-width',
  '--kawai-comp-button-motion-duration',
  '--kawai-comp-button-motion-easing',
  /** The status marks' own motion (`expressive`): the check drawing itself, the shake on error. */
  '--kawai-comp-button-mark-motion-duration',

  '--kawai-comp-checkbox-gap',
  '--kawai-comp-checkbox-label-width',
  '--kawai-comp-checkbox-min-size',
  '--kawai-comp-checkbox-box-size',
  '--kawai-comp-checkbox-box-radius',
  '--kawai-comp-checkbox-box-border-width',
  '--kawai-comp-checkbox-label-font-size',
  '--kawai-comp-checkbox-hint-font-size',
  '--kawai-comp-checkbox-error-font-size',
  '--kawai-comp-checkbox-motion-duration',
  '--kawai-comp-checkbox-motion-easing',

  '--kawai-comp-dropdown-width',
  '--kawai-comp-dropdown-gap',
  '--kawai-comp-dropdown-padding',
  '--kawai-comp-dropdown-padding-y',
  '--kawai-comp-dropdown-padding-x',
  '--kawai-comp-dropdown-radius',
  '--kawai-comp-dropdown-border-width',
  /** With `render` `inline` and `contained` only: the top layer is above every `z-index`. */
  '--kawai-comp-dropdown-z-index',
  '--kawai-comp-dropdown-motion-duration',
  '--kawai-comp-dropdown-motion-easing',

  '--kawai-comp-info-panel-field-gap',
  '--kawai-comp-info-panel-cell-padding-x',
  '--kawai-comp-info-panel-font-size',

  '--kawai-comp-menu-width',
  '--kawai-comp-menu-max-width',
  '--kawai-comp-menu-gap',
  '--kawai-comp-menu-padding',
  '--kawai-comp-menu-padding-y',
  '--kawai-comp-menu-padding-x',
  '--kawai-comp-menu-radius',
  '--kawai-comp-menu-border-width',
  /** With `render` `inline` and `contained` only: the top layer is above every `z-index`. */
  '--kawai-comp-menu-z-index',
  '--kawai-comp-menu-font-size',
  '--kawai-comp-menu-motion-duration',
  '--kawai-comp-menu-motion-easing',
  '--kawai-comp-menu-item-min-size',
  '--kawai-comp-menu-item-padding',
  '--kawai-comp-menu-item-padding-y',
  '--kawai-comp-menu-item-padding-x',
  '--kawai-comp-menu-item-radius',
  '--kawai-comp-menu-item-gap',

  '--kawai-comp-multi-select-gap',
  '--kawai-comp-multi-select-label-width',
  '--kawai-comp-multi-select-label-font-size',
  '--kawai-comp-multi-select-min-size',
  '--kawai-comp-multi-select-padding',
  '--kawai-comp-multi-select-padding-y',
  '--kawai-comp-multi-select-padding-x',
  '--kawai-comp-multi-select-radius',
  '--kawai-comp-multi-select-font-size',
  '--kawai-comp-multi-select-hint-font-size',
  '--kawai-comp-multi-select-error-font-size',
  '--kawai-comp-multi-select-counter-font-size',
  '--kawai-comp-multi-select-motion-duration',
  '--kawai-comp-multi-select-motion-easing',
  /** The list is never narrower than the field: `0px` makes it exactly as wide. */
  '--kawai-comp-multi-select-list-width',
  '--kawai-comp-multi-select-list-max-width',
  '--kawai-comp-multi-select-list-max-size',
  '--kawai-comp-multi-select-list-gap',
  '--kawai-comp-multi-select-list-padding',
  '--kawai-comp-multi-select-list-radius',
  '--kawai-comp-multi-select-list-border-width',
  /** With `render` `inline` and `contained` only: the top layer is above every `z-index`. */
  '--kawai-comp-multi-select-list-z-index',
  '--kawai-comp-multi-select-option-min-size',
  '--kawai-comp-multi-select-option-padding',
  '--kawai-comp-multi-select-option-padding-y',
  '--kawai-comp-multi-select-option-padding-x',
  '--kawai-comp-multi-select-option-radius',
  '--kawai-comp-multi-select-option-gap',
  '--kawai-comp-multi-select-box-size',
  '--kawai-comp-multi-select-box-radius',
  '--kawai-comp-multi-select-box-border-width',

  '--kawai-comp-number-stepper-gap',
  '--kawai-comp-number-stepper-label-width',
  '--kawai-comp-number-stepper-radius',
  '--kawai-comp-number-stepper-input-padding',
  '--kawai-comp-number-stepper-input-padding-y',
  '--kawai-comp-number-stepper-input-padding-x',
  '--kawai-comp-number-stepper-button-padding',
  '--kawai-comp-number-stepper-button-padding-y',
  '--kawai-comp-number-stepper-button-padding-x',
  '--kawai-comp-number-stepper-min-size',
  '--kawai-comp-number-stepper-font-size',
  '--kawai-comp-number-stepper-motion-duration',
  '--kawai-comp-number-stepper-motion-easing',

  '--kawai-comp-progress-bar-gap',
  '--kawai-comp-progress-bar-label-width',
  /** Between the bar and its value text. */
  '--kawai-comp-progress-bar-display-gap',
  /** The track's thickness. */
  '--kawai-comp-progress-bar-track-size',
  '--kawai-comp-progress-bar-track-radius',
  '--kawai-comp-progress-bar-track-border-width',
  /** The fill, and the moving stripe while `indeterminate`. */
  '--kawai-comp-progress-bar-fill-motion-duration',
  '--kawai-comp-progress-bar-fill-motion-easing',
  /** One pass of the stripe (one pulse under reduced motion). */
  '--kawai-comp-progress-bar-stripe-motion-duration',
  '--kawai-comp-progress-bar-stripe-motion-easing',
  '--kawai-comp-progress-bar-segment-gap',
  /** The fill of a full segment. */
  /** The dot, or the app's template; its pointer target is at least 24px. */
  '--kawai-comp-progress-bar-checkpoint-size',
  /** On each side of a checkpoint where segments meet (`onSegments: 'gap'`). */
  '--kawai-comp-progress-bar-checkpoint-gap',
  /** The number or check mark inside. */
  '--kawai-comp-progress-bar-checkpoint-border-width',
  '--kawai-comp-progress-bar-end-mark-size',
  /** The value text's width; default the widest of the formatted `min`, `max` and status labels. */
  '--kawai-comp-progress-bar-value-width',
  '--kawai-comp-progress-bar-font-size',

  '--kawai-comp-range-slider-gap',
  '--kawai-comp-range-slider-label-width',
  '--kawai-comp-range-slider-display-gap',
  /** A vertical range slider's track length (its height, less half a handle of room at each end). */
  '--kawai-comp-range-slider-track-length',
  /** The track's thickness. */
  '--kawai-comp-range-slider-track-size',
  '--kawai-comp-range-slider-track-radius',
  '--kawai-comp-range-slider-handle-size',
  '--kawai-comp-range-slider-handle-radius',
  '--kawai-comp-range-slider-handle-border-width',
  '--kawai-comp-range-slider-tick-size',
  /** Tick marks over the fill. */
  /** Tick labels and end labels. */
  '--kawai-comp-range-slider-scale-label-font-size',
  '--kawai-comp-range-slider-tooltip-padding',
  '--kawai-comp-range-slider-tooltip-padding-y',
  '--kawai-comp-range-slider-tooltip-padding-x',
  '--kawai-comp-range-slider-tooltip-radius',
  '--kawai-comp-range-slider-tooltip-font-size',
  /** The text display's width; default the widest range text. */
  '--kawai-comp-range-slider-value-width',
  /** Each typed field's width; default the longest value on the scale. */
  '--kawai-comp-range-slider-field-width',
  '--kawai-comp-range-slider-field-padding',
  '--kawai-comp-range-slider-field-padding-y',
  '--kawai-comp-range-slider-field-padding-x',
  '--kawai-comp-range-slider-field-radius',
  '--kawai-comp-range-slider-motion-duration',
  '--kawai-comp-range-slider-motion-easing',

  '--kawai-comp-segmented-control-gap',
  '--kawai-comp-segmented-control-label-width',
  '--kawai-comp-segmented-control-radius',
  /** The room between the tray's edge and its options. */
  '--kawai-comp-segmented-control-padding',
  '--kawai-comp-segmented-control-option-radius',
  '--kawai-comp-segmented-control-option-padding',
  '--kawai-comp-segmented-control-option-padding-y',
  '--kawai-comp-segmented-control-option-padding-x',
  '--kawai-comp-segmented-control-option-min-size',
  '--kawai-comp-segmented-control-font-size',
  '--kawai-comp-segmented-control-motion-duration',
  '--kawai-comp-segmented-control-motion-easing',

  '--kawai-comp-select-gap',
  '--kawai-comp-select-label-width',
  '--kawai-comp-select-label-font-size',
  '--kawai-comp-select-min-size',
  '--kawai-comp-select-padding',
  '--kawai-comp-select-padding-y',
  '--kawai-comp-select-padding-x',
  '--kawai-comp-select-radius',
  '--kawai-comp-select-font-size',
  '--kawai-comp-select-hint-font-size',
  '--kawai-comp-select-error-font-size',
  '--kawai-comp-select-motion-duration',
  '--kawai-comp-select-motion-easing',
  /** The list is never narrower than the field: `0px` makes it exactly as wide. */
  '--kawai-comp-select-list-width',
  '--kawai-comp-select-list-max-width',
  '--kawai-comp-select-list-max-size',
  '--kawai-comp-select-list-gap',
  '--kawai-comp-select-list-padding',
  '--kawai-comp-select-list-radius',
  '--kawai-comp-select-list-border-width',
  /** With `render` `inline` and `contained` only: the top layer is above every `z-index`. */
  '--kawai-comp-select-list-z-index',
  '--kawai-comp-select-option-min-size',
  '--kawai-comp-select-option-padding',
  '--kawai-comp-select-option-padding-y',
  '--kawai-comp-select-option-padding-x',
  '--kawai-comp-select-option-radius',
  '--kawai-comp-select-option-gap',
  '--kawai-comp-select-box-size',
  '--kawai-comp-select-box-radius',
  '--kawai-comp-select-box-border-width',

  '--kawai-comp-slider-gap',
  '--kawai-comp-slider-label-width',
  '--kawai-comp-slider-display-gap',
  /** A vertical slider's track length (its height, less half a handle of room at each end). */
  '--kawai-comp-slider-track-length',
  /** The track's thickness. */
  '--kawai-comp-slider-track-size',
  '--kawai-comp-slider-track-radius',
  '--kawai-comp-slider-handle-size',
  '--kawai-comp-slider-handle-radius',
  '--kawai-comp-slider-handle-border-width',
  '--kawai-comp-slider-tick-size',
  /** Tick marks over the fill. */
  /** Tick labels and end labels. */
  '--kawai-comp-slider-scale-label-font-size',
  '--kawai-comp-slider-tooltip-padding',
  '--kawai-comp-slider-tooltip-padding-y',
  '--kawai-comp-slider-tooltip-padding-x',
  '--kawai-comp-slider-tooltip-radius',
  '--kawai-comp-slider-tooltip-font-size',
  /** The text display's width; default the wider of the formatted `min` and `max`. */
  '--kawai-comp-slider-value-width',
  /** The typed field's width; default the longest value on the scale. */
  '--kawai-comp-slider-field-width',
  '--kawai-comp-slider-field-padding',
  '--kawai-comp-slider-field-padding-y',
  '--kawai-comp-slider-field-padding-x',
  '--kawai-comp-slider-field-radius',
  '--kawai-comp-slider-motion-duration',
  '--kawai-comp-slider-motion-easing',

  '--kawai-comp-spinner-size',
  '--kawai-comp-spinner-motion-duration',
  '--kawai-comp-spinner-motion-easing',

  '--kawai-comp-switch-gap',
  '--kawai-comp-switch-label-width',
  '--kawai-comp-switch-track-width',
  '--kawai-comp-switch-track-size',
  '--kawai-comp-switch-track-radius',
  '--kawai-comp-switch-track-border-width',
  '--kawai-comp-switch-thumb-size',
  '--kawai-comp-switch-thumb-radius',
  '--kawai-comp-switch-state-gap',
  '--kawai-comp-switch-state-font-size',
  '--kawai-comp-switch-motion-duration',
  '--kawai-comp-switch-motion-easing',
  '--kawai-comp-text-field-gap',
  '--kawai-comp-text-field-label-width',
  '--kawai-comp-text-field-label-font-size',
  '--kawai-comp-text-field-min-size',
  '--kawai-comp-text-field-padding',
  '--kawai-comp-text-field-padding-y',
  '--kawai-comp-text-field-padding-x',
  '--kawai-comp-text-field-radius',
  '--kawai-comp-text-field-fade-size',
  '--kawai-comp-text-field-hint-font-size',
  '--kawai-comp-text-field-error-font-size',
  '--kawai-comp-text-field-counter-font-size',
  '--kawai-comp-text-field-font-size',
  '--kawai-comp-text-field-motion-duration',
  '--kawai-comp-text-field-motion-easing',

  '--kawai-comp-tooltip-radius',
  '--kawai-comp-tooltip-padding',
  '--kawai-comp-tooltip-padding-y',
  '--kawai-comp-tooltip-padding-x',
  '--kawai-comp-tooltip-font-size',
  '--kawai-comp-tooltip-motion-duration',
  '--kawai-comp-tooltip-motion-easing',
] as const;

export type KawaiRefToken = (typeof KAWAI_REF_TOKENS)[number];
export type KawaiSysToken = (typeof KAWAI_SYS_TOKENS)[number];
export type KawaiCompToken = (typeof KAWAI_COMP_TOKENS)[number];
export type KawaiToken = KawaiRefToken | KawaiSysToken | KawaiCompToken;

/**
 * Every token, ref, sys and comp. Built in a function marked pure, so bundlers drop the whole
 * list from apps that never read it (a spread array alone would always be kept).
 */
export const KAWAI_TOKENS: readonly KawaiToken[] = /* @__PURE__ */ ((): readonly KawaiToken[] => [
  ...KAWAI_REF_TOKENS,
  ...KAWAI_SYS_TOKENS,
  ...KAWAI_COMP_TOKENS,
])();
