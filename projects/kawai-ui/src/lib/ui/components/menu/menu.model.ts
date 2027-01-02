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
  KawaiPopupPoint,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * One action of a menu. An app's own fields beside these (an icon's name) reach the template and
 * `itemClicked`. Objects that keep these elsewhere need no mapping: see {@link KawaiMenuItemKeys}.
 */
export interface KawaiMenuItem<Id extends string = string> {
  /** What `action` emits. */
  actionId: Id;
  /** Shown text, the accessible name, and what typing finds, also with a template. */
  label: string;
  /** Greyed out: it can be reached, so screen readers hear of it, but not pressed. */
  disabled?: boolean;
  /**
   * Deletes something or can't be undone: in the danger color. Screen readers don't hear a color, so
   * the label has to say it (`Delete`).
   */
  danger?: boolean;
}

/**
 * For `itemKeys`: where the app's own objects keep what a {@link KawaiMenuItem} has. The name of one
 * of their keys (`{ label: 'title' }`), or a function (`{ danger: (tile) => tile.kind === 'bomb' }`),
 * which also works for strings. Each field left out is read under its own name.
 */
export interface KawaiMenuItemKeys<I> {
  actionId?: keyof I | ((item: I) => unknown);
  label?: keyof I | ((item: I) => string);
  disabled?: keyof I | ((item: I) => boolean);
  danger?: keyof I | ((item: I) => boolean);
}

/** The id an item has by itself: a string is its own, an object's is its `actionId`. */
type OwnActionId<I> = I extends string
  ? I
  : 'actionId' extends keyof I
    ? NonNullable<I['actionId']>
    : never;

/** The id an item has by `itemKeys.actionId`. */
type ActionIdByKey<I, Key> = Key extends (item: never) => infer Id
  ? NonNullable<Id>
  : I extends string
    ? I
    : Key extends keyof I
      ? NonNullable<I[Key]>
      : OwnActionId<I>;

/**
 * What a menu's `action` emits for items of type `I`: a string item itself, an object's `actionId`,
 * or what `itemKeys.actionId` reads. `never` for objects with no id: `action` doesn't emit for them.
 */
export type KawaiMenuActionId<I, Keys = unknown> = I extends unknown
  ? unknown extends Keys
    ? OwnActionId<I>
    : Keys extends { actionId: infer Key }
      ? ActionIdByKey<I, Key>
      : OwnActionId<I>
  : never;

/** What `kawaiMenuItem` gets for each item. */
export interface KawaiMenuItemContext<I> {
  $implicit: I;
  item: I;
  /** Whether the keyboard or the mouse is on it. */
  active: boolean;
  disabled: boolean;
  danger: boolean;
}

/** What `menuRequested` of `kawaiMenuContextTrigger` tells: where the user asked for the menu. */
export interface KawaiMenuRequest {
  /**
   * Where the mouse was, or the finger of a long press, in the viewport. `null` for the keyboard,
   * which has no place: go by `element`, or by what is selected in your app.
   */
  point: Pick<KawaiPopupPoint, 'x' | 'y'> | null;
  /**
   * What is there: the innermost element under the pointer, or the one that has the focus for the
   * keyboard. The area itself when nothing in it has. `element.closest('.tile')` finds the tile.
   */
  element: Element;
}

/** For the menu's `show()` and `toggle()`. */
export interface KawaiMenuShowOptions {
  /** Opens next to this; beats the `anchor` input and the trigger's element. */
  anchor?: KawaiPopupAnchor;
}

/**
 * The menu variants every built-in look has, for declaration merging. An app that adds one to those
 * looks registers its name here, so templates and `looks` in `provideKawaiDefaults()` type-check it;
 * a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}). Built in:
 * `primary`, a surface above the page.
 */
export interface KawaiMenuVariantRegistry {
  primary: true;
}

/** A menu variant's name: one the look has, the app's own look unless given. */
export type KawaiMenuVariant<Look = KawaiAppLookName> = KawaiLookVariant<'menu', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiMenuBuiltInVariant = 'primary';

/**
 * Every color of a menu variant and its box's optional looks (blur, shadow, gradient border). Values
 * are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiMenuVariantValues extends KawaiVariantLooks {
  background: string;
  borderColor: string;
  /** The ring of the item the keyboard is on. */
  focusRingColor: string;
  /** An item; `hover` is the one the mouse or the keyboard is on. */
  item: {
    color: string;
    background: string;
    hover: {
      color: string;
      background: string;
    };
    /** Its color fades, by `--kawai-sys-opacity-disabled`. A disabled `danger` item has this too. */
    disabled: {
      color: string;
      background: string;
    };
  };
  /** An item with `danger`. */
  danger: {
    color: string;
    background: string;
    hover: {
      color: string;
      background: string;
    };
  };
}

/**
 * A menu variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values, `extends` to
 * start from another variant, `class` for a host class. See {@link KawaiVariantConfig}.
 */
export type KawaiMenuVariantConfig = KawaiVariantConfig<KawaiMenuVariantValues>;

/**
 * The menu sizes, for declaration merging (see {@link KawaiMenuVariantRegistry}). Built in: `sm`,
 * `md` (the default) and `lg`.
 */
export interface KawaiMenuSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A menu size name: a built-in one or one an app registered in {@link KawaiMenuSizeRegistry}. */
export type KawaiMenuSize = Extract<keyof KawaiMenuSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiMenuBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a menu size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-menu-*` still wins.
 */
export interface KawaiMenuSizeOptions {
  /** The items' font size. */
  fontSize: string;
  /** An item's smallest height: that of a button of the same size. */
  itemMinSize: string;
  /** The padding at an item's start and end. */
  itemPaddingX: string;
  /** The padding above and below an item's text. */
  itemPaddingY: string;
}

/** The menu's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiMenuDefaults {
  look: KawaiLook;
  variant: KawaiMenuBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiMenuBuiltInVariant, KawaiMenuVariantValues>>;
  size: KawaiMenuSize;
  sizes: Record<KawaiMenuBuiltInSize, KawaiMenuSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  position: KawaiPopupPositionOptions;
  dismiss: KawaiPopupDismissOptions;
  render: KawaiPopupRender;
  stopClicks: boolean;
}

/**
 * The `menu` part of `provideKawaiDefaults()`. Same values as the inputs, minus state and content
 * (`open`, `anchor`, `items`) and `itemKeys`, which belongs to one menu's items. Anything left out
 * comes from the level above. Menus don't follow the `dropdown` key: an app that sets
 * `dropdown.render` sets `menu.render` too.
 */
export interface KawaiMenuDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'menu'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiMenuSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiMenuSize, Partial<KawaiMenuSizeOptions>>>;
  /**
   * How the menu appears and disappears: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  dismiss?: boolean | KawaiDeepPartial<KawaiPopupDismissOptions>;
  /** Where menus are drawn: an app with its own `z-index` drawers sets `'inline'` once. */
  render?: KawaiPopupRender;
  /** Whether clicks in menus and on their triggers stay there: an app full of clickable rows sets `true` once. */
  stopClicks?: boolean;
}
