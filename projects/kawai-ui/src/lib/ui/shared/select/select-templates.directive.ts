import { Directive, TemplateRef, inject, input } from '@angular/core';

import { IN_SELECT_POPUP } from './select-popup';
import {
  KawaiSelectAffixContext,
  KawaiSelectContentContext,
  KawaiSelectIndicatorContext,
  KawaiSelectOptionContext,
  KawaiSelectSectionContext,
  KawaiSelectValueContext,
} from './select.model';

/**
 * The option type a slot's context has: the one of the options handed to the slot, or unchecked
 * without them, since a template can't see the type of the select around it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- unchecked on purpose, see above
export type KawaiSelectSlotOption<T> = unknown extends T ? any : T;

/**
 * An option in the list, drawn by you: an icon, two lines, a color swatch. Hand it the options once
 * more, and the compiler checks the template:
 *
 * ```html
 * <ng-template [kawaiSelectOption]="tracks" let-track>{{ track.name }}, {{ track.artist }}</ng-template>
 * ```
 *
 * The bare `kawaiSelectOption` works too, unchecked. Screen readers hear the text in it, with the
 * option's `optionLabel` first if that isn't part of it (an icon, a number). Nothing in it can be
 * pressed: a button in an option is not announced, and a click chooses the option.
 */
@Directive({ selector: 'ng-template[kawaiSelectOption]' })
export class KawaiSelectOptionDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiSelectOptionContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiSelectOption' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiSelectOptionDirective<T>,
    _context: unknown,
  ): _context is KawaiSelectOptionContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}

/**
 * The chosen option in the closed field, drawn by you, typed like {@link KawaiSelectOptionDirective}
 * (`[kawaiSelectValue]="tracks"`). Screen readers hear its `optionLabel`. Shown only while something
 * is chosen; nothing in it can be pressed.
 */
@Directive({ selector: 'ng-template[kawaiSelectValue]' })
export class KawaiSelectValueDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiSelectValueContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiSelectValue' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiSelectValueDirective<T>,
    _context: unknown,
  ): _context is KawaiSelectValueContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Your own arrow: `<ng-template kawaiSelectIndicator let-open>`. It isn't turned while open, and
 * screen readers skip it.
 */
@Directive({ selector: 'ng-template[kawaiSelectIndicator]' })
export class KawaiSelectIndicatorDirective {
  readonly template = inject<TemplateRef<KawaiSelectIndicatorContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiSelectIndicatorDirective,
    _context: unknown,
  ): _context is KawaiSelectIndicatorContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * What goes inside the box before the choice: an icon, say. Screen readers read it where it
 * stands, not with the field: put `aria-hidden` on a decorative icon. A click on a part that isn't
 * interactive opens the list.
 */
@Directive({ selector: 'ng-template[kawaiSelectPrefix]' })
export class KawaiSelectPrefixDirective {
  readonly template = inject<TemplateRef<KawaiSelectAffixContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiSelectPrefixDirective,
    _context: unknown,
  ): _context is KawaiSelectAffixContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * What goes inside the box after the choice, before the clear button and the arrow. Otherwise like
 * {@link KawaiSelectPrefixDirective}.
 */
@Directive({ selector: 'ng-template[kawaiSelectSuffix]' })
export class KawaiSelectSuffixDirective {
  readonly template = inject<TemplateRef<KawaiSelectAffixContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiSelectSuffixDirective,
    _context: unknown,
  ): _context is KawaiSelectAffixContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Something above the list, which stays while the list scrolls: a note, a filter. It may hold
 * controls; Tab goes from the list to them. Screen readers then hear the popup as a dialog with the
 * list in it.
 */
@Directive({ selector: 'ng-template[kawaiSelectHeader]', providers: [IN_SELECT_POPUP] })
export class KawaiSelectHeaderDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiSelectSectionContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiSelectHeader' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiSelectHeaderDirective<T>,
    _context: unknown,
  ): _context is KawaiSelectSectionContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Something below the list, which stays while the list scrolls: "Manage presets…". A button in it
 * closes the list itself, with the select's `hide()`. Otherwise like
 * {@link KawaiSelectHeaderDirective}.
 */
@Directive({ selector: 'ng-template[kawaiSelectFooter]', providers: [IN_SELECT_POPUP] })
export class KawaiSelectFooterDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiSelectSectionContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiSelectFooter' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiSelectFooterDirective<T>,
    _context: unknown,
  ): _context is KawaiSelectSectionContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Shown in place of an empty list, instead of `strings.empty`. Screen readers still hear that
 * text.
 */
@Directive({ selector: 'ng-template[kawaiSelectEmpty]', providers: [IN_SELECT_POPUP] })
export class KawaiSelectEmptyDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Shown while `loading`, instead of the spinner and `strings.loading`: placeholder rows, say. It
 * comes after the options already there. Screen readers still hear that text.
 */
@Directive({ selector: 'ng-template[kawaiSelectLoading]', providers: [IN_SELECT_POPUP] })
export class KawaiSelectLoadingDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * The whole content of the popup, for when options in a list won't do: a grid of color tiles. A
 * last resort: its keyboard and what screen readers hear are yours to write. The library keeps the
 * popup, its focus going in and back, and `toggle`, `isSelected` and `close`.
 *
 * On opening, focus goes to what has `autofocus` in it, else to its first control.
 */
@Directive({ selector: 'ng-template[kawaiSelectContent]', providers: [IN_SELECT_POPUP] })
export class KawaiSelectContentDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiSelectContentContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiSelectContent' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiSelectContentDirective<T>,
    _context: unknown,
  ): _context is KawaiSelectContentContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}
