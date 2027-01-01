// Checks the kawai-ui theme, stylesheets and registration:
//  1. every `--kawai-*` custom property used in the library is listed in tokens.ts, and vice versa;
//  2. the built-in light and dark palettes meet WCAG AA contrast;
//  3. comp token names end in a property (and a state), as component-guide.md §7 lists them;
//  4. kawai-theme.css declares no comp tokens, and every token inside `@layer kawai`;
//  5. component stylesheets follow component-guide.md §7 and §8: comp tokens with a fallback,
//     logical properties, no literal colors or values, `:focus-visible`, reduced motion;
//  6. every component and directive folder is registered (component-guide.md §11): its barrels,
//     defaults key, axe check, story and playground page, and each component gives its `look`
//     and `motion` to the tooltips in its template (`HOST_STYLING` in its `viewProviders`); every
//     component with a surface, and the tooltip, has values for every built-in look and draws the
//     variant's looks;
//  7. every public name starts with `Kawai` and its folder's name (component-guide.md §2).
// Run with `npm run check:theme`. Exits 1 on any failure.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const LIB = join(ROOT, 'projects/kawai-ui');
const THEME_CSS = join(LIB, 'styles/kawai-theme.css');
const TOKENS_TS = join(LIB, 'src/lib/theme/tokens.ts');

const failures = [];
const tokenNames = (text) =>
  new Set(
    [...text.matchAll(/--kawai-[a-z0-9-]+/g)].map(([m]) => m).filter((m) => !m.endsWith('-')),
  );

// 1. Token list in sync with usage.
const sources = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sources(path);
    }
    return /\.(ts|html|css|scss)$/.test(entry.name) && path !== TOKENS_TS ? [path] : [];
  });
/**
 * The styles both selects share, a mixin that takes the component's name: for each stylesheet that
 * includes it, its text with that name filled in.
 */
const SELECT_FIELD_SCSS = join(LIB, 'src/lib/ui/shared/select/_select-field.scss');
const selectFieldStyles = (stylesheet) => {
  const name = stylesheet.match(/@include select-field\.control\('([a-z-]+)'\)/)?.[1];
  return name
    ? readFileSync(SELECT_FIELD_SCSS, 'utf8')
        .replaceAll('#{$component}', name)
        .replaceAll('($component', `('${name}'`)
    : '';
};
const listed = tokenNames(readFileSync(TOKENS_TS, 'utf8'));
const used = new Set();
for (const file of [THEME_CSS, ...sources(join(LIB, 'src'))]) {
  const text = readFileSync(file, 'utf8');
  for (const name of tokenNames(text + selectFieldStyles(text))) {
    used.add(name);
  }
}
for (const name of used) {
  if (!listed.has(name)) {
    failures.push(`${name} is used but missing from tokens.ts`);
  }
}
for (const name of listed) {
  if (!used.has(name)) {
    failures.push(`${name} is in tokens.ts but never used`);
  }
}

