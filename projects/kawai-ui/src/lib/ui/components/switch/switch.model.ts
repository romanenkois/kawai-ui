import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';

/**
 * What shows the switch's state besides colour and the thumb's position: `icons` (a check when
 * on, a dash when off, on the thumb), `text` (`stateLabels` after the track) or `both`. `null`
 * in the input and the defaults shows nothing.
 */
export type SwitchIndicator = 'icons' | 'text' | 'both';

/** The indicator text for each state, for translation. */
export interface SwitchStateLabels {
  /** Shown while the switch is on. */
  on: string;
  /** Shown while the switch is off. */
  off: string;
}

/** The switch's configuration with every value filled in: the shape of its library defaults. */
export interface SwitchDefaults {
  label: KawaiLabelOptions;
  /**
   * What shows the state besides colour and the thumb's position, or `null` for nothing. Hidden
   * from screen readers, which hear the state from the switch itself.
   */
  indicator: SwitchIndicator | null;
  /**
   * The indicator text; shown only with `indicator` `text` or `both`. The space of the longer
   * one is kept, so nothing moves on a toggle.
   */
  stateLabels: SwitchStateLabels;
  /**
   * What screen readers hear once while `loading`. `{label}` is replaced with the label text, so
   * a translation can put it anywhere: `'{label} wird angewendet'`.
   */
  loadingLabel: string;
  /**
   * How long `loading` must last, in milliseconds, before `loadingLabel` is announced, so a
   * quick change says nothing. `0` announces it at once.
   */
  loadingAnnounceDelay: number;
}

/**
 * The `switch` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface SwitchDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  indicator?: SwitchIndicator | null;
  stateLabels?: Partial<SwitchStateLabels>;
  loadingLabel?: string;
  loadingAnnounceDelay?: number;
}
