import type { KawaiDeepPartial } from '../../../utils/options/options';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/** For the dropdown's `show()` and `toggle()`. */
export interface KawaiDropdownShowOptions {
  /** Opens next to this; beats the `anchor` input and the trigger's element. */
  anchor?: KawaiPopupAnchor;
}

/**
 * The dropdown variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a surface above the page.
 */
export interface KawaiDropdownVariantRegistry {
  primary: true;
}

/** A dropdown variant's name: one the look has, the app's own look unless given. */
export type KawaiDropdownVariant<Look = KawaiAppLookName> = KawaiLookVariant<'dropdown', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiDropdownBuiltInVariant = 'primary';

/**
 * Every color of a dropdown variant and its box's optional looks (blur, shadow, gradient border).
 * Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiDropdownVariantValues extends KawaiVariantLooks {
  /** The text color your content inherits. */
  color: string;
  background: string;
  borderColor: string;
  /** The ring of the box itself, a tab stop only while it scrolls with nothing focusable inside. */
  focusRingColor: string;
}

/**
 * A dropdown variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiDropdownVariantConfig = KawaiVariantConfig<KawaiDropdownVariantValues>;

/**
 * The dropdown sizes, for declaration merging (see {@link KawaiDropdownVariantRegistry}). Built in:
 * `sm`, `md` (the default) and `lg`.
 */
export interface KawaiDropdownSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A dropdown size name: a built-in one or one an app registered in {@link KawaiDropdownSizeRegistry}. */
export type KawaiDropdownSize = Extract<keyof KawaiDropdownSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiDropdownBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a dropdown size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-dropdown-*` still wins.
 */
export interface KawaiDropdownSizeOptions {
  /** Padding above and below the content. */
  paddingY: string;
  /** Padding at the content's start and end. */
  paddingX: string;
  /** The box's corner radius. */
  radius: string;
}

/** The dropdown's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiDropdownDefaults {
  look: KawaiLook;
  variant: KawaiDropdownBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiDropdownBuiltInVariant, KawaiDropdownVariantValues>>;
  size: KawaiDropdownSize;
  sizes: Record<KawaiDropdownBuiltInSize, KawaiDropdownSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  position: KawaiPopupPositionOptions;
  dismiss: KawaiPopupDismissOptions;
  render: KawaiPopupRender;
  stopClicks: boolean;
}

/**
 * The `dropdown` part of `provideKawaiDefaults()`. Same values as the inputs, minus state and
 * content (`open`, `anchor`). Anything left out comes from the level above.
 */
export interface KawaiDropdownDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'dropdown'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiDropdownSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiDropdownSize, Partial<KawaiDropdownSizeOptions>>>;
  /**
   * How the dropdown appears and disappears: `none`, `subtle` or `expressive`; beats the shared
   * `motion` key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  dismiss?: boolean | KawaiDeepPartial<KawaiPopupDismissOptions>;
  /** Where dropdowns are drawn: an app with its own `z-index` drawers sets `'inline'` once. */
  render?: KawaiPopupRender;
  /** Whether clicks in dropdowns and on their triggers stay there: an app full of clickable rows sets `true` once. */
  stopClicks?: boolean;
}