// 2. Contrast of the built-in palettes.
const css = readFileSync(THEME_CSS, 'utf8');
const ref = (mode, role) => {
  const match = css.match(new RegExp(`--kawai-ref-${mode}-${role}:\\s*(#[0-9a-f]{6})\\s*;`, 'i'));
  if (!match) {
    throw new Error(`--kawai-ref-${mode}-${role} is not a #rrggbb value`);
  }
  return match[1];
};
const luminance = (hex) => {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((h) => {
      const c = parseInt(h, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const backgrounds = [
  'surface',
  'surface-hover',
  'surface-raised',
  'fill',
  'tile',
  'tile-hover',
  'raised-tray',
];
const pairs = [
  // Text: 4.5:1 (WCAG 1.4.3).
  ...[
    'text',
    'text-muted',
    'primary-text',
    'secondary',
    'success',
    'danger',
    'danger-hover',
  ].flatMap((fg) => backgrounds.map((bg) => [fg, bg, 4.5])),
  // The chosen segment.
  ['text', 'fill-thumb', 4.5],
  // Text on filled backgrounds (a primary, success or error button): 4.5:1.
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['on-secondary', 'secondary', 4.5],
  ['on-secondary', 'secondary-hover', 4.5],
  ['on-success', 'success', 4.5],
  ['on-danger', 'danger', 4.5],
  ['on-danger', 'danger-hover', 4.5],
  // Focus rings, and control borders under strong contrast: 3:1 (WCAG 1.4.11). The default `border`
  // is fainter on purpose (project-rules.md, "Accessibility") and not checked.
  ...['border-strong', 'primary'].flatMap((fg) => backgrounds.map((bg) => [fg, bg, 3])),
  // A switch that is off, on the page and hovered, and its thumb on it.
  ['switch-off', 'surface', 3],
  ['switch-off', 'surface-hover', 3],
  ['switch-off', 'surface-raised', 3],
  ['on-primary', 'switch-off', 3],
  // The mark of a locked box, and the check on a switch's thumb.
  ['text', 'fill-strong', 3],
  // The value of a read-only slider, under strong contrast.
  ['border-strong', 'fill-strong', 3],
  ['primary', 'on-primary', 3],
  // The fill of a slider and a progress bar on its track, in each status, under strong contrast.
  // At normal contrast it may be less, as the borders are.
  ['primary', 'track-strong', 3],
  ['success', 'track-strong', 3],
  ['danger', 'track-strong', 3],
];
for (const mode of ['light', 'dark']) {
  for (const [fg, bg, min] of pairs) {
    const ratio = contrast(ref(mode, fg), ref(mode, bg));
    if (ratio < min) {
      failures.push(`${mode}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
    }
  }
}

// A filled part of `raised` darkens to the bottom (`--kawai-sys-shade-filled`, black at some alpha):
// the text on it keeps 4.5:1 where it is darkest.
const shadeAlpha = Number(
  css.match(
    /--kawai-sys-shade-filled: linear-gradient\(transparent, rgb\(0 0 0 \/ ([\d.]+)\)\)/,
  )?.[1],
);
if (!(shadeAlpha > 0)) {
  failures.push('kawai-theme.css: no black alpha in --kawai-sys-shade-filled');
}
const shaded = (hex) =>
  '#' +
  hex
    .slice(1)
    .match(/../g)
    .map((h) =>
      Math.round(parseInt(h, 16) * (1 - shadeAlpha))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
for (const mode of ['light', 'dark']) {
  for (const [fg, bg] of pairs.filter(([fg, , min]) => fg.startsWith('on-') && min === 4.5)) {
    const ratio = contrast(ref(mode, fg), shaded(ref(mode, bg)));
    if (ratio < 4.5) {
      failures.push(`${mode}: ${fg} on a shaded ${bg} is ${ratio.toFixed(2)}:1, needs 4.5:1`);
    }
  }
}

// Strong contrast is written twice: under `[kawai-contrast='strong']`, and for `auto` in the
// `prefers-contrast: more` media query.
const declarationsOf = (block) =>
  (block ?? '')
    .split(';')
    .map((declaration) => declaration.trim())
    .filter(Boolean)
    .join('; ');
const strongContrast = css.match(/\[kawai-contrast='strong'\] \{([^}]*)\}/)?.[1];
const autoStrongContrast = css.match(
  /@media \(prefers-contrast: more\) \{[^{]*\[kawai-contrast='auto'\] \{([^}]*)\}/,
)?.[1];
if (!strongContrast) {
  failures.push("kawai-theme.css: no [kawai-contrast='strong'] block");
}
if (declarationsOf(strongContrast) !== declarationsOf(autoStrongContrast)) {
  failures.push(
    "kawai-theme.css: [kawai-contrast='strong'] and its `prefers-contrast: more` copy for `auto` " +
      'differ; change both together',
  );
}

// Glass at strong contrast: its tints (`surface` at `--kawai-sys-glass-opacity`, `surface-hover` at
// `--kawai-sys-glass-hover-opacity`, and the hover layer, `surface-hover` at
// `--kawai-sys-glass-hover-layer-opacity`, over the first) over pure black and pure white: text on
// glass 4.5:1 and the border of glass controls 3:1 (all `text-muted` there, so the text check
// covers it), whatever lies behind it. Text on glass is only ever `text`, `text-muted`, or
// `danger` for error text. At normal contrast glass is see-through on purpose and not checked.
const strongPercentage = (name) => {
  const match = strongContrast?.match(
    new RegExp(`--kawai-sys-${name}:\\s*(\\d+(?:\\.\\d+)?)%\\s*;`),
  );
  if (!match) {
    failures.push(`kawai-theme.css: --kawai-sys-${name} at strong contrast is not a percentage`);
  }
  return match ? Number(match[1]) : null;
};
const glassOpacity = strongPercentage('glass-opacity');
const glassHoverOpacity = strongPercentage('glass-hover-opacity');
const glassHoverLayerOpacity = strongPercentage('glass-hover-layer-opacity');
/** Each glass as its tints, bottom first, painted over the backdrop. */
const glassStacks = [
  [['surface', glassOpacity]],
  [['surface-hover', glassHoverOpacity]],
  [
    ['surface', glassOpacity],
    ['surface-hover', glassHoverLayerOpacity],
  ],
];
for (const name of ['border-mix', 'glass-border-mix']) {
  const mix = strongPercentage(name);
  if (mix !== null && mix !== 100) {
    failures.push(`kawai-theme.css: --kawai-sys-${name} at strong contrast is ${mix}%, needs 100%`);
  }
}
/** `hex` at `alpha` over the opaque `under`, as a browser composites it. */
const composite = (hex, under, alpha) =>
  `#${[1, 3, 5]
    .map((at) => {
      const top = parseInt(hex.slice(at, at + 2), 16);
      const bottom = parseInt(under.slice(at, at + 2), 16);
      return Math.round(top * alpha + bottom * (1 - alpha))
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;
for (const mode of ['light', 'dark']) {
  const glassPairs = [
    ['text', 4.5],
    ['text-muted', 4.5],
    ['danger', 4.5],
  ];
  for (const stack of glassStacks) {
    if (stack.some(([, opacity]) => opacity === null)) {
      continue;
    }

    const stackName = stack.map(([tint, opacity]) => `${tint} at ${opacity}%`).join(', ');
    for (const [backdrop, under] of [
      ['black', '#000000'],
      ['white', '#ffffff'],
    ]) {
      const glass = stack.reduce(
        (below, [tint, opacity]) => composite(ref(mode, tint), below, opacity / 100),
        under,
      );
      for (const [fg, min] of glassPairs) {
        const ratio = contrast(ref(mode, fg), glass);
        if (ratio < min) {
          failures.push(
            `${mode}: ${fg} on glass (${stackName} over ${backdrop}) is ` +
              `${ratio.toFixed(2)}:1, needs ${min}:1`,
          );
        }
      }
    }
  }
}

// 3. Comp token names: `--kawai-comp-<component>[-<part>]-<property>[-<state>]`. Lengths, font
// weights, motion and a popup's stacking only: colors come from a component's variant, never a comp token.
const PROPERTIES = [
  'border-width',
  'radius',
  'padding',
  'padding-x',
  'padding-y',
  'gap',
  'size',
  'min-size',
  'width',
  'length',
  'font-size',
  'font-weight',
  'motion-duration',
  'motion-easing',
  'z-index',
];
const STATES = [
  'hover',
  'checked',
  'complete',
  'reached',
  'readonly',
  'disabled',
  'loading',
  'success',
  'error',
];
const tokenName = new RegExp(
  `^--kawai-comp-[a-z0-9]+(-[a-z0-9]+)*?-(${PROPERTIES.join('|')})(-(${STATES.join('|')}))?$`,
);
for (const name of listed) {
  if (name.startsWith('--kawai-comp-') && !tokenName.test(name)) {
    failures.push(
      `${name}: a comp token ends in a property (${PROPERTIES.join(', ')}), then optionally a ` +
        `state (${STATES.join(', ')})`,
    );
  }
}

// 4. The theme file: tokens only inside `@layer kawai`, and never a comp token.
const withoutComments = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const themeText = withoutComments(css);
const layerStart = themeText.search(/@layer\s+kawai\s*\{/);
let layerEnd = -1;
if (layerStart === -1) {
  failures.push('kawai-theme.css: no `@layer kawai { … }` block');
} else {
  let depth = 0;
  for (let i = themeText.indexOf('{', layerStart); i < themeText.length; i++) {
    if (themeText[i] === '{') {
      depth++;
    } else if (themeText[i] === '}' && --depth === 0) {
      layerEnd = i;
      break;
    }
  }
}
for (const match of themeText.matchAll(/(--kawai-[a-z0-9-]+)\s*:/g)) {
  const where = `kawai-theme.css:${lineOf(themeText, match.index)}`;
  if (match[1].startsWith('--kawai-comp-')) {
    failures.push(
      `${where}: ${match[1]} is a comp token; comp tokens are never declared in the theme`,
    );
  } else if (match.index < layerStart || match.index > layerEnd) {
    failures.push(
      `${where}: ${match[1]} is declared outside \`@layer kawai\`, so it would beat app overrides`,
    );
  }
}

// 5. Stylesheet rules, for every component stylesheet and the theme's own style rules.
/** Physical properties and their logical replacements. */
const PHYSICAL = new Map([
  ...['margin', 'padding', 'border'].flatMap((box) => [
    [`${box}-left`, `${box}-inline-start`],
    [`${box}-right`, `${box}-inline-end`],
    [`${box}-top`, `${box}-block-start`],
    [`${box}-bottom`, `${box}-block-end`],
  ]),
  ['left', 'inset-inline-start'],
  ['right', 'inset-inline-end'],
  ['top', 'inset-block-start'],
  ['bottom', 'inset-block-end'],
  ['width', 'inline-size'],
  ['height', 'block-size'],
  ['min-width', 'min-inline-size'],
  ['max-width', 'max-inline-size'],
  ['min-height', 'min-block-size'],
  ['max-height', 'max-block-size'],
  ['border-top-left-radius', 'border-start-start-radius'],
  ['border-top-right-radius', 'border-start-end-radius'],
  ['border-bottom-left-radius', 'border-end-start-radius'],
  ['border-bottom-right-radius', 'border-end-end-radius'],
]);
/** Properties whose values come from tokens: spacing, radii, borders, type, depth, motion. */
const TOKEN_VALUED =
  /^(margin|padding|gap|row-gap|column-gap|inset|border-width|border-(start|end)-(start|end)-radius|border-radius|outline-width|outline-offset|font-size|font-weight|line-height|box-shadow|z-index|transition|animation)(-|$)/;
/** Of those, the ones whose literal is a bare number (`700`, `1.5`, `10`). */
const UNITLESS_VALUED = /^(font-weight|line-height|z-index)$/;
/**
 * A non-zero length or time (`1px`, `0.5rem`, `200ms`). Unitless numbers elsewhere are
 * multipliers of a token (`calc(-1 * var(--…))`), and percentages are relative, so both pass.
 */
const LITERAL_LENGTH =
  /(^|[^\w.#-])-?(\d*\.\d+|\d+)(px|r?em|ex|ch|vw|vh|vmin|vmax|ms|s|pt|cm|mm|in)\b/g;
const isLiteralValue = (property, literal) =>
  [...literal.matchAll(LITERAL_LENGTH)].some((m) => Number(m[2]) !== 0) ||
  (UNITLESS_VALUED.test(property) && /(^|[^\w.#-])(\d*\.\d+|\d+)(?![\w%])/.test(literal));
const NAMED_COLORS = /\b(white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|silver)\b/i;
/** Removes every `var(…)`, nested ones included. */
const withoutVars = (value) => {
  let out = value;
  for (let previous = ''; previous !== out;) {
    previous = out;
    out = out.replace(/var\([^()]*\)/g, '');
  }
  return out;
};
/** Byte ranges of `@media (forced-colors: active) { … }` blocks, where system colors are fine. */
const forcedColorRanges = (text) =>
  [...text.matchAll(/@media\s*\(\s*forced-colors\s*:\s*active\s*\)\s*\{/g)].map((match) => {
    let depth = 0;
    for (let i = match.index + match[0].length - 1; i < text.length; i++) {
      if (text[i] === '{') {
        depth++;
      } else if (text[i] === '}' && --depth === 0) {
        return [match.index, i];
      }
    }
    return [match.index, text.length];
  });
const stylesheets = [
  ...sources(join(LIB, 'src')).filter((path) => path.endsWith('.scss')),
  THEME_CSS,
];
for (const file of stylesheets) {
  const raw = readFileSync(file, 'utf8');
  // With a name in place of a mixin's `#{$component}`, so its tokens are read like any other.
  const text = withoutComments(raw).replaceAll('#{$component}', 'component');
  const name = relative(LIB, file);
  const at = (index) => `${name}:${lineOf(text, index)}`;
  const forced = forcedColorRanges(text);
  const inForcedColors = (index) => forced.some(([start, end]) => index > start && index < end);

  for (const match of text.matchAll(/var\(\s*(--kawai-comp-[a-z0-9-]+)\s*\)/g)) {
    failures.push(`${at(match.index)}: ${match[1]} has no fallback; give it a sys token`);
  }

  for (const match of text.matchAll(/:focus(?![-\w])/g)) {
    failures.push(`${at(match.index)}: \`:focus\`; use \`:focus-visible\` (or \`:focus-within\`)`);
  }

  let moves = false;
  // Declarations: `property: value;` after `{`, `;` or a line start. Custom properties and SCSS
  // variables are values, not styling, so they're skipped (the theme's tokens hold literals).
  // Values may hold SCSS interpolation (`#{$duration}`).
  for (const match of text.matchAll(
    /(?:^|[{;])\s*([a-z][a-z-]*)\s*:\s*((?:#\{[^}]*\}|[^;{}])*?)\s*(?=[;}])/gm,
  )) {
    const [, property, value] = match;
    const index = match.index + match[0].indexOf(property);
    if (/^(transition|animation)/.test(property) && value !== 'none') {
      moves = true;
    }

    const logical = PHYSICAL.get(property);
    if (logical) {
      failures.push(`${at(index)}: \`${property}\`; use \`${logical}\``);
    }
    if (property === 'text-align' && /^(left|right)$/.test(value)) {
      failures.push(`${at(index)}: \`text-align: ${value}\`; use \`start\` or \`end\``);
    }
    if (property === 'float' && /^(left|right)$/.test(value)) {
      failures.push(`${at(index)}: \`float: ${value}\`; use \`inline-start\` or \`inline-end\``);
    }

    const literal = withoutVars(value);
    // A mask's colors only give it alpha (the gradient border's ring): never seen as colors.
    if (
      !inForcedColors(index) &&
      !/^mask(-|$)/.test(property) &&
      (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i.test(literal) ||
        NAMED_COLORS.test(literal))
    ) {
      failures.push(`${at(index)}: a literal color in \`${property}: ${value}\`; use a sys token`);
    }
    if (TOKEN_VALUED.test(property) && isLiteralValue(property, literal)) {
      failures.push(`${at(index)}: a literal value in \`${property}: ${value}\`; use a token`);
    }
  }
  if (moves && !/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/.test(text)) {
    failures.push(
      `${name}: has a transition or animation but no \`prefers-reduced-motion: reduce\` rule`,
    );
  }
}

// 6. Registration of every component and directive folder.
const UI = join(LIB, 'src/lib/ui');
const PLAYGROUND = join(ROOT, 'projects/playground/src/app');
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null);
const defaultsConfig = read(join(LIB, 'src/lib/defaults/kawai-defaults.ts')) ?? '';
const routes = read(join(PLAYGROUND, 'app.routes.ts')) ?? '';
const navLinks = read(join(PLAYGROUND, 'app.ts')) ?? '';
const camelCase = (kebab) => kebab.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
let folders = 0;
for (const kind of ['components', 'directives']) {
  const barrelPath = join(UI, kind, 'index.ts');
  const barrel = read(barrelPath) ?? '';
  const names = readdirSync(join(UI, kind), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  for (const line of barrel.split('\n').filter((l) => l.trim())) {
    const target = line.match(/^export \* from '\.\/([a-z0-9-]+)';$/)?.[1];
    if (!target || !names.includes(target)) {
      failures.push(`${kind}/index.ts: \`${line.trim()}\`; it only re-exports folders`);
    }
  }
  for (const name of names) {
    folders++;
    const dir = join(UI, kind, name);
    const type = kind === 'components' ? 'component' : 'directive';
    const where = `${kind}/${name}`;
    if (!existsSync(join(dir, 'index.ts'))) {
      failures.push(`${where}: no index.ts barrel`);
    }
    if (!barrel.includes(`export * from './${name}';`)) {
      failures.push(`${where}: missing from ${kind}/index.ts`);
    }
    if (
      existsSync(join(dir, `${name}.model.ts`)) &&
      !defaultsConfig.includes(`${camelCase(name)}?:`)
    ) {
      failures.push(
        `${where}: has a model but no \`${camelCase(name)}\` key in KawaiDefaultsConfig`,
      );
    }
    const source = read(join(dir, `${name}.${type}.ts`)) ?? '';
    const hostStyling =
      /viewProviders:\s*\[\s*\{\s*provide: HOST_STYLING,\s*useFactory:\s*\(\): HostStyling =>\s*inject\(Kawai\w+Component\),?\s*\}/;
    if (type === 'component' && !hostStyling.test(source)) {
      failures.push(
        `${where}: no \`viewProviders: [{ provide: HOST_STYLING, … }]\`, so the tooltips in its ` +
          'template ignore its `look` and `motion`',
      );
    }
    const spec = read(join(dir, `${name}.${type}.spec.ts`));
    if (spec === null) {
      failures.push(`${where}: no ${name}.${type}.spec.ts`);
    } else if (!spec.includes('expectNoAxeViolations(')) {
      failures.push(`${where}: its spec never calls expectNoAxeViolations()`);
    }
    if (!existsSync(join(LIB, 'stories', kind, `${name}.stories.ts`))) {
      failures.push(`${where}: no stories/${kind}/${name}.stories.ts`);
    }
    if (!existsSync(join(PLAYGROUND, 'pages', `${name}-page.ts`))) {
      failures.push(`${where}: no playground page (pages/${name}-page.ts)`);
    }
    if (!routes.includes(`path: '${name}'`)) {
      failures.push(`${where}: no playground route`);
    }
    if (!navLinks.includes(`path: '${name}'`)) {
      failures.push(`${where}: no playground nav link`);
    }
  }
}

// Looks (component-guide.md §7): every component with a surface, and the tooltip, has values for
// every built-in look, reads the variant's `backdropFilter`, `shadow` and `borderGradient`, and
// holds the `.looks` layer they are drawn on. Breadcrumbs, info panel and spinner have no surface.
// A component that draws its box with `<kawai-field-box>` (`shared/field/`) has them there: its
// stylesheet and markup count together with the box's, for the variant its own stylesheet names.
const FIELD_BOX = join(UI, 'shared/field');
const fieldBoxStyles = (name) =>
  ['_field.scss', 'field-box.component.scss']
    .map((file) => read(join(FIELD_BOX, file)) ?? '')
    .join('\n')
    .replaceAll('#{$component}', name);
const LOOKS = ['plain', 'raised', 'glass'];
const SURFACES = [
  'components/accordion',
  'components/button',
  'components/checkbox',
  'components/dropdown',
  'components/menu',
  'components/multi-select',
  'components/number-stepper',
  'components/progress-bar',
  'components/range-slider',
  'components/segmented-control',
  'components/select',
  'components/slider',
  'components/switch',
  'components/text-field',
  'directives/tooltip',
];
for (const where of SURFACES) {
  const name = where.split('/')[1];
  const dir = join(UI, where);
  const isTooltip = name === 'tooltip';

  const constant = read(join(dir, `${name}.constant.ts`)) ?? '';
  const stylesheet = isTooltip ? themeText : (read(join(dir, `${name}.component.scss`)) ?? '');
  const ownStyles = stylesheet + selectFieldStyles(stylesheet);
  const ownMarkup = isTooltip
    ? (read(join(dir, 'tooltip.controller.ts')) ?? '')
    : (read(join(dir, `${name}.component.html`)) ?? '');
  const inFieldBox =
    ownMarkup.includes('<kawai-field-box') && ownStyles.includes(`field.idle('${name}'`);
  const styles = inFieldBox ? ownStyles + fieldBoxStyles(name) : ownStyles;
  const markup = inFieldBox
    ? ownMarkup + (read(join(FIELD_BOX, 'field-box.component.html')) ?? '')
    : ownMarkup;

  for (const look of LOOKS) {
    if (!new RegExp(`^ {4}${look}: \\{$`, 'm').test(constant)) {
      failures.push(`${where}: no \`${look}\` look in ${name}.constant.ts`);
    }
  }
  for (const look of ['backdrop-filter', 'shadow', 'border-gradient']) {
    if (!new RegExp(`--_kawai-${name}-variant-[a-z-]*${look}\\b`).test(styles)) {
      failures.push(`${where}: its stylesheet never reads the variant's \`${look}\``);
    }
  }
  if (!styles.includes('.looks')) {
    failures.push(`${where}: its stylesheet draws no \`.looks\` layer`);
  }
  if (!/class(Name)?\s*=\s*['"]looks['"]/.test(markup)) {
    failures.push(`${where}: renders no \`.looks\` layer`);
  }
}

// 7. Public names (component-guide.md §2): every class, interface, type and constant a folder's
// barrel exports starts with `Kawai` and the folder's full name (`KawaiRangeSliderValue`,
// `KAWAI_RANGE_SLIDER_DEFAULTS`). A shared folder's names only need the prefix, since they take
// their own name (`KawaiHeadingLevel`, `KawaiVariantBase`). ESLint checks the bare prefix in the
// editor; this also checks the folder's name.
const pascalCase = (kebab) => camelCase(kebab).replace(/^[a-z]/, (c) => c.toUpperCase());
const EXPORTED = /^export\s+(?:declare\s+)?(?:abstract\s+)?(class|interface|type|const)\s+(\w+)/gm;
let publicNames = 0;
for (const kind of ['components', 'directives', 'shared']) {
  const folderNames = readdirSync(join(UI, kind), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  for (const name of folderNames) {
    const dir = join(UI, kind, name);
    const typePrefix = kind === 'shared' ? 'Kawai' : `Kawai${pascalCase(name)}`;
    const constPrefix =
      kind === 'shared' ? 'KAWAI_' : `KAWAI_${name.toUpperCase().replaceAll('-', '_')}_`;
    const files = [
      ...(read(join(dir, 'index.ts')) ?? '').matchAll(/^export \* from '\.\/([\w.-]+)';$/gm),
    ];
    for (const [, file] of files) {
      const source = read(join(dir, `${file}.ts`));
      if (source === null) {
        failures.push(`${kind}/${name}/index.ts: exports ./${file}, which doesn't exist`);
        continue;
      }
      for (const [, declaration, exported] of source.matchAll(EXPORTED)) {
        publicNames++;
        const prefix = declaration === 'const' ? constPrefix : typePrefix;
        const follows = declaration === 'const' ? '' : '(?=[A-Z]|$)';
        if (!new RegExp(`^${prefix}${follows}`).test(exported)) {
          failures.push(
            `${kind}/${name}/${file}.ts: \`${exported}\` is public, so it starts with \`${prefix}\``,
          );
        }
      }
    }
  }
}

if (failures.length) {
  console.error(failures.map((f) => `✗ ${f}`).join('\n'));
  process.exit(1);
}
console.log(
  `✓ ${listed.size} tokens in sync and named by the rules; light and dark palettes pass WCAG AA; ` +
    `${stylesheets.length} stylesheets follow the styling rules; ${folders} folders registered; ` +
    `${publicNames} public names prefixed.`,
);
