import type { ArgTypes } from '@storybook/angular';

import type {
  KawaiDeepPartial,
  KawaiLabelAlign,
  KawaiLabelOptions,
  KawaiLabelPosition,
  KawaiLabelRequiredMarkWhen,
  KawaiTooltipPosition,
} from '../../src/public-api';

/**
 * `label` options flattened into separate Storybook controls. No arg may share a name with a
 * non-input member of the component (such as its `labelTooltip`): Storybook copies story props
 * onto the component instance and would overwrite it.
 */
export interface LabelArgs {
  labelText: string;
  labelTruncate: boolean;
  labelTooltipPosition: KawaiTooltipPosition | 'none';
  labelAlign: KawaiLabelAlign;
  labelPosition: KawaiLabelPosition;
  /** Empty for none. */
  labelRequiredMark: string;
  labelRequiredMarkWhen: KawaiLabelRequiredMarkWhen;
}

export const LABEL_ARGS: LabelArgs = {
  labelText: 'Label',
  labelTruncate: true,
  labelTooltipPosition: 'bottom',
  labelAlign: 'start',
  labelPosition: 'top',
  labelRequiredMark: '*',
  labelRequiredMarkWhen: 'always',
};

export const LABEL_ARG_TYPES: Partial<ArgTypes<LabelArgs>> = {
  labelText: { description: '`label.text`, or `label` as a shorthand.' },
  labelTruncate: { description: '`label.truncate`' },
  labelTooltipPosition: {
    description: '`label.tooltip.position`; `none` is `label.tooltip: null`.',
    control: 'inline-radio',
    options: ['top', 'bottom', 'left', 'right', 'none'],
  },
  labelAlign: {
    description:
      '`label.align` within the label area: the full width on top, the label column at the start.',
    control: 'inline-radio',
    options: ['start', 'center', 'end'],
  },
  labelPosition: {
    description:
      "`label.position`: above the control, beside it in the same line, after it (the checkbox; `top` on the others), in the text field's or select's top border (`top` on the others), or only for screen readers.",
    control: 'inline-radio',
    options: ['top', 'start', 'end', 'border', 'hidden'],
  },
  labelRequiredMark: {
    description:
      '`label.requiredMark`: shown after the text while the control is `required`; empty is `null`, none.',
  },
  labelRequiredMarkWhen: {
    description:
      '`label.requiredMarkWhen`: `editable` hides the mark while the control is disabled or read-only.',
    control: 'inline-radio',
    options: ['always', 'editable'],
  },
};

/** Rebuilds the `label` options object from the flattened controls. */
export function labelOptions(args: LabelArgs): KawaiDeepPartial<KawaiLabelOptions> {
  return {
    text: args.labelText,
    truncate: args.labelTruncate,
    tooltip: args.labelTooltipPosition === 'none' ? null : { position: args.labelTooltipPosition },
    align: args.labelAlign,
    position: args.labelPosition,
    requiredMark: args.labelRequiredMark || null,
    requiredMarkWhen: args.labelRequiredMarkWhen,
  };
}
