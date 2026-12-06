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

/**
 * How a read-only switch stands apart from one that can be used:
 * - `hollow`: its thumb is a ring with no fill (grey off, the checked color on); every other
 *   switch looks as usual.
 * - `filled`: every other switch's off track gets a faint fill, so the read-only one is the only
 *   outlined track; its thumb stays solid.
 */
export type SwitchReadonlyStyle = 'hollow' | 'filled';

/** What screen readers hear for each status, for translation. */
export interface SwitchStatusLabels {
  /**
   * Heard once while `loading`, after `statusAnnounceDelay`. `{label}` is replaced with the label
   * text, so a translation can put it anywhere: `'{label} wird angewendet'`.
   */
  loading: string;
}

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
  /** How a read-only switch stands apart from one that can be used. */
  readonlyStyle: SwitchReadonlyStyle;
  /** What screen readers hear for each status. */
  statusLabels: SwitchStatusLabels;
  /**
   * How long `loading` must last, in milliseconds, before `statusLabels.loading` is announced, so
   * a quick change says nothing. `0` announces it once the switch has rendered.
   */
  statusAnnounceDelay: number;
}

/**
 * The `switch` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface SwitchDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  indicator?: SwitchIndicator | null;
  stateLabels?: Partial<SwitchStateLabels>;
  readonlyStyle?: SwitchReadonlyStyle;
  statusLabels?: Partial<SwitchStatusLabels>;
  statusAnnounceDelay?: number;
}
