import type { KawaiDefaultsConfig } from '../../../defaults/kawai-defaults';
import { KawaiDeepPartial, resolveOptionsChain } from '../../../utils/options/options';
import type { KawaiTooltipOptions } from '../tooltip/tooltip.model';
import type { KawaiLabelDefaultsConfig, KawaiLabelOptions } from './label.model';

/**
 * Resolves the label of a control, like {@link resolveHeadingChain}. A label with
 * `position: 'hidden'` has no tooltip: clipped to nothing, it would always count as truncated. Nor
 * has it a required mark, which is only for the eyes.
 * The component puts the `kawai-label-hidden` class on that label's element.
 */
export function resolveLabelChain(params: {
  levels: readonly KawaiDefaultsConfig[];
  own: (level: KawaiDefaultsConfig) => KawaiLabelDefaultsConfig | undefined;
  input: string | KawaiDeepPartial<KawaiLabelOptions> | undefined;
  defaults: KawaiLabelOptions;
}): KawaiLabelOptions {
  const { levels, own, input, defaults } = params;

  const label = resolveHeadingChain({ levels: levels, own: own, input: input, defaults: defaults });
  return label.position === 'hidden' ? { ...label, tooltip: null, requiredMark: null } : label;
}

/**
 * Resolves a heading, for which `position` means nothing. Nearest first: the instance `input`, the
 * component's own key at every `provideKawaiDefaults()` level, the shared `label` key at every
 * level, then `defaults`. So a component key always beats the shared key, whichever level
 * either is set at.
 *
 * `own` picks the component's key from a level: `(level) => level.numberStepper?.label`.
 */
export function resolveHeadingChain(params: {
  levels: readonly KawaiDefaultsConfig[];
  own: (level: KawaiDefaultsConfig) => KawaiLabelDefaultsConfig | undefined;
  input: string | KawaiDeepPartial<KawaiLabelOptions> | undefined;
  defaults: KawaiLabelOptions;
}): KawaiLabelOptions {
  const { levels, own, input, defaults } = params;

  return resolveOptionsChain({
    levels: [...levels.map((level) => level.label), ...levels.map(own), input],
    defaults: defaults,
    shorthandKey: 'text',
  });
}

/**
 * Whether the label of a control says that it is required: what the control binds to the
 * `required` input of its `kawaiLabel`. `locked` is disabled or read-only.
 */
export function marksRequired(params: {
  label: KawaiLabelOptions;
  required: boolean;
  locked: boolean;
}): boolean {
  const { label, required, locked } = params;
  return required && (label.requiredMarkWhen === 'always' || !locked);
}

/**
 * The tooltip of a resolved label, as a `kawaiTooltip` value: its full text, only while
 * truncated. `null` when the label doesn't truncate or its tooltip is off. Fields the label
 * leaves out (e.g. position) fall through to the tooltip defaults.
 */
export function labelTooltip(
  label: KawaiLabelOptions,
): KawaiDeepPartial<KawaiTooltipOptions> | null {
  const { text, truncate, tooltip } = label;
  return truncate && tooltip ? { ...tooltip, text: text, onlyWhenTruncated: true } : null;
}
