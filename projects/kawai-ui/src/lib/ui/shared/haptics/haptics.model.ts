/**
 * What the user just did to a control, for haptics. It says what happened, not how it should feel:
 *
 * - `on`, `off`: a switch or checkbox was turned on or off.
 * - `select`: an option of a segmented control, select or multi-select was chosen.
 * - `deselect`: a chosen option was taken back, or the choice cleared.
 * - `step`: the value of a number stepper, slider or range slider moved.
 * - `limit`: the move that lands on the lowest or highest value, in place of `step`.
 * - `open`, `close`: an accordion, dropdown or menu was opened or closed.
 * - `press`: a button or an item of a menu was pressed.
 *
 * Later releases may add kinds: a function that tells them apart needs a fallback.
 */
export type KawaiHapticKind =
  'on' | 'off' | 'select' | 'deselect' | 'step' | 'limit' | 'open' | 'close' | 'press';

/**
 * Plays a haptic itself, for example an installed app's native one:
 * `() => void Haptics.impact({ style: ImpactStyle.Light })`. Called on the user's action, after the
 * value is set and the outputs have fired. What it throws goes to Angular's `ErrorHandler`.
 */
export type KawaiHapticFunction = (kind: KawaiHapticKind) => void;

/**
 * What plays per kind: how long the browser vibrates, in milliseconds (`0`: silent), or a function.
 * The kinds left out keep what a farther level says, else 24 ms.
 */
export type KawaiHapticMap = Partial<Record<KawaiHapticKind, number | KawaiHapticFunction>>;

/**
 * What the user feels when they press or change a control on a phone (`haptics` input,
 * `<component>.haptics` and the shared `haptics` key in `provideKawaiDefaults()`):
 *
 * - `false` (the default): nothing.
 * - `true`: switched on. What plays is the nearest number or function a farther level gives, else
 *   the browser's vibration, 24 ms for every kind. Browsers only vibrate in Chrome on Android;
 *   anywhere else this does nothing.
 * - a function: called for every kind.
 * - an object: a number or a function per kind (see {@link KawaiHapticMap}).
 *
 * `true` and `false` only switch it on and off; a number or a function also switches it on.
 *
 * Only the user's own action plays, never a change from code or a form, and nothing while the
 * control is blocked. At most one plays every 30 ms on the whole page, so a fast drag doesn't
 * stutter; `limit` always does. It doesn't follow `motion` or reduced motion, which are about what
 * is seen: give your users a setting of their own. Let it decide every `haptics` you set, inputs
 * too, since an object or a function switches it on whatever a farther level says.
 */
export type KawaiHaptics = boolean | KawaiHapticFunction | KawaiHapticMap;
