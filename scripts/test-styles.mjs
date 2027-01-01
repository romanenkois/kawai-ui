// Checks what only CSS decides, in a real browser: layout and token precedence that jsdom (no
// layout, no `var()`) can't see in the unit tests. Each check opens a story, measures the
// elements it names and compares. Needs the static Storybook from `npm run build-storybook`
// (`npm run test:a11y` builds it). Exits 1 on any failed check or story that fails to render.
// Several pages measure at once (`--pages <n>`); the checks of one story stay on one page.
import { availableParallelism } from 'node:os';
import { chromium } from 'playwright';

import { openStory, readStories, serveStorybook, switchStory } from './storybook-browser.mjs';

/** Pages measuring at once, as in `test-a11y.mjs`: 1.5 per CPU core, up to 8. */
const PAGES_PER_CORE = 1.5;
const MAX_DEFAULT_PAGES = 8;

/** `--pages <n>`, else PAGES_PER_CORE pages per CPU core, up to MAX_DEFAULT_PAGES. */
function pageCount() {
  const index = process.argv.indexOf('--pages');
  const asked = index === -1 ? NaN : Number(process.argv[index + 1]);
  if (Number.isInteger(asked) && asked > 0) {
    return asked;
  }
  return Math.min(MAX_DEFAULT_PAGES, Math.ceil(availableParallelism() * PAGES_PER_CORE));
}

/** Sub-pixel rounding differs between engines and fonts. */
const near = (a, b) => Math.abs(a - b) <= 0.5;
/** The alpha of a computed color: `rgb()` / `rgba()`, or `color(srgb … / a)` from `color-mix()`. */
const alphaOf = (color) => {
  const match = color.match(/\/\s*([\d.]+)\)$/) ?? color.match(/^rgba\(.*,\s*([\d.]+)\)$/);
  return match ? Number(match[1]) : 1;
};

/** How many lines a measured text takes, from its height without padding. */
const wrappedLines = ({ height, lineHeight }) => Math.floor(height / lineHeight);

/** Waits for every running transition and animation to end (a hover fading in). */
const settleAnimations = (page) =>
  page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          (each) =>
            each.playState === 'running' && each.effect?.getTiming().iterations !== Infinity,
        )
        .map((each) => each.finished),
    ),
  );

/**
 * Opens a dropdown story's dropdown by its trigger, unless it is open, and waits until it is in
 * place: a scroll or resize places it again on the next frame. `settlePopups` also waits for what a
 * key press changed, which renders a moment after it.
 */
const openDropdown = async (page, trigger) => {
  await page.evaluate((selector) => {
    const button = document.querySelector(`#storybook-root ${selector}`);
    if (button.getAttribute('aria-expanded') !== 'true') {
      button.click();
    }
  }, trigger);
  await settlePopups(page);
};
const settlePopups = async (page) => {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      ),
  );
  await settleAnimations(page);
};
/** The gap between a dropdown and its anchor, and the viewport's edge (`space-sm`). */
const DROPDOWN_GAP = 6;
/** The checkboxes in the contrast story, one per setting. */
const CONTRAST_BOXES = {
  auto: '#contrast-auto kawai-checkbox .box',
  normal: '#contrast-normal kawai-checkbox .box',
  strong: '#contrast-strong kawai-checkbox .box',
};
/** Of the window every story is measured in: Playwright's default. */
const WINDOW_HEIGHT = 720;
/** Whether two measured elements overlap: only then does it matter which is on top (`overlap`). */
const overlapping = (a, b) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** Clicks a point of the `At a point` story's area, given from the area's corner. */
const clickArea = async (page, x, y) => {
  await page.click('#storybook-root #point-area', { position: { x: x, y: y } });
  await settlePopups(page);
};

/**
 * Where dropdowns go. Each check runs twice and has to give the same pixels: with the browser keeping
 * the box attached (CSS anchor positioning), and with `scriptPlacement`, where the library's script
 * does it alone, as in browsers without that.
 */
const DROPDOWN_PLACEMENT = [
  {
    story: 'components-dropdown--at-the-edges',
    name: 'opens above its button at the bottom edge',
    act: (page) => openDropdown(page, '#edge-bottom button'),
    elements: { button: '#edge-bottom button', box: '#edge-bottom-dropdown .box' },
    verify: ({ button, box }) =>
      (near(box.bottom, button.top - DROPDOWN_GAP) && near(box.left, button.left)) ||
      `button at ${button.left}, ${button.top}; box ${box.left}, bottom ${box.bottom}`,
  },
  {
    story: 'components-dropdown--at-the-edges',
    name: 'moves back into view at the side edge, at its full width',
    act: (page) => openDropdown(page, '#edge-side button'),
    elements: {
      screen: '#edges',
      button: '#edge-side button',
      box: '#edge-side-dropdown .box',
      text: '#edge-side-dropdown p',
    },
    verify: ({ screen, button, box, text }) =>
      (near(box.right, screen.right - DROPDOWN_GAP) &&
        near(box.top, button.bottom + DROPDOWN_GAP) &&
        near(text.width, 256)) ||
      `screen ends at ${screen.right}px, box at ${box.right}; text ${text.width}px wide`,
  },
  {
    story: 'components-dropdown--at-the-edges',
    name: 'taller than the room, it ends at the edge and scrolls inside, its text not squeezed',
    act: (page) => openDropdown(page, '#edge-tall button'),
    elements: {
      screen: '#edges',
      button: '#edge-tall button',
      box: '#edge-tall-dropdown .box',
      content: '#edge-tall-dropdown .content',
      line: '#edge-tall-dropdown p',
    },
    verify: ({ screen, button, box, content, line }) =>
      (near(box.top, button.bottom + DROPDOWN_GAP) &&
        near(box.bottom, screen.bottom - DROPDOWN_GAP) &&
        content.scrollHeight > content.clientHeight &&
        content.scrollWidth <= content.clientWidth &&
        line.height < 2 * line.lineHeight) ||
      `box ${box.top} to ${box.bottom} of ${screen.bottom}px; content ${content.scrollHeight} in ` +
        `${content.clientHeight}px, ${content.scrollWidth} in ${content.clientWidth}px wide`,
  },
  {
    story: 'components-dropdown--stay-open',
    name: 'follows its button while a container scrolls',
    act: async (page) => {
      await openDropdown(page, '#stay-open button');
      await page.evaluate(() => (document.querySelector('#stay-scroller').scrollTop = 40));
      await settlePopups(page);
    },
    elements: { button: '#stay-open button', box: '#stay-dropdown .box' },
    verify: ({ button, box }) =>
      (near(box.top, button.bottom + DROPDOWN_GAP) && box.visibility === 'visible') ||
      `button ends at ${button.bottom}px; box ${box.visibility} at ${box.top}px`,
  },
  {
    story: 'components-dropdown--stay-open',
    name: 'hides while its button is scrolled out of view, and stays open',
    act: async (page) => {
      await openDropdown(page, '#stay-open button');
      await page.evaluate(() => (document.querySelector('#stay-scroller').scrollTop = 250));
      await settlePopups(page);
    },
    elements: { box: '#stay-dropdown .box' },
    verify: ({ box }) =>
      (box.visibility === 'hidden' && box.display === 'flex') || `${box.display} ${box.visibility}`,
  },
  {
    story: 'components-dropdown--inline',
    name: 'inline, an ancestor’s overflow neither cuts it off nor moves it',
    act: (page) => openDropdown(page, '#inline button'),
    elements: { clip: '#inline-clip', button: '#inline button', box: '#inline-dropdown .box' },
    verify: ({ clip, button, box }) =>
      (box.position === 'fixed' &&
        box.bottom > clip.bottom &&
        near(box.left, button.left) &&
        near(box.top, button.bottom + DROPDOWN_GAP)) ||
      `${box.position} at ${box.left}, ${box.top}; button ends at ${button.bottom}px`,
  },
  {
    story: 'components-dropdown--inline',
    name: 'inline, the app’s drawer covers it',
    act: (page) => openDropdown(page, '#inline button'),
    elements: { drawer: '#inline-drawer', box: '#inline-dropdown .box' },
    overlap: ['drawer', 'box'],
    verify: ({ drawer, box }, onTop) =>
      (overlapping(drawer, box) && onTop === 'drawer') || `${onTop} is on top`,
  },
  {
    story: 'components-dropdown--at-a-point',
    name: 'opens at the point clicked, and moves to the next one',
    act: async (page) => {
      await clickArea(page, 100, 60);
      await clickArea(page, 500, 80);
    },
    elements: { area: '#point-area', box: '#point-dropdown .box' },
    // `position`s count from inside the area's 1px border.
    verify: ({ area, box }) =>
      (near(box.left, area.left + 501 + DROPDOWN_GAP) && near(box.top, area.top + 81)) ||
      `area at ${area.left}, ${area.top}; box at ${box.left}, ${box.top}`,
  },
  {
    story: 'components-dropdown--at-a-point',
    name: 'with focus inside, a point in an element moves with it as the page scrolls',
    act: async (page) => {
      await clickArea(page, 100, 60);
      await clickArea(page, 500, 80);
      await page.focus('#storybook-root #point-dropdown button');
      await page.evaluate(() => {
        document.body.style.minBlockSize = '200vh';
        window.scrollTo(0, 50);
      });
      await settlePopups(page);
    },
    elements: { area: '#point-area', box: '#point-dropdown .box' },
    verify: ({ area, box }) =>
      (area.top < 0 && near(box.top, area.top + 81)) || `area at ${area.top}px, box ${box.top}px`,
  },
  {
    story: 'components-dropdown--at-a-point',
    name: 'opens at a point of the screen',
    act: async (page) => {
      await page.evaluate(() => {
        document.body.style.removeProperty('min-block-size');
        window.scrollTo(0, 0);
      });
      await settlePopups(page);
      await page.keyboard.press('Escape');
      await page.click('#storybook-root #point-corner button');
      await settlePopups(page);
    },
    elements: { box: '#point-dropdown .box' },
    verify: ({ box }) =>
      (near(box.left, 40 + DROPDOWN_GAP) && near(box.top, 40)) || `box at ${box.left}, ${box.top}`,
  },
  {
    story: 'components-dropdown--positions',
    dir: 'rtl',
    name: 'right to left, `start` below is the right edge and the left side stays left',
    act: (page) => openDropdown(page, '#position-bottom-start button'),
    elements: {
      button: '#position-bottom-start button',
      box: '#position-bottom-start + kawai-dropdown .box',
    },
    verify: ({ button, box }) =>
      (near(box.right, button.right) && near(box.top, button.bottom + DROPDOWN_GAP)) ||
      `button ${button.left} to ${button.right}px; box ${box.left} to ${box.right}px`,
  },
];

/**
 * Components that fill their container in their `Default` story, so their `Sizes` story must not
 * shrink them: at their smallest width a slider's track has almost no length to drag along.
 */
const FULL_WIDTH_SIZES = [
  'accordion',
  'breadcrumbs',
  'checkbox',
  'info-panel',
  'multi-select',
  'number-stepper',
  'range-slider',
  'segmented-control',
  'select',
  'slider',
  'switch',
  'text-field',
];

/** The controls with a label beside them: story, title, host and the control the label sits by. */
const LABELLED_CONTROLS = [
  ['text-field', 'Text field', 'kawai-text-field', '.field'],
  ['select', 'Select', 'kawai-select', '.field'],
  ['multi-select', 'Multi-select', 'kawai-multi-select', '.field'],
  ['number-stepper', 'Number stepper', 'kawai-number-stepper', '.stepper'],
  ['segmented-control', 'Segmented control', 'kawai-segmented-control', '.options'],
  ['switch', 'Switch', 'kawai-switch', '.control'],
  ['checkbox', 'Checkbox', 'kawai-checkbox', '.control'],
  ['button', 'Button', 'kawai-button', 'button'],
  ['slider', 'Slider', 'kawai-slider', '.body'],
  ['range-slider', 'Range slider', 'kawai-range-slider', '.body'],
  ['progress-bar', 'Progress bar', 'kawai-progress-bar', '.body'],
];

/** The label of every control in the story of colored required marks. */
const REQUIRED_MARKS = {
  checkbox: '#color-checkbox .label',
  multiSelect: '#color-multi-select .label',
  numberStepper: '#color-number-stepper .label',
  segmentedControl: '#color-segmented-control .label',
  select: '#color-select .label',
  switch: '#color-switch .label',
  textField: '#color-text-field .label',
  border: '#color-border .label',
};

/**
 * `elements` maps names to selectors inside the story root; `verify` gets each one's
 * measurements (see `measure` below) and returns `true` or why it failed. `dir: 'rtl'` opens the
 * story with `dir="rtl"` on `<html>`, so any story can be checked right to left.
 * `moreContrast: true` measures with `prefers-contrast: more`.
 * `reducedMotion: true` measures with `prefers-reduced-motion: reduce`, `forcedColors: true`
 * with `forced-colors: active`, `scriptPlacement: true` in a browser that says it has no CSS anchor
 * positioning. `overlap: ['a', 'b']` also gives `verify`, as its second argument, which of those two
 * is on top where they overlap. `act(page)` runs before
 * the measuring, such as a click on the story's own controls. The story isn't reset afterwards,
 * and a page may measure the same story again (the other `reducedMotion`) without rendering it
 * afresh, so an `act` must give the same state when it runs twice.
 */
const CHECKS = [
  ...FULL_WIDTH_SIZES.map((component) => ({
    story: `components-${component}--sizes`,
    name: `${component}: every size fills the width of its container in the Sizes story`,
    elements: { box: '#sizes', sm: '#size-sm', md: '#size-md', lg: '#size-lg' },
    verify: ({ box, sm, md, lg }) =>
      [sm, md, lg].every((size) => near(size.width, box.width)) ||
      `container ${box.width}px; sm ${sm.width}, md ${md.width}, lg ${lg.width}px`,
  })),
  {
    story: 'components-button--custom-size',
    name: 'Button: a size sets its values (xl: min height 3rem)',
    elements: { xl: '#size-xl button' },
    verify: ({ xl }) => xl.minBlockSize === '48px' || `min-block-size is ${xl.minBlockSize}`,
  },
  {
    story: 'components-button--custom-size',
    name: 'Button: a comp token beats the size (Pill: --kawai-comp-button-radius)',
    elements: { pill: '#size-pill button' },
    verify: ({ pill }) => pill.radius === '999px' || `border radius is ${pill.radius}`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: width content is as wide as the content',
    elements: { button: '#width-content button', content: '#width-content .content' },
    verify: ({ button, content }) =>
      near(button.contentWidth, content.width) ||
      `content box ${button.contentWidth}px, content ${content.width}px`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: width full fills the container, on a button and a link',
    elements: { box: '#widths', button: '#width-full button', link: '#width-link' },
    verify: ({ box, button, link }) =>
      (near(button.width, box.contentWidth) && near(link.width, box.contentWidth)) ||
      `container ${box.contentWidth}px, button ${button.width}px, link ${link.width}px`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: a CSS width sets the width (12rem)',
    elements: { button: '#width-fixed button' },
    verify: ({ button }) => near(button.width, 192) || `width is ${button.width}px`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: a percentage width is of the container, on a button and a link (50%)',
    elements: { box: '#width-block', button: '#width-percent button', link: '#width-percent-link' },
    verify: ({ box, button, link }) =>
      (near(button.width, box.contentWidth / 2) && near(link.width, box.contentWidth / 2)) ||
      `container ${box.contentWidth}px, button ${button.width}px, link ${link.width}px`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: in a grid the field keeps the button width, not the row',
    elements: { box: '#widths', host: '#width-content', button: '#width-content button' },
    verify: ({ box, host, button }) =>
      (near(host.width, button.width) && host.width < box.contentWidth) ||
      `row ${box.contentWidth}px, field ${host.width}px, button ${button.width}px`,
  },
  {
    story: 'components-button--widths',
    name: 'Button: never wider than its container (16rem in a 10rem box)',
    elements: { box: '#width-narrow', button: '#width-clamped button' },
    verify: ({ box, button }) =>
      near(button.width, box.contentWidth) ||
      `container ${box.contentWidth}px, button ${button.width}px`,
  },
  {
    story: 'components-button--long-label',
    name: 'Button: a label on top spans its text, the button keeps its own width',
    elements: { label: '#long-label .label', button: '#long-label button' },
    verify: ({ label, button }) =>
      (label.scrollWidth <= label.clientWidth && button.width < label.width) ||
      `label ${label.width}px (text ${label.scrollWidth}px), button ${button.width}px`,
  },
  {
    story: 'components-button--long-label',
    name: 'Button: a label wider than its container truncates there',
    elements: {
      box: '#long-label-box',
      host: '#long-label-clipped',
      label: '#long-label-clipped .label',
    },
    verify: ({ box, host, label }) =>
      (label.scrollWidth > label.clientWidth && host.width <= box.contentWidth + 0.5) ||
      `container ${box.contentWidth}px, field ${host.width}px, label text ${label.scrollWidth}px`,
  },
  {
    story: 'components-button--label-at-start',
    name: 'Button: the label column takes --kawai-comp-button-label-width (6rem)',
    elements: { label: '.label', button: 'button' },
    verify: ({ label, button }) =>
      (near(label.width, 96) && button.width > 0) ||
      `label column ${label.width}px, button ${button.width}px`,
  },
  {
    story: 'components-button--in-disabled-fieldset',
    name: 'Button: in a disabled fieldset it looks disabled, whatever its status',
    elements: {
      primary: '#fieldset-primary button',
      secondary: '#fieldset-secondary button',
      disabledPrimary: '#disabled-primary button',
      disabledSecondary: '#disabled-secondary button',
    },
    verify: ({ primary, secondary, disabledPrimary, disabledSecondary }) => {
      const look = (each) => `${each.color} on ${each.background}, border ${each.borderColor}`;
      return (
        (look(primary) === look(disabledPrimary) && look(secondary) === look(disabledSecondary)) ||
        `primary ${look(primary)} (disabled: ${look(disabledPrimary)}); ` +
          `secondary ${look(secondary)} (disabled: ${look(disabledSecondary)})`
      );
    },
  },
  {
    story: 'components-button--in-disabled-fieldset',
    name: 'Button: in a disabled fieldset a status still hides the text, and the rest fades',
    elements: {
      text: '#fieldset-primary .content',
      loading: '#fieldset-loading .content',
      error: '#fieldset-secondary .content',
      mark: '#fieldset-secondary .status',
    },
    verify: ({ text, loading, error, mark }) =>
      (near(text.opacity, 0.45) &&
        text.opacity === mark.opacity &&
        loading.opacity === 0 &&
        error.opacity === 0) ||
      `text ${text.opacity}, under a spinner ${loading.opacity}, under an error ${error.opacity}, ` +
        `the mark ${mark.opacity}`,
  },
  {
    story: 'components-button--in-disabled-fieldset',
    forcedColors: true,
    name: 'Button: under forced colors the system’s gray says disabled, not a fade',
    elements: {
      text: '#disabled-primary .content',
      fieldsetText: '#fieldset-primary .content',
      hidden: '#fieldset-secondary .content',
      mark: '#fieldset-secondary .status',
    },
    verify: ({ text, fieldsetText, hidden, mark }) =>
      ([text, fieldsetText, mark].every(({ opacity }) => opacity === 1) && hidden.opacity === 0) ||
      `text ${text.opacity}, in a fieldset ${fieldsetText.opacity}, under a mark ` +
        `${hidden.opacity}, the mark ${mark.opacity}`,
  },
  {
    story: 'components-button--danger',
    name: 'Button: danger fills, and danger-hollow outlines, with one danger color',
    elements: { filled: '#danger-filled button', hollow: '#danger-hollow button' },
    verify: ({ filled, hollow }) => {
      const danger = filled.background;
      return (
        (hollow.color === danger && hollow.borderColor === danger && filled.color !== danger) ||
        `filled ${filled.color} on ${danger}; hollow ${hollow.color}, border ${hollow.borderColor}`
      );
    },
  },
  {
    story: 'components-button--danger',
    name: 'Button: a danger-hollow link looks like the danger-hollow button',
    elements: { hollow: '#danger-hollow button', link: '#danger-link' },
    verify: ({ hollow, link }) =>
      (link.color === hollow.color && link.borderColor === hollow.borderColor) ||
      `link ${link.color}, border ${link.borderColor}; button ${hollow.color}, border ` +
        `${hollow.borderColor}`,
  },
  {
    story: 'components-button--bare',
    name: 'Button: bare with size none takes the color and font of the text around it, unbordered',
    elements: { text: 'p', word: '#bare-word button' },
    verify: ({ text, word }) =>
      (word.color === text.color &&
        word.fontSize === text.fontSize &&
        word.fontWeight === text.fontWeight &&
        word.paddingLeft === '0px' &&
        word.borderBlockStartWidth === 0 &&
        word.borderInlineStartWidth === 0) ||
      `text ${text.color} ${text.fontSize} ${text.fontWeight}; button ${word.color} ` +
        `${word.fontSize} ${word.fontWeight}, padding ${word.paddingLeft}, border ` +
        `${word.borderBlockStartWidth} / ${word.borderInlineStartWidth}px`,
  },
  {
    story: 'components-button--overflow',
    name: 'Button: overflow truncates to one line, or clamps to two',
    elements: {
      wrap: '#overflow-wrap .content',
      truncate: '#overflow-truncate .content',
      lines: '#overflow-lines .content',
    },
    verify: ({ wrap, truncate, lines }) =>
      (truncate.scrollWidth > truncate.clientWidth &&
        Math.abs(lines.clientHeight - 2 * truncate.clientHeight) <= 2 &&
        lines.scrollHeight > lines.clientHeight + 1 &&
        wrap.clientHeight > lines.clientHeight) ||
      `truncate ${truncate.scrollWidth}/${truncate.clientWidth}px wide; two lines ` +
        `${lines.clientHeight}px (text ${lines.scrollHeight}px), one line ` +
        `${truncate.clientHeight}px; wrap ${wrap.clientHeight}px`,
  },
  {
    story: 'components-button--loading',
    name: 'Button: the built-in status content never changes the width',
    elements: { button: 'button', content: '.content', status: '.status' },
    verify: ({ button, content, status }) =>
      (status.width < content.width && near(button.contentWidth, content.width)) ||
      `content box ${button.contentWidth}px, content ${content.width}px, status ${status.width}px`,
  },
  {
    story: 'components-button--custom-status-content',
    name: 'Button: status content wider than the content widens the button',
    elements: {
      button: '#wide-status button',
      content: '#wide-status .content',
      status: '#wide-status .status',
    },
    verify: ({ button, content, status }) =>
      (status.width > content.width && near(button.contentWidth, status.width)) ||
      `content box ${button.contentWidth}px, content ${content.width}px, status ${status.width}px`,
  },
  ...[false, true].map((reducedMotion) => ({
    story: 'components-button--motion',
    reducedMotion: reducedMotion,
    name: reducedMotion
      ? 'Button: under reduced motion, an expressive button never shakes on error'
      : 'Button: an expressive button shakes when an error starts',
    act: async (page) => {
      await page.click('#storybook-root [aria-label="Status"] button:nth-child(4)');
      await page.waitForSelector('#motion-expressive.kawai-button-error.status-changed');
    },
    elements: { button: '#motion-expressive .button' },
    verify: ({ button }) =>
      (reducedMotion
        ? button.animationName === 'none'
        : button.animationName.includes('kawai-button-shake')) ||
      `animation ${button.animationName}`,
  })),
  {
    story: 'components-segmented-control--default',
    // The span is what is seen.
    name: 'Segmented control: options share the width equally, whatever their text',
    elements: {
      list: '.options button:nth-child(1) span',
      grid: '.options button:nth-child(2) span',
      map: '.options button:nth-child(3) span',
    },
    verify: ({ list, grid, map }) =>
      (near(list.width, grid.width) && near(grid.width, map.width)) ||
      `options ${list.width}px, ${grid.width}px, ${map.width}px`,
  },
  {
    story: 'components-segmented-control--default',
    name: 'Segmented control: the chosen option floats in the tray, its corner inside the tray’s',
    elements: { box: '.options', chosen: '.options button[aria-checked="true"] span' },
    verify: ({ box, chosen }) =>
      (chosen.top > box.top + 1 &&
        chosen.boxShadow !== 'none' &&
        chosen.background !== box.background &&
        parseFloat(chosen.radius) > 0 &&
        parseFloat(chosen.radius) < parseFloat(box.radius)) ||
      `tray ${box.background} from ${box.top}px, corner ${box.radius}; option ` +
        `${chosen.background} from ${chosen.top}px, corner ${chosen.radius}, ${chosen.boxShadow}`,
  },
  {
    story: 'components-segmented-control--default',
    moreContrast: true,
    name: 'Segmented control: strong contrast outlines the tray and the chosen option',
    elements: { box: '.options', chosen: '.options button[aria-checked="true"] span' },
    verify: ({ box, chosen }) =>
      (alphaOf(box.borderColor) === 1 && alphaOf(chosen.outlineColor) === 1) ||
      `tray ${box.borderColor}, option ${chosen.outlineColor}`,
  },
  {
    story: 'components-segmented-control--vertical',
    // `contentWidth`: inside the tray's padding.
    name: 'Segmented control: vertical stacks the options, each as wide as the control and 24px tall',
    elements: {
      box: '.options',
      first: '.options button:nth-child(1)',
      second: '.options button:nth-child(2)',
      last: '.options button:nth-child(4)',
    },
    verify: ({ box, first, second, last }) =>
      (first.height >= 24 &&
        last.height >= 24 &&
        near(first.width, box.contentWidth) &&
        near(last.width, box.contentWidth) &&
        second.top >= first.bottom - 0.5) ||
      `box ${box.contentWidth}px, options ${first.width}x${first.height}px and ` +
        `${last.width}x${last.height}px; second at ` +
        `${second.top}px under ${first.bottom}px`,
  },
  {
    story: 'components-segmented-control--vertical-label-at-start',
    // The label spans the group's border and the first option, its text centred in the option's part.
    name: 'Segmented control: beside a column, the label is level with the first option',
    elements: { box: '.options', label: '.label', first: '.options button:nth-child(1)' },
    verify: ({ box, label, first }) =>
      (near(label.top, box.top) && near(label.bottom, first.bottom)) ||
      `label ${label.top}–${label.bottom}px, group top ${box.top}px, first option ends ` +
        `${first.bottom}px`,
  },
  {
    story: 'components-segmented-control--vertical-label-at-start-padded',
    // Taller options (padding-y 0.5rem) must not leave the label's text above the first option's.
    name: 'Segmented control: beside a column of padded options, the label text is level with the first',
    elements: { label: '.label', first: '.options button:nth-child(1) span' },
    verify: ({ label, first }) =>
      (first.height > 30 && near(label.textMiddle, first.textMiddle)) ||
      `first option ${first.height}px tall; text middles: label ${label.textMiddle}px, ` +
        `first option ${first.textMiddle}px`,
  },
  {
    story: 'components-segmented-control--vertical-long-labels',
    name: 'Segmented control: a long option label truncates in a column, the option as wide as it',
    elements: {
      box: '.options',
      long: '.options button:nth-child(2)',
      text: '.options button:nth-child(2) span',
    },
    verify: ({ box, long, text }) =>
      (near(long.width, box.contentWidth) && text.scrollWidth > text.clientWidth) ||
      `box ${box.contentWidth}px, option ${long.width}px; label ${text.scrollWidth}/` +
        `${text.clientWidth}px`,
  },
  {
    story: 'components-segmented-control--option-min-size',
    // The span is what is seen, so it must fill the taller option in both orientations.
    name: 'Segmented control: the option min-size token sets the height in a row and a column (44px)',
    elements: {
      row: '#min-size-row button',
      rowText: '#min-size-row button span',
      column: '#min-size-column button',
      columnText: '#min-size-column button span',
    },
    verify: ({ row, rowText, column, columnText }) =>
      (near(row.height, 44) &&
        near(rowText.height, row.height) &&
        near(column.height, 44) &&
        near(columnText.height, column.height)) ||
      `row option ${row.height}px (text box ${rowText.height}px), column option ` +
        `${column.height}px (text box ${columnText.height}px)`,
  },
  {
    story: 'components-segmented-control--long-labels',
    name: 'Segmented control: a long option label truncates inside its equal share',
    elements: {
      long: '.options button:nth-child(1) span',
      short: '.options button:nth-child(2) span',
    },
    verify: ({ long, short }) =>
      (near(long.width, short.width) && long.scrollWidth > long.clientWidth) ||
      `options ${long.width}px and ${short.width}px; long label ${long.scrollWidth}/` +
        `${long.clientWidth}px`,
  },
  {
    story: 'components-number-stepper--in-disabled-fieldset',
    name: 'Number stepper: in a disabled fieldset it looks disabled',
    elements: {
      label: '#fieldset-stepper .label',
      field: '#fieldset-stepper input',
      button: '#fieldset-stepper button',
      disabledLabel: '#disabled-stepper .label',
      disabledField: '#disabled-stepper input',
      disabledButton: '#disabled-stepper button',
    },
    verify: ({ label, field, button, disabledLabel, disabledField, disabledButton }) =>
      (label.color === disabledLabel.color &&
        field.color === disabledField.color &&
        button.color === disabledButton.color) ||
      `label ${label.color} (disabled: ${disabledLabel.color}); field ${field.color} ` +
        `(${disabledField.color}); button ${button.color} (${disabledButton.color})`,
  },
  {
    story: 'components-segmented-control--in-disabled-fieldset',
    name: 'Segmented control: in a disabled fieldset it looks disabled',
    elements: {
      label: '#fieldset-segmented .label',
      option: '#fieldset-segmented button:nth-child(2) span',
      disabledLabel: '#disabled-segmented .label',
      disabledOption: '#disabled-segmented button:nth-child(2) span',
    },
    verify: ({ label, option, disabledLabel, disabledOption }) =>
      (label.color === disabledLabel.color && option.color === disabledOption.color) ||
      `label ${label.color} (disabled: ${disabledLabel.color}); option ${option.color} ` +
        `(${disabledOption.color})`,
  },
  {
    story: 'components-checkbox--default',
    name: 'Checkbox: a 20px box in a 24px pointer target, centred on it',
    elements: { box: '.box', input: '.input' },
    verify: ({ box, input }) =>
      (near(box.width, 20) &&
        near(box.height, 20) &&
        near(input.width, 24) &&
        near(input.height, 24) &&
        near(input.left + 2, box.left) &&
        near(input.top + 2, box.top)) ||
      `box ${box.width} by ${box.height}px at ${box.left}, ${box.top}; input ${input.width} by ` +
        `${input.height}px at ${input.left}, ${input.top}`,
  },
  ...['ltr', 'rtl'].map((dir) => ({
    story: 'components-checkbox--default',
    dir: dir,
    name: `Checkbox: the label comes after the box, 8px from it (${dir})`,
    elements: { host: 'kawai-checkbox', box: '.box', label: '.label' },
    verify: ({ host, box, label }) =>
      (dir === 'ltr'
        ? near(box.left, host.left) && near(label.left, box.right + 8)
        : near(box.right, host.right) && near(label.right, box.left - 8)) ||
      `host ${host.left}-${host.right}, box ${box.left}-${box.right}, label ${label.left}-` +
        `${label.right}`,
  })),
  {
    story: 'components-checkbox--default',
    name: 'Checkbox: the box is centred on a one-line label',
    elements: { box: '.box', label: '.label' },
    verify: ({ box, label }) =>
      Math.abs((box.top + box.bottom) / 2 - label.textMiddle) <= 1 ||
      `box middle ${(box.top + box.bottom) / 2}px, text middle ${label.textMiddle}px`,
  },
  {
    story: 'components-checkbox--long-label',
    name: 'Checkbox: a long label is cut off, or wraps with the box on its first line',
    elements: {
      cut: '#long-cut .label',
      box: '#long-wrapped .box',
      wrapped: '#long-wrapped .label',
    },
    verify: ({ cut, box, wrapped }) => {
      const firstLine =
        wrapped.top + (wrapped.height - wrapped.lineHeight * wrappedLines(wrapped)) / 2;
      const middle = firstLine + wrapped.lineHeight / 2;
      return (
        (cut.scrollWidth > cut.clientWidth &&
          wrappedLines(wrapped) > 1 &&
          Math.abs((box.top + box.bottom) / 2 - middle) <= 1) ||
        `cut ${cut.scrollWidth} in ${cut.clientWidth}px; ${wrappedLines(wrapped)} lines, box ` +
          `middle ${(box.top + box.bottom) / 2}px, first line middle ${middle}px`
      );
    },
  },
  {
    story: 'components-checkbox--with-error',
    name: 'Checkbox: the error and the hint sit under the label, lined up with it',
    elements: { label: '.label', error: '.error', hint: '.hint' },
    verify: ({ label, error, hint }) =>
      (near(error.left, label.left) &&
        near(hint.left, label.left) &&
        error.top >= label.bottom &&
        hint.top >= error.bottom) ||
      `label ${label.left}, ${label.bottom}; error ${error.left}, ${error.top}-${error.bottom}; ` +
        `hint ${hint.left}, ${hint.top}`,
  },
  {
    story: 'components-checkbox--label-on-top',
    name: 'Checkbox: a label on top is above the box, the hint under it',
    elements: { label: '.label', box: '.box', hint: '.hint' },
    verify: ({ label, box, hint }) =>
      (label.bottom <= box.top && hint.top >= box.bottom && near(label.left, box.left)) ||
      `label ends at ${label.bottom}px, box ${box.top}-${box.bottom}, hint at ${hint.top}px`,
  },
  {
    story: 'components-checkbox--label-at-start-aligned',
    name: 'Checkbox: the label width token sets the label column (7rem)',
    elements: { label: '.label' },
    verify: ({ label }) => near(label.width, 112) || `label ${label.width}px wide`,
  },
  {
    story: 'components-checkbox--select-all',
    name: 'Checkbox: a click chooses all, and the native dash comes back over a disabled row',
    act: async (page) => {
      const input = page.locator('#storybook-root #all .input');
      if (!(await input.isChecked())) {
        await input.click();
        await settleAnimations(page);
      }
      // It comes back once the app has rendered. Never: `verify` says so.
      await page
        .waitForFunction(
          () => document.querySelector('#storybook-root #all .input').indeterminate,
          null,
          { timeout: 2000 },
        )
        .catch(() => undefined);
    },
    elements: { input: '#all .input' },
    verify: ({ input }) =>
      (input.checked && input.indeterminate) ||
      `checked ${input.checked}, indeterminate ${input.indeterminate}`,
  },
  {
    story: 'components-checkbox--disabled',
    name: 'Checkbox: a click on a disabled one leaves the native dash',
    act: (page) => page.click('#storybook-root #disabled-some .input', { force: true }),
    elements: { input: '#disabled-some .input' },
    verify: ({ input }) =>
      (!input.checked && input.indeterminate) ||
      `checked ${input.checked}, indeterminate ${input.indeterminate}`,
  },
  {
    story: 'components-checkbox--states',
    name: 'Checkbox: on and "some chosen" fill the box alike, invalid has its own border',
    elements: {
      off: '#state-off .box',
      on: '#state-on .box',
      some: '#state-some .box',
      invalid: '#state-invalid .box',
    },
    verify: ({ off, on, some, invalid }) =>
      (on.background !== off.background &&
        some.background === on.background &&
        some.borderColor === on.background &&
        invalid.background === off.background &&
        invalid.borderColor !== off.borderColor) ||
      `off ${off.background}, on ${on.background}, some ${some.background}; borders ` +
        `${off.borderColor}, ${on.borderColor}, invalid ${invalid.borderColor}`,
  },
  {
    story: 'components-checkbox--read-only',
    name: 'Checkbox: read-only (locked) is a flat box with no outline, the same on or off',
    elements: {
      editable: '#editable-off .box',
      editableOn: '#editable-on .box',
      off: '#readonly-off .box',
      on: '#readonly-on .box',
    },
    verify: ({ editable, editableOn, off, on }) =>
      (alphaOf(editable.borderColor) > 0 &&
        alphaOf(off.borderColor) === 0 &&
        alphaOf(on.borderColor) === 0 &&
        on.background === off.background &&
        off.background !== editable.background &&
        on.background !== editableOn.background) ||
      `editable ${editable.background}, border ${editable.borderColor}; read-only off ` +
        `${off.background}, border ${off.borderColor}; on ${on.background}`,
  },
  {
    story: 'components-checkbox--read-only-hollow',
    name: 'Checkbox: read-only (hollow) is dashed while empty and has no fill when on',
    elements: { off: '#hollow-off .box', on: '#hollow-on .box' },
    verify: ({ off, on }) =>
      (off.borderStyle === 'dashed' &&
        on.borderStyle === 'solid' &&
        alphaOf(off.background) === 1 &&
        on.background === off.background &&
        on.color === on.borderColor &&
        on.borderColor !== off.borderColor) ||
      `off ${off.borderStyle}; on ${on.borderStyle} ${on.borderColor}, mark ${on.color}, fill ` +
        on.background,
  },
  {
    story: 'components-checkbox--combined-states',
    name: 'Checkbox: an invalid box keeps its border when on or read-only, not when disabled',
    elements: {
      invalid: '#combined-invalid .box',
      on: '#combined-invalid-on .box',
      readonly: '#combined-invalid-readonly .box',
      all: '#combined-all .box',
      disabled: '#combined-disabled-on .box',
    },
    verify: ({ invalid, on, readonly, all, disabled }) =>
      (on.borderColor === invalid.borderColor &&
        on.background !== invalid.background &&
        readonly.borderColor === invalid.borderColor &&
        readonly.background !== invalid.background &&
        all.borderColor === disabled.borderColor &&
        all.borderColor !== invalid.borderColor &&
        all.background === disabled.background &&
        all.color === disabled.color) ||
      `borders: invalid ${invalid.borderColor}, on ${on.borderColor}, read-only ` +
        `${readonly.borderColor}, all ${all.borderColor} (disabled: ${disabled.borderColor})`,
  },
  {
    story: 'components-checkbox--error-looks',
    name: "Checkbox: an empty invalid box draws the variant's error shadow, one that is on doesn't",
    elements: {
      off: '#looks-off .box',
      invalid: '#looks-invalid .box',
      on: '#looks-invalid-on .box',
    },
    verify: ({ off, invalid, on }) =>
      (off.boxShadow !== 'none' &&
        invalid.boxShadow.includes('0px 0px 0px 3px') &&
        on.boxShadow === off.boxShadow) || // `checked` leaves it out, so it takes the idle one
      `shadows: off ${off.boxShadow}, invalid ${invalid.boxShadow}, on ${on.boxShadow}`,
  },
  {
    story: 'components-checkbox--states',
    forcedColors: true,
    name: 'Checkbox: under forced colors, on and "some chosen" fill the box and the mark shows',
    elements: { off: '#state-off .box', on: '#state-on .box', some: '#state-some .box' },
    verify: ({ off, on, some }) =>
      (on.background !== off.background &&
        some.background === on.background &&
        on.color !== on.background &&
        off.borderColor !== off.background) ||
      `off ${off.background}, border ${off.borderColor}; on ${on.background}, mark ${on.color}; ` +
        `some ${some.background}`,
  },
  {
    story: 'components-checkbox--combined-states',
    forcedColors: true,
    name: 'Checkbox: under forced colors, read-only and on has no fill, and disabled wins',
    elements: {
      invalid: '#combined-invalid .box',
      readonly: '#combined-invalid-readonly .box',
      all: '#combined-all .box',
      disabled: '#combined-disabled-on .box',
    },
    verify: ({ invalid, readonly, all, disabled }) =>
      (readonly.background === invalid.background &&
        readonly.color !== readonly.background &&
        all.borderColor === disabled.borderColor &&
        all.color === disabled.color &&
        all.color !== readonly.color) ||
      `read-only ${readonly.background}, mark ${readonly.color}; all ${all.borderColor}, ` +
        `${all.color} (disabled: ${disabled.borderColor}, ${disabled.color})`,
  },
  ...[
    { component: 'checkbox', part: '.box' },
    { component: 'switch', part: '.track' },
  ].map(({ component, part }) => ({
    story: `components-${component}--disabled`,
    forcedColors: true,
    name: `Disabled ${component}: under forced colors the system’s gray says it, not a fade`,
    elements: { off: `#disabled-off ${part}`, on: `#disabled-on ${part}` },
    verify: ({ off, on }) =>
      (off.opacity === 1 && on.opacity === 1) || `off ${off.opacity}, on ${on.opacity}`,
  })),
  ...[false, true].map((reducedMotion) => ({
    story: 'components-checkbox--motion',
    reducedMotion: reducedMotion,
    name: reducedMotion
      ? 'Checkbox: under reduced motion, an expressive mark never draws itself'
      : 'Checkbox: an expressive mark draws itself after a click',
    act: async (page) => {
      const input = page.locator('#storybook-root #motion-expressive .input');
      if (!(await input.isChecked())) {
        await input.click();
      }
      await page.waitForSelector('#motion-expressive.mark-changed .mark path');
    },
    elements: { path: '#motion-expressive .mark path' },
    verify: ({ path }) =>
      (reducedMotion
        ? path.animationName === 'none'
        : path.animationName.includes('kawai-checkbox-draw')) || `animation ${path.animationName}`,
  })),
  {
    story: 'components-checkbox--glass-strong',
    name: 'Checkbox: strong glass is the opaque tint with a solid border, the error border on top',
    elements: { off: '#strong-glass-off .box', invalid: '#strong-glass-invalid .box' },
    verify: ({ off, invalid }) =>
      (near(alphaOf(off.background) * 100, 90) &&
        alphaOf(off.borderColor) === 1 &&
        off.backdropFilter.includes('blur(12px)') &&
        invalid.backdropFilter === off.backdropFilter &&
        invalid.boxShadow === off.boxShadow &&
        invalid.borderColor !== off.borderColor) ||
      `tint ${off.background}, border ${off.borderColor}, blur ${off.backdropFilter}; invalid ` +
        `${invalid.borderColor}, ${invalid.backdropFilter}`,
  },
  ...[
    ['off', 1],
    ['disabled', 0],
    ['readonly', 0],
  ].map(([state, opacity]) => ({
    story: 'components-checkbox--glass',
    name:
      opacity === 1
        ? 'Looks: hovering a glass checkbox shows its hover layer'
        : `Looks: hovering a ${state} glass checkbox leaves its box as it is`,
    act: async (page) => {
      await page.hover(`#storybook-root #glass-${state} .input`, { force: true });
      await settleAnimations(page);
    },
    elements: { looks: `#glass-${state} .box > .looks` },
    verify: ({ looks }) =>
      looks.beforeOpacity === opacity || `hover layer at ${looks.beforeOpacity}`,
  })),
  {
    story: 'components-checkbox--mark',
    name: "Checkbox: an app's 1em icon fits the box",
    elements: { box: '#mark-icon .box', icon: '#mark-icon svg' },
    verify: ({ box, icon }) =>
      (near(icon.width, 16) && near(icon.left - box.left, box.right - icon.right)) ||
      `icon ${icon.width}px wide, ${icon.left} to ${icon.right}; box ${box.left} to ${box.right}`,
  },
  {
    story: 'components-checkbox--in-disabled-fieldset',
    name: 'Checkbox: in a disabled fieldset it looks disabled',
    elements: {
      label: '#fieldset-checkbox .label',
      box: '#fieldset-checkbox .box',
      disabledLabel: '#disabled-checkbox .label',
      disabledBox: '#disabled-checkbox .box',
    },
    verify: ({ label, box, disabledLabel, disabledBox }) =>
      (label.color === disabledLabel.color &&
        box.background === disabledBox.background &&
        box.borderColor === disabledBox.borderColor &&
        box.color === disabledBox.color) ||
      `label ${label.color} (disabled: ${disabledLabel.color}); box ${box.background} ` +
        `(${disabledBox.background}), mark ${box.color} (${disabledBox.color})`,
  },
  {
    story: 'components-switch--default',
    name: 'Switch: the track is a 24px pointer target',
    elements: { track: '.track' },
    verify: ({ track }) => track.height >= 24 - 0.5 || `track ${track.height}px tall`,
  },
  {
    story: 'components-switch--indicators',
    name: 'Switch: the thumb sits at the inline start when off and the inline end when on',
    elements: {
      offTrack: '#icons-off .track',
      offThumb: '#icons-off .thumb',
      onTrack: '#icons-on .track',
      onThumb: '#icons-on .thumb',
    },
    verify: ({ offTrack, offThumb, onTrack, onThumb }) =>
      (offThumb.left - offTrack.left < offTrack.right - offThumb.right &&
        onTrack.right - onThumb.right < onThumb.left - onTrack.left) ||
      `off: thumb ${offThumb.left - offTrack.left}px from the start; on: thumb ` +
        `${onTrack.right - onThumb.right}px from the end`,
  },
  {
    story: 'components-switch--right-to-left',
    name: 'Switch: in right-to-left text the thumb is on the left when on',
    elements: {
      offTrack: '#rtl-off .track',
      offThumb: '#rtl-off .thumb',
      onTrack: '#rtl-on .track',
      onThumb: '#rtl-on .thumb',
    },
    verify: ({ offTrack, offThumb, onTrack, onThumb }) =>
      (offTrack.right - offThumb.right < offThumb.left - offTrack.left &&
        onThumb.left - onTrack.left < onTrack.right - onThumb.right) ||
      `off: thumb ${offTrack.right - offThumb.right}px from the right; on: thumb ` +
        `${onThumb.left - onTrack.left}px from the left`,
  },
  {
    story: 'components-switch--indicators',
    name: 'Switch: the state text keeps the same width on and off, on one line',
    elements: { off: '#text-off .state', on: '#text-on .state' },
    verify: ({ off, on }) =>
      (near(off.width, on.width) && on.height < 1.5 * on.lineHeight) ||
      `off ${off.width}px, on ${on.width}px; ${on.height}px tall, line ${on.lineHeight}px`,
  },
  {
    story: 'components-switch--long-state-text',
    name: 'Switch: long state text is cut off inside the component',
    elements: { host: '#long-state', state: '#long-state .state', text: '#long-state .state-text' },
    verify: ({ host, state, text }) =>
      (state.right <= host.right + 0.5 && text.scrollWidth > text.clientWidth) ||
      `state ends at ${state.right}px, host at ${host.right}px; text ${text.scrollWidth}px in ` +
        `${text.clientWidth}px`,
  },
  {
    story: 'components-switch--read-only',
    name: 'Switch: read-only (locked) is a flat track with no outline, the same on or off',
    elements: {
      editable: '#editable-off .track',
      editableOn: '#editable-on .track',
      off: '#readonly-off .track',
      on: '#readonly-on .track',
      thumb: '#readonly-on .thumb',
    },
    verify: ({ editable, editableOn, off, on, thumb }) =>
      (on.background === off.background &&
        off.background !== editable.background &&
        on.background !== editableOn.background &&
        alphaOf(on.borderColor) === 0 &&
        thumb.background !== on.background) ||
      `editable ${editable.background}, on ${editableOn.background}; read-only off ` +
        `${off.background}, on ${on.background}, border ${on.borderColor}, thumb ` +
        thumb.background,
  },
  {
    story: 'components-switch--read-only-hollow',
    name: 'Switch: read-only (hollow) has a ring for a thumb, in the track’s outline color',
    elements: {
      offTrack: '#hollow-off .track',
      offThumb: '#hollow-off .thumb',
      onTrack: '#hollow-on .track',
      onThumb: '#hollow-on .thumb',
    },
    verify: ({ offTrack, offThumb, onTrack, onThumb }) =>
      (alphaOf(offTrack.background) === 1 &&
        alphaOf(offTrack.borderColor) === 1 &&
        offThumb.background === offTrack.background &&
        offThumb.borderColor === offTrack.borderColor &&
        onThumb.background === onTrack.background &&
        onThumb.borderColor === onTrack.borderColor &&
        onTrack.borderColor !== offTrack.borderColor) ||
      `off: thumb ${offThumb.background}, ring ${offThumb.borderColor} on ` +
        `${offTrack.background}; on: thumb ${onThumb.background}, ring ${onThumb.borderColor}, ` +
        `border ${onTrack.borderColor}`,
  },
  {
    story: 'components-switch--in-disabled-fieldset',
    name: 'Switch: in a disabled fieldset it looks disabled',
    elements: {
      label: '#fieldset-switch .label',
      track: '#fieldset-switch .track',
      thumb: '#fieldset-switch .thumb',
      disabledLabel: '#disabled-switch .label',
      disabledTrack: '#disabled-switch .track',
      disabledThumb: '#disabled-switch .thumb',
    },
    verify: ({ label, track, thumb, disabledLabel, disabledTrack, disabledThumb }) =>
      (label.color === disabledLabel.color &&
        track.background === disabledTrack.background &&
        track.borderColor === disabledTrack.borderColor &&
        thumb.background === disabledThumb.background) ||
      `label ${label.color} (disabled: ${disabledLabel.color}); track ${track.background} ` +
        `(${disabledTrack.background}); thumb ${thumb.background} (${disabledThumb.background})`,
  },
  {
    story: 'components-accordion--in-disabled-fieldset',
    name: 'Accordion: in a disabled fieldset the header looks disabled',
    elements: {
      header: '#fieldset-accordion button',
      disabledHeader: '#disabled-accordion button',
    },
    verify: ({ header, disabledHeader }) =>
      header.color === disabledHeader.color ||
      `header ${header.color} (disabled: ${disabledHeader.color})`,
  },
  {
    story: 'components-info-panel--truncation',
    name: 'Info panel: a long link and button truncate inside the panel',
    elements: {
      panel: 'kawai-info-panel',
      link: 'dd.links button',
      linkText: 'dd.links .content',
      button: 'p kawai-button button',
      buttonText: 'p kawai-button .content',
    },
    verify: ({ panel, link, linkText, button, buttonText }) =>
      (linkText.scrollWidth > linkText.clientWidth &&
        buttonText.scrollWidth > buttonText.clientWidth &&
        link.width <= panel.width + 0.5 &&
        button.width <= panel.width + 0.5) ||
      `panel ${panel.width}px; link ${link.width}px (text ${linkText.scrollWidth}/` +
        `${linkText.clientWidth}px); button ${button.width}px (text ${buttonText.scrollWidth}/` +
        `${buttonText.clientWidth}px)`,
  },
  {
    story: 'components-spinner--shapes',
    name: 'Spinner: the ghost covers the spinner box, under the arc (2.5rem)',
    elements: { host: '#ghost-comet', ghost: '#ghost-comet svg.ghost' },
    verify: ({ host, ghost: track }) =>
      (near(host.width, 40) &&
        near(host.height, 40) &&
        near(track.x, host.x) &&
        near(track.y, host.y) &&
        near(track.width, host.width) &&
        near(track.height, host.height)) ||
      `spinner ${host.width}×${host.height}px at ${host.x},${host.y}; ` +
        `ghost ${track.width}×${track.height}px at ${track.x},${track.y}`,
  },
  {
    story: 'components-spinner--shapes',
    name: 'Spinner: the dots and grid shapes fill the spinner box (2.5rem)',
    elements: { host: '#shape-dots', dots: '#shape-dots .dots', cells: '#shape-grid .cells' },
    verify: ({ host, dots, cells }) =>
      (near(host.width, 40) &&
        near(dots.x, host.x) &&
        near(dots.width, host.width) &&
        near(dots.height, host.height) &&
        near(cells.width, 40) &&
        near(cells.height, 40)) ||
      `spinner ${host.width}×${host.height}px; dots ${dots.width}×${dots.height}px at ` +
        `${dots.x}; cells ${cells.width}×${cells.height}px`,
  },
  {
    story: 'components-spinner--custom-component',
    name: "Spinner: an app component fills the spinner's box (2.5rem)",
    elements: { host: 'kawai-spinner', custom: 'kawai-sb-dots-spinner' },
    verify: ({ host, custom }) =>
      (near(host.width, 40) &&
        near(host.height, 40) &&
        near(custom.width, host.width) &&
        near(custom.height, host.height)) ||
      `spinner ${host.width}×${host.height}px, component ${custom.width}×${custom.height}px`,
  },
  {
    story: 'components-slider--default',
    name: 'Slider: the pointer area is at least 24px tall, the display a display gap from it',
    elements: { zone: '.zone', control: '.control', display: '.display' },
    verify: ({ zone, control, display }) =>
      (zone.height >= 24 && near(display.x - (control.x + control.width), 6)) ||
      `zone ${zone.height}px tall; display ${display.x - (control.x + control.width)}px after it`,
  },
  {
    story: 'components-slider--stable-readout',
    name: "Slider: the readout keeps the wider end's width, so tracks match at any value",
    elements: {
      low: '#readout-low .readout',
      high: '#readout-high .readout',
      lowRail: '#readout-low .rail',
      highRail: '#readout-high .rail',
    },
    verify: ({ low, high, lowRail, highRail }) =>
      (near(low.width, high.width) && near(lowRail.width, highRail.width)) ||
      `readouts ${low.width}px and ${high.width}px; rails ${lowRail.width}px and ${highRail.width}px`,
  },
  {
    story: 'components-slider--tick-steps',
    name: 'Slider: tick marks sit evenly, from the start of the track to its end',
    elements: {
      rail: '.rail',
      first: '.tick:nth-child(1)',
      second: '.tick:nth-child(2)',
      third: '.tick:nth-child(3)',
      last: '.tick:nth-child(9)',
    },
    verify: ({ rail, first, second, third, last }) => {
      const center = (tick) => tick.x + tick.width / 2;
      return (
        (near(center(first), rail.x) &&
          near(center(last), rail.x + rail.width) &&
          near(center(second) - center(first), center(third) - center(second))) ||
        `rail ${rail.x}–${rail.x + rail.width}px; ticks at ${center(first)}, ${center(second)}, ` +
          `${center(third)} … ${center(last)}px`
      );
    },
  },
  {
    story: 'components-slider--right-to-left',
    name: 'Slider: right to left, min is at the right and the handle counts from there',
    elements: {
      rail: '.rail',
      knob: '.knob',
      min: '.end-label-min',
      max: '.end-label-max',
    },
    verify: ({ rail, knob, min, max }) => {
      const from = (rail.x + rail.width - (knob.x + knob.width / 2)) / rail.width;
      return (
        (min.x > max.x && Math.abs(from - 0.4) < 0.01) ||
        `min label at ${min.x}px, max at ${max.x}px; handle ${from} of the way from the right`
      );
    },
  },
  {
    story: 'components-slider--vertical',
    name: 'Slider: vertical has min at the bottom, a 12rem track, the display at its side',
    elements: { zone: '.zone', rail: '.rail', knob: '.knob', display: '.display' },
    verify: ({ zone, rail, knob, display }) => {
      const from = (rail.bottom - (knob.y + knob.height / 2)) / rail.height;
      return (
        (near(rail.height, 192) &&
          Math.abs(from - 0.4) < 0.01 &&
          display.x >= zone.x + zone.width) ||
        `track ${rail.height}px; handle ${from} of the way up; display at ${display.x}px, ` +
          `column ends ${zone.x + zone.width}px`
      );
    },
  },
  {
    story: 'components-range-slider--default',
    name: 'Range slider: a 24px pointer area; the fill runs from one handle to the other',
    elements: {
      zone: '.zone',
      fill: '.fill',
      start: '.handle-start .knob',
      end: '.handle-end .knob',
    },
    verify: ({ zone, fill, start, end }) => {
      const center = (knob) => knob.x + knob.width / 2;
      return (
        (zone.height >= 24 &&
          near(fill.x, center(start)) &&
          near(fill.x + fill.width, center(end))) ||
        `zone ${zone.height}px; fill ${fill.x}–${fill.x + fill.width}px; handles at ` +
          `${center(start)} and ${center(end)}px`
      );
    },
  },
  {
    story: 'components-range-slider--right-to-left',
    name: 'Range slider: right to left, the start handle is the right one',
    elements: { rail: '.rail', start: '.handle-start .knob', end: '.handle-end .knob' },
    verify: ({ rail, start, end }) => {
      const from = (knob) => (rail.x + rail.width - (knob.x + knob.width / 2)) / rail.width;
      return (
        (Math.abs(from(start) - 0.2) < 0.01 && Math.abs(from(end) - 0.6) < 0.01) ||
        `start ${from(start)}, end ${from(end)} of the way from the right`
      );
    },
  },
  {
    story: 'components-range-slider--vertical',
    name: 'Range slider: vertical has the floor at the bottom and the fill between the handles',
    elements: {
      rail: '.rail',
      fill: '.fill',
      start: '.handle-start .knob',
      end: '.handle-end .knob',
    },
    verify: ({ rail, fill, start, end }) => {
      const up = (y) => (rail.bottom - y) / rail.height;
      const middle = (knob) => knob.y + knob.height / 2;
      return (
        (near(rail.height, 192) &&
          Math.abs(up(middle(start)) - 0.2) < 0.01 &&
          Math.abs(up(middle(end)) - 0.6) < 0.01 &&
          near(fill.bottom, middle(start)) &&
          near(fill.top, middle(end))) ||
        `track ${rail.height}px; handles ${up(middle(start))} and ${up(middle(end))} up; fill ` +
          `${fill.top}–${fill.bottom}px`
      );
    },
  },
  {
    story: 'components-slider--handle-shapes',
    name: 'Slider: a pointing handle ends at the line, inside the pointer area',
    elements: {
      zone: '#handle-triangle .zone',
      track: '#handle-triangle .track',
      knob: '#handle-triangle .knob',
    },
    verify: ({ zone, track, knob }) =>
      (near(knob.bottom, track.top) && knob.top >= zone.top - 0.5) ||
      `handle ${knob.top}–${knob.bottom}px, line from ${track.top}px, area from ${zone.top}px`,
  },
  {
    story: 'components-range-slider--handle-shapes',
    name: 'Range slider: a pointing handle ends at the line, inside the pointer area',
    elements: {
      zone: '#handle-triangle .zone',
      track: '#handle-triangle .track',
      knob: '#handle-triangle .handle-end .knob',
    },
    verify: ({ zone, track, knob }) =>
      (near(knob.bottom, track.top) && knob.top >= zone.top - 0.5) ||
      `handle ${knob.top}–${knob.bottom}px, line from ${track.top}px, area from ${zone.top}px`,
  },
  {
    story: 'components-slider--opposite-handle-with-ticks',
    name: 'Slider: an opposite handle starts under the line, above the tick labels',
    elements: { track: '.track', knob: '.knob', labels: '.tick-labels', zone: '.zone' },
    verify: ({ track, knob, labels, zone }) =>
      (near(knob.top, track.bottom) &&
        labels.top >= knob.bottom - 0.5 &&
        labels.bottom <= zone.bottom + 0.5) ||
      `line ends ${track.bottom}px, handle ${knob.top}–${knob.bottom}px, labels from ${labels.top}px`,
  },
  {
    story: 'components-slider--vertical-handle-shapes',
    name: "Slider: vertical, an opposite handle starts at the line's end side, inside the pointer area",
    elements: {
      track: '#vertical-triangle-opposite .track',
      knob: '#vertical-triangle-opposite .knob',
      zone: '#vertical-triangle-opposite .zone',
    },
    verify: ({ track, knob, zone }) =>
      (near(knob.x, track.x + track.width) && knob.x + knob.width <= zone.x + zone.width + 0.5) ||
      `line ends ${track.x + track.width}px, handle ${knob.x}–${knob.x + knob.width}px, area ends ${zone.x + zone.width}px`,
  },
  {
    story: 'components-range-slider--opposite-handle-with-ticks',
    name: 'Range slider: an opposite handle starts under the line, above the tick labels',
    elements: { track: '.track', knob: '.knob', labels: '.tick-labels', zone: '.zone' },
    verify: ({ track, knob, labels, zone }) =>
      (near(knob.top, track.bottom) &&
        labels.top >= knob.bottom - 0.5 &&
        labels.bottom <= zone.bottom + 0.5) ||
      `line ends ${track.bottom}px, handle ${knob.top}–${knob.bottom}px, labels from ${labels.top}px`,
  },
  {
    story: 'components-range-slider--vertical-handle-shapes',
    name: "Range slider: vertical, an opposite handle starts at the line's end side, inside the pointer area",
    elements: {
      track: '#vertical-triangle-opposite .track',
      knob: '#vertical-triangle-opposite .knob',
      zone: '#vertical-triangle-opposite .zone',
    },
    verify: ({ track, knob, zone }) =>
      (near(knob.x, track.x + track.width) && knob.x + knob.width <= zone.x + zone.width + 0.5) ||
      `line ends ${track.x + track.width}px, handle ${knob.x}–${knob.x + knob.width}px, area ends ${zone.x + zone.width}px`,
  },
  {
    story: 'components-slider--vertical-with-css-reset',
    name: "Slider: the vertical track is 12rem under an app's border-box reset too",
    elements: { rail: '.rail' },
    verify: ({ rail }) => near(rail.height, 192) || `track ${rail.height}px`,
  },
  ...['slider', 'range-slider'].flatMap((name) => [
    {
      story: `components-${name}--read-only`,
      name: `${name}: read-only (locked) is gray, its handle the fill’s color with no ring`,
      elements: { fill: '.fill', knob: '.knob' },
      verify: ({ fill, knob }) =>
        (fill.background === knob.background && knob.borderColor === knob.background) ||
        `fill ${fill.background}; handle ${knob.background}, ring ${knob.borderColor}`,
    },
    {
      story: `components-${name}--read-only-hollow`,
      name: `${name}: read-only (hollow) has no fill, its handle ringed in the usual color`,
      elements: { fill: '.fill', knob: '.knob', label: '.label' },
      verify: ({ fill, knob, label }) =>
        (fill.background === 'rgb(255, 255, 255)' &&
          knob.background === fill.background &&
          knob.borderColor !== knob.background &&
          knob.borderColor !== label.color) ||
        `fill ${fill.background}; handle ${knob.background}, ring ${knob.borderColor}`,
    },
  ]),
  {
    story: 'components-slider--read-only-ticks',
    name: 'Slider: read-only, a mark over the outlined fill stands out from it',
    elements: { fill: '.fill', tick: '.tick:nth-child(1).tick-reached' },
    verify: ({ fill, tick }) =>
      tick.background !== fill.background || `mark and fill are both ${fill.background}`,
  },
  {
    story: 'components-range-slider--vertical-with-css-reset',
    name: "Range slider: the vertical track is 12rem under an app's border-box reset too",
    elements: { rail: '.rail' },
    verify: ({ rail }) => near(rail.height, 192) || `track ${rail.height}px`,
  },
  {
    story: 'components-range-slider--read-only-ticks',
    name: 'Range slider: read-only, a mark over the outlined fill stands out from it',
    elements: { fill: '.fill', tick: '.tick:nth-child(5).tick-reached' },
    verify: ({ fill, tick }) =>
      tick.background !== fill.background || `mark and fill are both ${fill.background}`,
  },
  {
    story: 'components-progress-bar--states',
    name: 'Progress bar: the track keeps its length and place in every mode and status',
    elements: {
      empty: '#state-empty .track',
      unknown: '#state-unknown .track',
      active: '#state-active .track',
      success: '#state-success .track',
      error: '#state-error .track',
      emptyHost: '#state-empty',
      unknownHost: '#state-unknown',
      errorHost: '#state-error',
    },
    verify: ({ empty, emptyHost, unknownHost, errorHost, ...tracks }) => {
      const { unknown, active, success, error } = tracks;
      return (
        ([unknown, active, success, error].every((track) => near(track.width, empty.width)) &&
          near(unknownHost.height, emptyHost.height) &&
          near(errorHost.height, emptyHost.height)) ||
        `tracks ${[empty, unknown, active, success, error].map((track) => track.width).join(', ')}px; ` +
          `hosts ${emptyHost.height}, ${unknownHost.height}, ${errorHost.height}px tall`
      );
    },
  },
  {
    story: 'components-progress-bar--display-positions',
    name: 'Progress bar: the value text sits beside, above or below the bar; a status never moves it',
    elements: {
      endTrack: '#display-end .track',
      endText: '#display-end .display-value',
      topTrack: '#display-top .track',
      topText: '#display-top .display-value',
      bottomTrack: '#display-bottom .track',
      bottomText: '#display-bottom .display-value',
      none: '#display-none .track',
      noneError: '#display-none-error .track',
    },
    verify: ({ endTrack, endText, topTrack, topText, bottomTrack, bottomText, none, noneError }) =>
      (endText.x >= endTrack.right &&
        topText.bottom <= topTrack.top &&
        near(topText.right, topTrack.right) &&
        bottomText.top >= bottomTrack.bottom &&
        near((bottomText.x + bottomText.right) / 2, (bottomTrack.x + bottomTrack.right) / 2) &&
        near(none.width, noneError.width)) ||
      `end text at ${endText.x}px, track ends ${endTrack.right}px; top text ends ` +
        `${topText.bottom}px, track from ${topTrack.top}px; bottom text from ${bottomText.top}px, ` +
        `track ends ${bottomTrack.bottom}px; tracks without a value ${none.width}, ${noneError.width}px`,
  },
  {
    story: 'components-progress-bar--unequal-segments',
    name: 'Progress bar: segment gaps sit at the values; the fill runs through them to 58 %',
    elements: {
      track: '.track',
      first: '.segment:nth-child(1)',
      second: '.segment:nth-child(2)',
      third: '.segment:nth-child(3)',
      last: '.segment:nth-child(4)',
      firstFill: '.segment:nth-child(1) .fill',
      fill: '.segment:nth-child(3) .fill',
    },
    verify: ({ track, first, second, third, last, firstFill, fill }) => {
      const at = (x) => (x - track.x) / track.width;
      const gaps = [
        [first, second],
        [second, third],
        [third, last],
      ].map(([before, after]) => at((before.right + after.x) / 2));
      return (
        (near(first.x, track.x) &&
          near(last.right, track.right) &&
          near(second.x - first.right, 4) &&
          [0.1, 0.4, 0.7].every((value, index) => Math.abs(gaps[index] - value) < 0.005) &&
          [firstFill, fill].every(
            (each) => near(each.x, track.x) && Math.abs(at(each.right) - 0.58) < 0.005,
          )) ||
        `gaps at ${gaps.join(', ')}; gap ${second.x - first.right}px; fill ${at(fill.x)}–${at(fill.right)}`
      );
    },
  },
  {
    story: 'components-progress-bar--checkpoints',
    name: 'Progress bar: checkpoints are centred on their values, with a 24px pointer target',
    elements: {
      track: '.track',
      rail: '.rail',
      first: '.checkpoint:nth-of-type(1)',
      second: '.checkpoint:nth-of-type(2)',
      third: '.checkpoint:nth-of-type(3)',
    },
    verify: ({ track, rail, first, second, third }) => {
      const points = [first, second, third];
      const ats = points.map((point) => (point.x + point.width / 2 - track.x) / track.width);
      return (
        ([0.1, 0.4, 0.7].every((value, index) => Math.abs(ats[index] - value) < 0.005) &&
          points.every(
            (point) =>
              point.width >= 24 &&
              point.height >= 24 &&
              near(point.y + point.height / 2, track.y + track.height / 2),
          ) &&
          rail.height >= 24) ||
        `checkpoints at ${ats.join(', ')}; target ${first.width}×${first.height}px; rail ${rail.height}px`
      );
    },
  },
  {
    story: 'components-progress-bar--checkpoints-on-segments',
    name: 'Progress bar: the track opens around a checkpoint where segments meet, by its gap token',
    elements: {
      gapBefore: '#on-gap .segment:nth-child(1)',
      gapAfter: '#on-gap .segment:nth-child(2)',
      gapPoint: '#on-gap .checkpoint:nth-of-type(1) .point',
      wideBefore: '#on-wide .segment:nth-child(1)',
      widePoint: '#on-wide .checkpoint:nth-of-type(1) .point',
      overlayBefore: '#on-overlay .segment:nth-child(1)',
      overlayAfter: '#on-overlay .segment:nth-child(2)',
      track: '#on-gap .track',
      fill: '#on-gap .segment:nth-child(3) .fill',
    },
    verify: (measured) => {
      const { gapBefore, gapAfter, gapPoint, wideBefore, widePoint } = measured;
      const { overlayBefore, overlayAfter, track, fill } = measured;
      const before = gapPoint.x - gapBefore.right;
      const after = gapAfter.x - gapPoint.right;
      const wide = widePoint.x - wideBefore.right;
      const overlay = overlayAfter.x - overlayBefore.right;
      const filled = (fill.right - track.x) / track.width;
      return (
        (near(before, 4) &&
          near(after, 4) &&
          near(wide, 10) &&
          near(overlay, 4) &&
          Math.abs(filled - 0.58) < 0.005) ||
        `gap ${before}px before, ${after}px after; with the token ${wide}px; overlay segments ` +
          `${overlay}px apart; filled ${filled}`
      );
    },
  },
  {
    story: 'components-progress-bar--checkpoints-at-the-ends',
    name: 'Progress bar: checkpoints at min and max stay inside the bar, on the ends of the track',
    elements: {
      plain: '#ends-plain',
      plainTrack: '#ends-plain .track',
      plainFirst: '#ends-plain .checkpoint:nth-of-type(1)',
      plainLast: '#ends-plain .checkpoint:nth-of-type(3)',
      plainText: '#ends-plain .display',
      number: '#ends-number',
      numberFirst: '#ends-number .checkpoint:nth-of-type(1) .point',
      numberLast: '#ends-number .checkpoint:nth-of-type(3) .point',
    },
    verify: (measured) => {
      const { plain, plainTrack, plainFirst, plainLast, plainText } = measured;
      const { number, numberFirst, numberLast } = measured;
      // The focus ring: 2px, 2px away from the point.
      const ring = 4;
      return (
        (near(plainFirst.x, plain.x) &&
          near(plainFirst.x + plainFirst.width / 2, plainTrack.x) &&
          near(plainLast.x + plainLast.width / 2, plainTrack.right) &&
          plainLast.right <= plainText.x &&
          near(numberFirst.x - ring, number.x) &&
          near(numberLast.right + ring, number.right)) ||
        `plain ${plain.x}px: checkpoints ${plainFirst.x}–${plainLast.right}px, track ` +
          `${plainTrack.x}–${plainTrack.right}px, text from ${plainText.x}px; number ` +
          `${number.x}–${number.right}px: points ${numberFirst.x}–${numberLast.right}px`
      );
    },
  },
  {
    story: 'components-progress-bar--many-segments',
    name: 'Progress bar: segments shorter than their gaps stay visible (2px)',
    elements: { segment: '.segment:nth-child(50)' },
    verify: ({ segment }) => near(segment.width, 2) || `segment is ${segment.width}px wide`,
  },
  {
    story: 'components-progress-bar--long-value-text',
    name: 'Progress bar: a value text wider than the component is cut off inside it',
    elements: { host: '#long-value', text: '#long-value .display-value .display-text' },
    verify: ({ host, text }) =>
      (near(text.x, host.x) && near(text.right, host.right)) ||
      `text ${text.x}–${text.right}px, component ${host.x}–${host.right}px`,
  },
  {
    story: 'components-progress-bar--right-to-left',
    name: 'Progress bar: right to left, the fill and checkpoints count from the right',
    elements: {
      track: '#rtl-known .track',
      fill: '#rtl-known .segment:nth-child(2) .fill',
      point: '#rtl-known .checkpoint:nth-of-type(1)',
    },
    verify: ({ track, fill, point }) => {
      const from = (track.right - (point.x + point.width / 2)) / track.width;
      return (
        (near(fill.right, track.right) &&
          Math.abs(fill.width / track.width - 0.4) < 0.005 &&
          Math.abs(from - 0.1) < 0.005) ||
        `fill ${fill.x}–${fill.right}px, track ${track.x}–${track.right}px; checkpoint ${from} from the right`
      );
    },
  },
  {
    story: 'components-text-field--error-moves-nothing',
    name: 'Text field: an error in the border moves nothing',
    elements: { without: '#without-error', withError: '#with-error' },
    verify: ({ without, withError }) =>
      near(without.height, withError.height) ||
      `without an error ${without.height}px, with one ${withError.height}px`,
  },
  {
    story: 'components-text-field--long-error',
    name: 'Text field: a long error in the border is cut off before the counter and the corner',
    elements: { error: '.message-text', counter: '.counter', box: '.frame' },
    verify: ({ error, counter, box }) =>
      (error.scrollWidth > error.clientWidth &&
        error.right < counter.left &&
        counter.right < box.right) ||
      `error ${error.scrollWidth}px in ${error.clientWidth}px ends at ${error.right}; ` +
        `counter ${counter.left}–${counter.right}; box ends at ${box.right}`,
  },
  {
    story: 'components-text-field--long-label-in-border',
    name: 'Text field: a long label in the border is cut off before the corner, on its line',
    elements: { label: '.label', box: '.frame' },
    verify: ({ label, box }) =>
      (label.scrollWidth > label.clientWidth &&
        label.right < box.right &&
        Math.abs((label.top + label.bottom) / 2 - box.top) <= 1) ||
      `label ${label.scrollWidth}px in ${label.clientWidth}px, ${label.top}–${label.bottom}; ` +
        `box starts at ${box.top}`,
  },
  {
    story: 'components-text-field--growing-heights',
    name: 'Text field: one line is as tall growing as scrolling',
    elements: { scroll: '#one-scroll .frame', grow: '#one-grow .frame' },
    verify: ({ scroll, grow }) =>
      near(scroll.height, grow.height) || `scrolls ${scroll.height}px, grows ${grow.height}px`,
  },
  {
    story: 'components-text-field--growing-heights',
    name: 'Text field: grows with the text, or to maxLines (3) and then scrolls',
    elements: {
      max: '#max-lines .native',
      below: '#below-max .native',
      free: '#no-limit .native',
    },
    verify: ({ max, below, free }) =>
      (near(max.height, 3 * max.lineHeight) &&
        max.scrollHeight > max.clientHeight &&
        below.height > max.height &&
        below.scrollHeight <= below.clientHeight &&
        free.height > max.height &&
        free.scrollHeight <= free.clientHeight) ||
      `maxLines ${max.height}px (text ${max.scrollHeight}px, line ${max.lineHeight}px); ` +
        `below maxLines ${below.height}px (text ${below.scrollHeight}px); ` +
        `no limit ${free.height}px (text ${free.scrollHeight}px)`,
  },
  {
    story: 'components-text-field--growing-in-styled-text',
    name: "Text field: the page's text styles don't change the height of a growing field",
    elements: { plain: '#plain-text .native', styled: '#styled-text .native' },
    verify: ({ plain, styled }) =>
      (plain.height > plain.lineHeight &&
        near(plain.height, styled.height) &&
        styled.scrollHeight <= styled.clientHeight) ||
      `plain ${plain.height}px, styled ${styled.height}px (text ${styled.scrollHeight}px)`,
  },
  {
    story: 'components-text-field--long-text-grows',
    name: 'Text field: the prefix and the clear button are level with the first line',
    elements: { prefix: '#grow-prefix', clear: '.clear', native: '.native' },
    verify: ({ prefix, clear, native }) => {
      const line = native.top + native.lineHeight / 2;
      const middle = (each) => (each.top + each.bottom) / 2;
      return (
        (native.height > 2 * native.lineHeight &&
          Math.abs(middle(prefix) - line) <= 1 &&
          Math.abs(middle(clear) - line) <= 1) ||
        `first line at ${line}, prefix at ${middle(prefix)}, clear at ${middle(clear)}`
      );
    },
  },
  {
    story: 'components-text-field--long-text-scrolls',
    name: 'Text field: text that goes on out of view fades at that side only',
    elements: { native: '.native' },
    verify: ({ native }) =>
      (native.scrollWidth > native.clientWidth &&
        / 0px,/.test(native.maskImage) &&
        /calc\(100% - [1-9][\d.]*px\)/.test(native.maskImage)) ||
      `text ${native.scrollWidth}px in ${native.clientWidth}px, mask ${native.maskImage}`,
  },
  {
    story: 'components-text-field--counter',
    name: 'Text field: text that fits has no fade',
    elements: { native: '.native' },
    verify: ({ native }) => native.maskImage === 'none' || `mask ${native.maskImage}`,
  },
  {
    story: 'components-text-field--label-at-start',
    name: 'Text field: a start label is level with the first line, messages in the box column',
    elements: { label: '.label', native: '.native', hint: '.below', box: '.frame' },
    verify: ({ label, native, hint, box }) =>
      (near(label.width, 96) &&
        Math.abs(label.textMiddle - (native.top + native.lineHeight / 2)) <= 1.5 &&
        near(hint.left, box.left)) ||
      `label ${label.width}px at ${label.textMiddle}, first line at ` +
        `${native.top + native.lineHeight / 2}; hint at ${hint.left}, box at ${box.left}`,
  },
  {
    story: 'components-text-field--in-disabled-fieldset',
    name: 'Text field: in a disabled fieldset it looks disabled',
    elements: { fieldset: '#fieldset-field .native', disabled: '#disabled-field .native' },
    verify: ({ fieldset, disabled }) =>
      fieldset.color === disabled.color || `${fieldset.color}, disabled: ${disabled.color}`,
  },
  {
    story: 'components-breadcrumbs--default',
    name: 'Breadcrumbs: a scrolling path starts at its current crumb and fades only the start',
    elements: { row: '#row', list: 'ol', first: '.crumb', current: '.current' },
    verify: ({ row, list, first, current }) =>
      (near(current.right, row.right) &&
        first.right < row.left &&
        /\) 24px, rgb\(0, 0, 0\) 100%,/.test(list.maskImage)) ||
      `row ${row.left}-${row.right}, first ends at ${first.right}, current at ${current.right}, ` +
        `mask ${list.maskImage}`,
  },
  {
    story: 'components-breadcrumbs--short',
    name: 'Breadcrumbs: a path that fits has no fade, and short crumbs are 24px targets',
    elements: { row: '#row', host: 'kawai-breadcrumbs', list: 'ol', first: '.control' },
    verify: ({ row, host, list, first }) =>
      (list.maskImage === 'none' &&
        first.width >= 24 &&
        near(first.height, 24) &&
        near(row.height, 24) &&
        near(host.left, first.left)) ||
      `mask ${list.maskImage}, first ${first.width}x${first.height} at ${first.left}, row ` +
        `${row.height}px high at ${host.left}`,
  },
  {
    story: 'components-breadcrumbs--short-in-toolbar',
    name: 'Breadcrumbs: a scrolling path that fits cuts nothing off, however short its current crumb',
    elements: {
      chapter: '#toolbar-chapter .text',
      chapterSeparator: '#toolbar-chapter .separator',
      chapterCurrent: '#toolbar-chapter .current',
      tileSeparator: '#toolbar-tile .separator',
      tileCurrent: '#toolbar-tile .current',
    },
    verify: ({ chapter, chapterSeparator, chapterCurrent, tileSeparator, tileCurrent }) =>
      (chapter.scrollWidth <= chapter.clientWidth &&
        chapterSeparator.right <= chapterCurrent.left &&
        tileSeparator.right <= tileCurrent.left) ||
      `text ${chapter.scrollWidth}px in ${chapter.clientWidth}px; separators end at ` +
        `${chapterSeparator.right} and ${tileSeparator.right}, current crumbs start at ` +
        `${chapterCurrent.left} and ${tileCurrent.left}`,
  },
  {
    story: 'components-breadcrumbs--expand',
    name: 'Breadcrumbs: expand keeps the first, the `…` and the nearest parents on one line',
    elements: {
      row: '#row',
      first: '.crumb:first-child',
      more: '.more',
      shown: '.crumb:not(.hidden, :first-child)',
      current: '.current',
      text: '.current .text',
    },
    verify: ({ row, first, more, shown, current, text }) =>
      (more.left >= first.right &&
        shown.left > more.right &&
        shown.left < current.left &&
        current.right <= row.right + 0.5 &&
        text.scrollWidth <= text.clientWidth &&
        near(row.height, 24)) ||
      `row ${row.left}-${row.right}, ${row.height}px high; first ends at ${first.right}, … at ` +
        `${more.left}, next ${shown.left}, current ${current.left}-${current.right}`,
  },
  {
    story: 'components-breadcrumbs--expand-at-the-edge',
    name: 'Breadcrumbs: expand collapses a pixel short of fitting, not before, and asks for no more',
    elements: {
      fits: '#edge-fits li:not(.crumb).hidden',
      narrow: '#edge-narrow .crumb.hidden',
      fitsRow: '#edge-fits ol',
      narrowRow: '#edge-narrow ol',
      flexHost: '#edge-flex',
      flexMore: '#edge-flex li:not(.crumb):not(.hidden)',
    },
    verify: ({ fitsRow, narrowRow, flexHost }) =>
      (near(flexHost.width, 160) && Math.abs(fitsRow.width - 1 - narrowRow.width) < 0.1) ||
      `in a 160px toolbar it is ${flexHost.width}px wide; the path is ${fitsRow.width}px, and ` +
        `${narrowRow.width}px in a row 1px narrower`,
  },
  {
    story: 'components-breadcrumbs--expand-long-crumbs',
    name: 'Breadcrumbs: expand cuts off crumbs too long even when collapsed',
    elements: {
      row: '#row',
      list: 'ol',
      separator: '.separator',
      more: '.more',
      current: '.current',
      text: '.current .text',
    },
    verify: ({ row, list, separator, more, current, text }) =>
      (separator.right <= more.left &&
        list.scrollWidth <= list.clientWidth &&
        current.right <= row.right + 0.5 &&
        text.scrollWidth > text.clientWidth) ||
      `separator ends at ${separator.right}, … at ${more.left}; row ends at ${row.right}, ` +
        `current at ${current.right}, text ${text.scrollWidth}px in ${text.clientWidth}px`,
  },
  {
    story: 'components-breadcrumbs--expand-one-long-crumb',
    name: 'Breadcrumbs: expand cuts off the long crumb, not the short one beside it',
    elements: {
      row: '#row',
      first: '#long-first .crumb:first-child .text',
      firstShort: '#long-first .current .text',
      firstCurrent: '#long-first .current',
      current: '#long-current .current .text',
      currentShort: '#long-current .crumb:first-child .text',
      two: '#long-two .crumb:first-child .text',
      twoShort: '#long-two .current .text',
      twoCurrent: '#long-two .current',
    },
    verify: ({ row, firstCurrent, twoCurrent, ...texts }) => {
      const cut = Object.keys(texts).filter(
        (name) => texts[name].scrollWidth > texts[name].clientWidth,
      );
      return (
        (cut.join() === 'first,current,two' &&
          near(firstCurrent.right, row.right) &&
          near(twoCurrent.right, row.right)) ||
        `cut off: ${cut.join(', ')}; row ends at ${row.right}, current crumbs at ` +
          `${firstCurrent.right} and ${twoCurrent.right}`
      );
    },
  },
  ...[
    ['long-crumb', 'scroll'],
    ['long-crumb-wrap', 'wrap'],
    ['long-current-alone', 'alone'],
  ].map(([story, name]) => ({
    story: `components-breadcrumbs--${story}`,
    name: `Breadcrumbs: a long crumb is cut off within its row (${name})`,
    elements: { row: '#row', crumb: '.crumb:last-child', text: '.current .text' },
    verify: ({ row, crumb, text }) =>
      (crumb.left >= row.left - 0.5 &&
        crumb.right <= row.right + 0.5 &&
        text.scrollWidth > text.clientWidth) ||
      `row ${row.left}-${row.right}, crumb ${crumb.left}-${crumb.right}, text ` +
        `${text.scrollWidth}px in ${text.clientWidth}px`,
  })),
  {
    story: 'components-breadcrumbs--right-to-left',
    name: 'Breadcrumbs: right to left, a path runs to the left and stops at its current crumb',
    elements: {
      row: '#row',
      scrolled: '#rtl-scroll .current',
      first: '#rtl-expand .crumb',
      more: '#rtl-expand .more',
      current: '#rtl-expand .current',
    },
    verify: ({ row, scrolled, first, more, current }) =>
      (near(scrolled.left, row.left) &&
        near(first.right, row.right) &&
        more.right <= first.left &&
        current.right < more.left) ||
      `row ${row.left}-${row.right}, scrolled current at ${scrolled.left}; first ${first.right}, ` +
        `… ${more.right}, current ${current.right}`,
  },
  ...LABELLED_CONTROLS.map(([story, title, host, control]) => ({
    story: `components-${story}--hidden-label`,
    name: `${title}: a hidden label leaves no gap`,
    elements: { host: host, control: control, label: '.label' },
    verify: ({ host, control, label }) =>
      (near(host.height, control.height) && near(host.top, control.top) && label.width <= 1) ||
      `host ${host.height}px at ${host.top}, control ${control.height}px at ${control.top}, ` +
        `label ${label.width}px wide`,
  })),
  ...LABELLED_CONTROLS.map(([story, title, host, control]) => ({
    story: `components-${story}--label-at-start`,
    dir: 'rtl',
    name: `${title}: right to left, a label at the start sits on the right of the control`,
    elements: { host: host, control: control, label: '.label' },
    verify: ({ host, control, label }) =>
      (label.left >= control.right - 0.5 && near(label.right, host.right)) ||
      `host ${host.left}-${host.right}, label ${label.left}-${label.right}, ` +
        `control ${control.left}-${control.right}`,
  })),
  {
    story: 'components-segmented-control--default',
    dir: 'rtl',
    name: 'Segmented control: right to left, the first option is the rightmost',
    elements: {
      first: '.options button:first-of-type',
      second: '.options button:nth-of-type(2)',
      options: '.options',
    },
    verify: ({ first, second, options }) =>
      // Inside the group's border: the first option ends nearer its right edge than its left.
      (second.right <= first.left + 0.5 &&
        options.right - first.right < first.left - options.left) ||
      `options ${options.left}-${options.right}, first ${first.left}-${first.right}, ` +
        `second ${second.left}-${second.right}`,
  },
  ...['ltr', 'rtl'].map((dir) => ({
    story: 'components-segmented-control--motion',
    dir: dir,
    name: `Segmented control: the expressive highlight covers the checked option, in a row and a column (${dir})`,
    elements: {
      row: '#motion-expressive .highlight',
      rowChecked: '#motion-expressive :is([aria-pressed="true"], [aria-checked="true"]) span',
      column: '#motion-column .highlight',
      columnChecked: '#motion-column :is([aria-pressed="true"], [aria-checked="true"]) span',
    },
    verify: ({ row, rowChecked, column, columnChecked }) =>
      [
        [row, rowChecked],
        [column, columnChecked],
      ].every(
        ([highlight, checked]) =>
          near(highlight.left, checked.left) &&
          near(highlight.right, checked.right) &&
          near(highlight.top, checked.top) &&
          near(highlight.bottom, checked.bottom) &&
          // The checked option's own background gives way to the highlight under it.
          checked.background === 'rgba(0, 0, 0, 0)',
      ) ||
      `row ${row.left}-${row.right} over ${rowChecked.left}-${rowChecked.right}, column ` +
        `${column.top}-${column.bottom} over ${columnChecked.top}-${columnChecked.bottom}, ` +
        `checked background ${rowChecked.background}`,
  })),
  {
    story: 'components-number-stepper--default',
    dir: 'rtl',
    name: 'Number stepper: right to left, − is on the right and + on the left',
    elements: {
      decrease: '.stepper button:first-of-type',
      increase: '.stepper button:last-of-type',
    },
    verify: ({ decrease, increase }) =>
      increase.right <= decrease.left + 0.5 ||
      `− ${decrease.left}-${decrease.right}, + ${increase.left}-${increase.right}`,
  },
  {
    story: 'components-number-stepper--default',
    name: 'Number stepper: the + button is rounded at its outer corners like the box',
    elements: { box: '.stepper', increase: '.stepper button:last-of-type' },
    verify: ({ box, increase }) =>
      (parseFloat(box.radius) > 0 &&
        increase.startEndRadius === box.radius &&
        increase.endEndRadius === box.radius) ||
      `box ${box.radius}, + ${increase.startEndRadius} and ${increase.endEndRadius}`,
  },
  {
    story: 'components-button--default',
    name: 'Looks: a variant with none (the default primary-hollow button) has no blur or shadow',
    elements: { button: 'button', looks: 'button .looks' },
    verify: ({ button, looks }) =>
      (button.backdropFilter === 'none' &&
        button.boxShadow === 'none' &&
        looks.afterBackgroundImage === 'none') ||
      `blur ${button.backdropFilter}, shadow ${button.boxShadow}, gradient border ` +
        looks.afterBackgroundImage,
  },
  {
    story: 'foundations-custom-looks--default',
    name: 'Looks: a gradient border is drawn on the layer, the face and its border see-through',
    elements: {
      button: '#gradient-border-button button',
      looks: '#gradient-border-button button > .looks',
    },
    verify: ({ button, looks }) =>
      (button.background === 'rgba(0, 0, 0, 0)' &&
        button.borderColor === 'rgba(0, 0, 0, 0)' &&
        looks.afterBackgroundImage.startsWith('linear-gradient(') &&
        near(looks.width, button.width) &&
        near(looks.height, button.height)) ||
      `face ${button.background}, border ${button.borderColor}; layer ` +
        `${looks.width}x${looks.height}px over ${button.width}x${button.height}px, ` +
        looks.afterBackgroundImage,
  },
  {
    story: 'foundations-custom-looks--default',
    forcedColors: true,
    name: 'Looks: forced colors show glass opaque with no blur or shadow, gradient borders real',
    elements: {
      glass: '#glass-button button',
      glassLooks: '#glass-button button > .looks',
      gradient: '#gradient-border-button button',
    },
    verify: ({ glass, glassLooks, gradient }) =>
      (glass.backdropFilter === 'none' &&
        glass.boxShadow === 'none' &&
        alphaOf(glass.background) === 1 &&
        glassLooks.display === 'none' &&
        gradient.borderColor !== 'rgba(0, 0, 0, 0)' &&
        gradient.borderInlineStartWidth > 0) ||
      `glass ${glass.background}, blur ${glass.backdropFilter}, shadow ${glass.boxShadow}, ` +
        `layer ${glassLooks.display}; gradient border ${gradient.borderColor} ` +
        `${gradient.borderInlineStartWidth}px`,
  },
  ...['locked-readonly', 'locked-disabled'].map((id) => ({
    story: 'foundations-read-only-and-disabled--default',
    name: `Locked: no field of #${id} has an outline, and all have one fill`,
    elements: {
      text: `#${id} kawai-text-field .box`,
      line: `#${id} kawai-text-field .line`,
      select: `#${id} kawai-select .box`,
      selectLine: `#${id} kawai-select .line`,
      stepper: `#${id} .stepper`,
      stepperInput: `#${id} .stepper input`,
      track: `#${id} kawai-slider .track`,
      box: `#${id} kawai-checkbox .box`,
    },
    verify: ({ text, line, select, selectLine, stepper, stepperInput, track, box }) =>
      (alphaOf(line.borderColor) === 0 &&
        alphaOf(selectLine.borderColor) === 0 &&
        alphaOf(stepperInput.borderColor) === 0 &&
        text.background === select.background &&
        select.background === stepper.background &&
        alphaOf(stepper.background) === 1 &&
        track.background === box.background) ||
      `borders ${line.borderColor}, ${selectLine.borderColor}, ${stepperInput.borderColor}; ` +
        `fills ${text.background}, ${select.background}, ${stepper.background}; small parts ` +
        `${track.background}, ${box.background}`,
  })),
  {
    story: 'foundations-read-only-and-disabled--disabled-style',
    name: 'Disabled: `control` fades the control and not its label, `all` both',
    elements: {
      box: '#disabled-control kawai-checkbox .box',
      label: '#disabled-control kawai-checkbox .label',
      text: '#disabled-control kawai-text-field .text',
      fieldLabel: '#disabled-control kawai-text-field .label',
      allBox: '#disabled-all kawai-checkbox .box',
      allLabel: '#disabled-all kawai-checkbox .label',
      allFieldLabel: '#disabled-all kawai-text-field .label',
    },
    verify: ({ box, label, text, fieldLabel, allBox, allLabel, allFieldLabel }) =>
      ([box, text, allBox, allLabel, allFieldLabel].every(({ opacity }) => opacity < 1) &&
        label.opacity === 1 &&
        fieldLabel.opacity === 1) ||
      `control: box ${box.opacity}, text ${text.opacity}, labels ${label.opacity}, ` +
        `${fieldLabel.opacity}; all: box ${allBox.opacity}, labels ${allLabel.opacity}, ` +
        `${allFieldLabel.opacity}`,
  },
  ...[false, true].map((moreContrast) => ({
    story: 'foundations-looks--default',
    moreContrast: moreContrast,
    name: `Looks: raised has shadows and ${moreContrast ? 'clear lines under strong contrast' : 'no lines, but an error keeps its own'}`,
    elements: {
      frame: '#look-raised kawai-text-field .frame',
      line: '#look-raised kawai-text-field .line',
      invalid: '#look-raised kawai-text-field:nth-of-type(2) .line',
      hint: '#look-raised kawai-text-field .message',
      stepper: '#look-raised .stepper',
      count: '#look-raised .stepper input',
      box: '#look-raised kawai-checkbox:nth-of-type(2) .box',
      tray: '#look-raised kawai-segmented-control .options',
      hollow: '#look-raised kawai-button:nth-of-type(2) button',
      text: '#look-raised kawai-button:nth-of-type(3) button',
      locked: '#look-raised kawai-text-field.readonly .frame',
    },
    verify: ({ frame, line, invalid, hint, stepper, count, box, tray, hollow, text, locked }) => {
      const lines = [line, count, box, tray, hollow].map(({ borderColor }) => alphaOf(borderColor));
      return (
        (lines.every((alpha) => alpha === (moreContrast ? 1 : 0)) &&
          alphaOf(invalid.borderColor) === 1 &&
          [frame, stepper, box, tray, hollow, hint].every(
            ({ boxShadow }) => boxShadow !== 'none',
          ) &&
          hint.background === 'rgb(255, 255, 255)' &&
          text.boxShadow === 'none' &&
          locked.boxShadow === 'none') ||
        `line alphas ${lines.join(', ')}; error ${invalid.borderColor}; shadows: field ` +
          `${frame.boxShadow}, hint ${hint.boxShadow} on ${hint.background}, text button ` +
          `${text.boxShadow}, read-only ${locked.boxShadow}`
      );
    },
  })),
  {
    story: 'components-checkbox--read-only-hollow',
    name: 'Checkbox: a raised read-only (hollow) box, whose fill is a gradient, still shows its color',
    elements: {
      off: '#hollow-raised-off .box',
      on: '#hollow-raised-on .box',
      plain: '#hollow-on .box',
    },
    verify: ({ off, on, plain }) =>
      (on.borderColor === plain.borderColor &&
        on.color === plain.borderColor &&
        alphaOf(off.borderColor) === 1 &&
        off.borderStyle === 'dashed') ||
      `on ${on.borderColor}, mark ${on.color}, in plain ${plain.borderColor}; off ` +
        `${off.borderStyle} ${off.borderColor}`,
  },
  {
    story: 'foundations-looks--default',
    moreContrast: true,
    name: 'Looks: under strong contrast the accordion has a clear line in every look',
    elements: {
      plain: '#look-plain kawai-accordion',
      raised: '#look-raised kawai-accordion',
      glass: '#look-glass kawai-accordion',
    },
    verify: (looks) =>
      Object.values(looks).every(({ borderColor }) => alphaOf(borderColor) === 1) ||
      Object.entries(looks)
        .map(([look, { borderColor }]) => `${look} ${borderColor}`)
        .join('; '),
  },
  {
    story: 'components-accordion--raised',
    name: 'Accordion: a separated body is not clipped to its box once open, so its shadow shows',
    elements: { clip: 'kawai-accordion.separated .clip' },
    // Without `clip-path`: under one, the glass body would have nothing to blur.
    verify: ({ clip }) =>
      (clip.overflowClipMargin === '24px' && clip.clipPath === 'none') ||
      `margin ${clip.overflowClipMargin}, clip-path ${clip.clipPath}`,
  },
  {
    story: 'components-button--glass-variants',
    name: 'Button: glass keeps each variant’s color, and an outlined one only in its line',
    elements: {
      primary: '#glass-primary button',
      danger: '#glass-danger button',
      hollow: '#glass-primary-hollow button',
      dangerHollow: '#glass-danger-hollow button',
      secondary: '#glass-secondary button',
      disabled: '#glass-disabled button',
    },
    verify: ({ primary, danger, hollow, dangerHollow, secondary, disabled }) =>
      (new Set([primary.background, danger.background, secondary.background]).size === 3 &&
        [primary, danger, secondary].every(({ background }) => alphaOf(background) === 0.82) &&
        hollow.color === dangerHollow.color &&
        hollow.borderColor !== dangerHollow.borderColor &&
        hollow.backdropFilter !== 'none' &&
        disabled.boxShadow === 'none') ||
      `primary ${primary.background}, danger ${danger.background}, secondary ` +
        `${secondary.background}; outlined text ${hollow.color} and ${dangerHollow.color}, lines ` +
        `${hollow.borderColor} and ${dangerHollow.borderColor}; disabled ${disabled.boxShadow}`,
  },
  ...[
    { story: 'components-button--glass-variants', prefix: 'glass' },
    { story: 'components-button--raised', prefix: 'raised-glass' },
  ].map(({ story, prefix }) => ({
    story: story,
    name: `Button: a disabled or failed text button is flat (${story})`,
    elements: {
      disabled: `#${prefix}-text-disabled button`,
      error: `#${prefix}-text-error button`,
      bareDisabled: `#${prefix}-bare-disabled button`,
      bareError: `#${prefix}-bare-error button`,
    },
    verify: (buttons) =>
      Object.values(buttons).every(
        ({ backdropFilter, boxShadow }) => backdropFilter === 'none' && boxShadow === 'none',
      ) ||
      Object.entries(buttons)
        .map(([name, each]) => `${name}: blur ${each.backdropFilter}, shadow ${each.boxShadow}`)
        .join('; '),
  })),
  {
    story: 'foundations-contrast--custom-theme',
    name: 'Contrast: an app’s theme keeps its own faint line at normal, and has a clear one at strong',
    elements: {
      auto: '#theme-contrast-auto kawai-checkbox .box',
      normal: '#theme-contrast-normal kawai-checkbox .box',
      strong: '#theme-contrast-strong kawai-checkbox .box',
    },
    verify: ({ auto, normal, strong }) =>
      (auto.borderColor === 'color(srgb 0.2 0.4 0.6)' && // #336699
        normal.borderColor === auto.borderColor &&
        strong.borderColor !== auto.borderColor) ||
      `left out ${auto.borderColor}, normal ${normal.borderColor}, strong ${strong.borderColor}`,
  },
  {
    story: 'foundations-contrast--default',
    name: 'Contrast: strong makes the lines of controls clear, left out they are faint',
    elements: CONTRAST_BOXES,
    verify: ({ auto, normal, strong }) =>
      (auto.borderColor === normal.borderColor && normal.borderColor !== strong.borderColor) ||
      `left out ${auto.borderColor}, normal ${normal.borderColor}, strong ${strong.borderColor}`,
  },
  {
    story: 'foundations-contrast--default',
    moreContrast: true,
    name: 'Contrast: left out it follows prefers-contrast: more, `normal` does not',
    elements: CONTRAST_BOXES,
    verify: ({ auto, normal, strong }) =>
      (auto.borderColor === strong.borderColor && normal.borderColor !== strong.borderColor) ||
      `left out ${auto.borderColor}, normal ${normal.borderColor}, strong ${strong.borderColor}`,
  },
  {
    story: 'components-number-stepper--glass',
    moreContrast: true,
    name: 'Contrast: glass is nearly opaque under prefers-contrast: more',
    elements: { box: '#glass-stepper .stepper' },
    verify: ({ box }) => near(alphaOf(box.background) * 100, 90) || `tint ${box.background}`,
  },
  {
    story: 'components-number-stepper--glass',
    name: 'Glass: see-through by default, with a faint border',
    elements: { box: '#glass-stepper .stepper', field: '#glass-stepper input' },
    verify: ({ box, field }) =>
      (near(alphaOf(box.background) * 100, 60) &&
        alphaOf(field.borderColor) < 1 &&
        box.backdropFilter.includes('blur(16px)')) ||
      `tint ${box.background}, border ${field.borderColor}, blur ${box.backdropFilter}`,
  },
  {
    story: 'components-number-stepper--glass-strong',
    name: 'Glass: kawai-contrast="strong" on an ancestor, the opaque tint with a solid border',
    elements: { box: '#strong-glass-stepper .stepper', field: '#strong-glass-stepper input' },
    verify: ({ box, field }) =>
      (near(alphaOf(box.background) * 100, 90) &&
        alphaOf(field.borderColor) === 1 &&
        box.backdropFilter.includes('blur(12px)')) ||
      `tint ${box.background}, border ${field.borderColor}, blur ${box.backdropFilter}`,
  },
  {
    story: 'components-switch--glass',
    name: 'Looks: hovering a disabled glass switch leaves its track as it is',
    act: async (page) => {
      await page.hover('#storybook-root #glass-disabled .input', { force: true });
      await settleAnimations(page);
    },
    elements: { looks: '#glass-disabled .track > .looks' },
    verify: ({ looks }) => looks.beforeOpacity === 0 || `hover layer at ${looks.beforeOpacity}`,
  },
  {
    story: 'components-switch--glass',
    name: 'Looks: hovering a read-only glass switch leaves its track as it is',
    act: async (page) => {
      await page.hover('#storybook-root #glass-readonly .input', { force: true });
      await settleAnimations(page);
    },
    elements: { looks: '#glass-readonly .track > .looks' },
    verify: ({ looks }) => looks.beforeOpacity === 0 || `hover layer at ${looks.beforeOpacity}`,
  },
  {
    story: 'components-accordion--separated',
    name: 'Looks: a separated accordion whose variant draws none makes no stacking context either',
    elements: { body: 'kawai-accordion .body', clip: 'kawai-accordion .clip' },
    verify: ({ body, clip }) =>
      (body.isolation === 'auto' && clip.isolation === 'auto' && clip.position === 'static') ||
      `body ${body.isolation}, clip ${clip.position} ${clip.isolation}`,
  },
  {
    story: 'components-accordion--expanded',
    name: 'Looks: an accordion whose variant draws none makes no stacking context for its body',
    elements: { host: 'kawai-accordion', clip: 'kawai-accordion .clip' },
    verify: ({ host, clip }) =>
      (host.isolation === 'auto' &&
        host.position === 'static' &&
        clip.isolation === 'auto' &&
        clip.position === 'static') ||
      `host ${host.position} ${host.isolation}, clip ${clip.position} ${clip.isolation}`,
  },
  {
    story: 'components-accordion--glass',
    name: 'Looks: a glass accordion holds its layer in its own stacking context',
    elements: { host: '#glass-accordion' },
    verify: ({ host }) =>
      (host.isolation === 'isolate' && host.position === 'relative') ||
      `host ${host.position} ${host.isolation}`,
  },
  {
    story: 'components-text-field--default',
    name: 'Looks: a text field whose variant draws none makes no stacking context for its frame',
    elements: { frame: 'kawai-text-field .frame' },
    verify: ({ frame }) => frame.isolation === 'auto' || `frame ${frame.isolation}`,
  },
  {
    story: 'components-text-field--glass',
    name: 'Looks: a glass text field holds its layers in its frame, its own stacking context',
    elements: { frame: '#glass-field .frame' },
    verify: ({ frame }) =>
      (frame.isolation === 'isolate' && frame.position === 'relative') ||
      `frame ${frame.position} ${frame.isolation}`,
  },
  ...['sm', 'md', 'lg'].map((size) => ({
    story: 'components-select--sizes',
    name: `Select: at ${size} its box is as big as a text field's, with the choice level with the text`,
    elements: {
      select: `#size-${size} .frame`,
      field: `#field-${size} .frame`,
      choice: `#size-${size} .trigger .text`,
      text: `#field-${size} .native`,
    },
    verify: ({ select, field, choice, text }) =>
      (near(select.width, field.width) &&
        near(select.height, field.height) &&
        near(choice.left, text.left) &&
        near(
          (choice.top + choice.bottom) / 2 - select.top,
          (text.top + text.bottom) / 2 - field.top,
        )) ||
      `select ${select.width}×${select.height}, choice at ${choice.left}; text field ` +
        `${field.width}×${field.height}, text at ${text.left}`,
  })),
  {
    story: 'components-select--open',
    name: 'Select: the list is as wide as the field, below it, and shows eight options and a half',
    elements: {
      field: '.frame',
      popup: '.popup',
      list: 'kawai-select-list',
      option: '[role="option"]',
    },
    verify: ({ field, popup, list, option }) =>
      (near(popup.width, field.width) &&
        near(popup.left, field.left) &&
        popup.top > field.bottom &&
        list.scrollHeight > list.clientHeight &&
        near(list.height, 8.5 * option.height + 4)) ||
      `field ${field.left}–${field.right} ends at ${field.bottom}; popup ${popup.left}–` +
        `${popup.right} from ${popup.top}; list ${list.height}px, option ${option.height}px`,
  },
  {
    story: 'components-select--open',
    name: 'Select: an option starts where the choice does',
    elements: { choice: '.trigger .text', option: '[role="option"] .text' },
    verify: ({ choice, option }) =>
      near(choice.left, option.left) || `choice at ${choice.left}, option at ${option.left}`,
  },
  {
    story: 'components-select--open',
    dir: 'rtl',
    name: 'Select: right to left, the check is on the left and the arrow left of the choice',
    elements: {
      option: '[role="option"][aria-selected="true"]',
      check: '[aria-selected="true"] .check',
      choice: '.trigger .text',
      arrow: '.arrow',
    },
    verify: ({ option, check, choice, arrow }) =>
      (check.right < (option.left + option.right) / 2 && arrow.right <= choice.left + 0.5) ||
      `option ${option.left}–${option.right}, check ends at ${check.right}; ` +
        `arrow ends at ${arrow.right}, choice starts at ${choice.left}`,
  },
  {
    story: 'components-select--open',
    name: 'Select: End scrolls the last option into view, inside the list',
    elements: { list: 'kawai-select-list', last: '[role="option"]:last-child' },
    act: (page) => page.keyboard.press('End'),
    verify: ({ list, last }) =>
      (last.bottom <= list.bottom + 0.5 && last.top >= list.top) ||
      `last ${last.top}–${last.bottom}, list ${list.top}–${list.bottom}`,
  },
  {
    story: 'components-select--long-options',
    name: 'Select: the list grows with its options to its limit (400px), then cuts them off',
    elements: { field: '.frame', content: '.content', text: '[role="option"] .text' },
    verify: ({ field, content, text }) =>
      (content.width > field.width &&
        near(content.width, 400) &&
        text.scrollWidth > text.clientWidth) ||
      `field ${field.width}px, list ${content.width}px, text ${text.scrollWidth}px in ` +
        `${text.clientWidth}px`,
  },
  {
    story: 'components-select--wrapping-options',
    name: 'Select: `optionOverflow="wrap"` puts a long option on more lines',
    elements: { text: '[role="option"] .text' },
    verify: ({ text }) =>
      (wrappedLines(text) > 1 && text.scrollWidth <= text.clientWidth) ||
      `${wrappedLines(text)} lines, ${text.scrollWidth}px in ${text.clientWidth}px`,
  },
  {
    story: 'components-select--templates',
    name: 'Select: the header is above the list and the footer below, neither over it',
    elements: { header: '.header', list: 'kawai-select-list', footer: '.footer' },
    verify: ({ header, list, footer }) =>
      (header.bottom <= list.top + 0.5 && footer.top >= list.bottom - 0.5) ||
      `header ends at ${header.bottom}, list ${list.top}–${list.bottom}, footer from ${footer.top}`,
  },
  {
    story: 'components-select--tall-list',
    name: 'Select: taller than the window, it ends at the edge, and only the options scroll',
    elements: {
      field: '.frame',
      popup: '.popup',
      header: '.header',
      list: 'kawai-select-list',
      chosen: '[role="option"][aria-selected="true"]',
      footer: '.footer',
    },
    verify: ({ field, popup, header, list, chosen, footer }) =>
      (popup.top > field.bottom &&
        popup.bottom <= WINDOW_HEIGHT - DROPDOWN_GAP + 0.5 &&
        header.top >= popup.top &&
        header.bottom <= list.top + 0.5 &&
        footer.top >= list.bottom - 0.5 &&
        footer.bottom <= popup.bottom + 0.5 &&
        list.scrollHeight > list.clientHeight &&
        chosen.top >= list.top - 0.5 &&
        chosen.bottom <= list.bottom + 0.5) ||
      `popup ${popup.top}–${popup.bottom} of ${WINDOW_HEIGHT}px; header ends at ${header.bottom}, ` +
        `list ${list.top}–${list.bottom}, footer ends at ${footer.bottom}; chosen ${chosen.top}`,
  },
  {
    story: 'components-select--header-controls',
    name: 'Select: focus on a select in its header rings that one only',
    act: async (page) => {
      await page.focus('#inner-select .trigger');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
    },
    elements: {
      outer: '#outer-select > .field > .frame > .top > .corner',
      inner: '#inner-select > .field > .frame > .top > .corner',
    },
    verify: ({ outer, inner }) =>
      (outer.beforeContent === 'none' && inner.beforeContent !== 'none') ||
      `ring of the outer ${outer.beforeContent}, of the inner ${inner.beforeContent}`,
  },
  {
    story: 'components-select--option-marks',
    name: 'Looks: the active option hovers its checkbox, the others do not',
    elements: {
      active: '#mark-checkbox .option.active .looks',
      other: '#mark-checkbox .option:not(.active) .looks',
    },
    verify: ({ active, other }) =>
      (active.beforeOpacity === 1 && other.beforeOpacity === 0) ||
      `active ${active.beforeOpacity}, other ${other.beforeOpacity}`,
  },
  {
    story: 'components-select--glass',
    name: 'Looks: a glass select blurs its list in a layer under the options, never around them',
    elements: {
      surface: '#glass-select .surface',
      content: '#glass-select .content',
      frame: '#glass-select .frame',
    },
    verify: ({ surface, content, frame }) =>
      (surface.backdropFilter !== 'none' &&
        content.backdropFilter === 'none' &&
        frame.isolation === 'isolate') ||
      `surface ${surface.backdropFilter}, content ${content.backdropFilter}, frame ${frame.isolation}`,
  },
  {
    story: 'components-select--default',
    name: 'Select: opened with the mouse, the option with the focus shows no ring',
    act: async (page) => {
      await page.click('#storybook-root .trigger');
      await settlePopups(page);
    },
    elements: { option: '[role="option"]:focus' },
    verify: ({ option }) => option.outlineStyle === 'none' || `ring ${option.outlineStyle}`,
  },
  {
    story: 'components-select--default',
    dir: 'rtl', // a page of its own: the check before leaves the list open
    name: 'Select: opened with the keyboard, the option with the focus shows its ring',
    act: async (page) => {
      await page.focus('#storybook-root .trigger');
      await page.keyboard.press('ArrowDown');
      await settlePopups(page);
    },
    elements: { option: '[role="option"]:focus' },
    verify: ({ option }) => option.outlineStyle === 'solid' || `ring ${option.outlineStyle}`,
  },
  {
    story: 'components-select--default',
    name: 'Looks: a select whose field draws none makes no stacking context for it',
    elements: { frame: '.frame' },
    verify: ({ frame }) => frame.isolation === 'auto' || `frame ${frame.isolation}`,
  },
  ...['sm', 'md', 'lg'].map((size) => ({
    story: 'components-multi-select--sizes',
    name: `Multi-select: at ${size} its box is as big as a select's, with the choice in the same place`,
    elements: {
      multi: `#size-${size} .frame`,
      select: `#select-${size} .frame`,
      choice: `#size-${size} .trigger .text`,
      text: `#select-${size} .trigger .text`,
    },
    verify: ({ multi, select, choice, text }) =>
      (near(multi.width, select.width) &&
        near(multi.height, select.height) &&
        near(choice.left, text.left) &&
        near(choice.top - multi.top, text.top - select.top)) ||
      `multi-select ${multi.width}×${multi.height}, choice at ${choice.left}; select ` +
        `${select.width}×${select.height}, choice at ${text.left}`,
  })),
  {
    story: 'components-multi-select--many-chosen',
    name: 'Multi-select: texts that fit show, more are counted, and a single long one is cut off',
    elements: {
      few: '#few .text',
      several: '#several .text',
      one: '#one .text',
      arrow: '#one .arrow',
    },
    verify: ({ few, several, one, arrow }) =>
      (few.text === 'Ocean, Taiga' &&
        several.text === '5 selected' &&
        several.scrollWidth <= several.clientWidth &&
        one.text === 'Everywhere the rain falls in spring and the snow melts late' &&
        one.scrollWidth > one.clientWidth &&
        wrappedLines(one) === 1 &&
        one.right <= arrow.left + 0.5) ||
      `"${few.text}", "${several.text}", "${one.text}" ${one.scrollWidth}px in ` +
        `${one.clientWidth}px, ends at ${one.right}, arrow from ${arrow.left}`,
  },
  {
    story: 'components-multi-select--many-chosen',
    name: 'Multi-select: counted texts show again once the field is wide enough',
    elements: { several: '#several .text' },
    act: async (page) => {
      await page.evaluate(() => {
        document.querySelector('#several').parentElement.style.inlineSize = '40rem';
      });
      await settlePopups(page);
    },
    verify: ({ several }) =>
      (several.text === 'Ocean, Desert, Tundra, Rainforest, Savanna' &&
        several.scrollWidth <= several.clientWidth) ||
      `"${several.text}", ${several.scrollWidth}px in ${several.clientWidth}px`,
  },
  {
    story: 'components-multi-select--open',
    name: 'Multi-select: choosing fills the box, keeps the list open and moves nothing',
    elements: {
      popup: '.popup',
      field: '.frame',
      last: '[role="option"]:last-child',
      box: '[role="option"]:last-child .box',
      label: '[role="option"]:last-child .text',
      idleBox: '[role="option"][aria-selected="false"] .box',
      idleLabel: '[role="option"][aria-selected="false"] .text',
    },
    act: async (page) => {
      await page.keyboard.press('End');
      await page.keyboard.press('Space');
      await settlePopups(page); // the choice renders after the key press
    },
    verify: ({ popup, field, last, box, label, idleBox, idleLabel }) =>
      (popup.height > 0 &&
        near(popup.width, field.width) &&
        last.text === 'Wetland' &&
        box.background !== idleBox.background &&
        box.right <= label.left &&
        near(label.left, idleLabel.left)) ||
      `popup ${popup.width}×${popup.height} on a field of ${field.width}px; box of ` +
        `"${last.text}" ${box.background}, of one not chosen ${idleBox.background}; its text at ` +
        `${label.left}, the other's at ${idleLabel.left}`,
  },
  ...[
    { story: 'components-multi-select--select-all', id: '' },
    { story: 'components-multi-select--glass', id: '#glass-multi-select ' },
  ].map(({ story, id }) => ({
    story: story,
    name: `Multi-select: "select all" stands over the options like one of them (${story.split('--')[1]})`,
    elements: {
      all: `${id}.select-all`,
      allBox: `${id}.select-all .box`,
      allText: `${id}.select-all .label`,
      list: `${id}kawai-select-list`,
      option: `${id}[role="option"][aria-selected="true"]:not([aria-disabled])`,
      box: `${id}[role="option"][aria-selected="true"]:not([aria-disabled]) .box`,
      text: `${id}[role="option"][aria-selected="true"]:not([aria-disabled]) .text`,
    },
    verify: ({ all, allBox, allText, list, option, box, text }) =>
      (near(allBox.left, box.left) &&
        near(allBox.width, box.width) &&
        near(allText.left, text.left) &&
        near(all.height, option.height) &&
        all.bottom <= list.top + 0.5 &&
        allBox.background === box.background) ||
      `box ${allBox.left}, ${allBox.width}px, ${allBox.background}, an option's ${box.left}, ` +
        `${box.width}px, ${box.background}; text at ${allText.left}, an option's at ${text.left}; ` +
        `${all.height}px tall, an option ${option.height}px; ends at ${all.bottom}, list from ` +
        list.top,
  })),
  {
    story: 'components-multi-select--select-all',
    name: "Multi-select: a disabled option's box still shows on the active row",
    elements: {
      row: '[role="option"].active',
      box: '[role="option"].active[aria-disabled] .box',
      other: '[role="option"]:not([aria-disabled]) .box',
    },
    // Filled, as what can't be used is, where an enabled one is outlined.
    verify: ({ row, box, other }) =>
      (box.background !== row.background &&
        alphaOf(box.background) === 1 &&
        alphaOf(box.borderColor) === 0 &&
        alphaOf(other.borderColor) > 0) ||
      `box ${box.background}, border ${box.borderColor} on ${row.background}; an enabled ` +
        `option's border ${other.borderColor}`,
  },
  {
    story: 'components-multi-select--limit',
    name: 'Multi-select: at the limit the other options fade, but not their highlight or focus ring',
    elements: {
      option: '[role="option"].active[aria-disabled]',
      row: '[role="option"].active[aria-disabled] > .row',
      chosen: '[role="option"][aria-selected="true"] > .row',
    },
    act: async (page) => {
      await page.keyboard.press('End');
      await settlePopups(page);
    },
    verify: ({ option, row, chosen }) =>
      (near(row.opacity, 0.45) && option.opacity === 1 && chosen.opacity === 1) ||
      `content at ${row.opacity}, its option ${option.opacity}, a chosen one's ${chosen.opacity}`,
  },
  {
    story: 'components-multi-select--limit',
    name: 'Multi-select: the open list leaves the counter in the border in view',
    elements: { counter: '.counter', popup: '.popup' },
    verify: ({ counter, popup }) =>
      (popup.height > 0 && counter.text === '3/3' && counter.bottom <= popup.top) ||
      `"${counter.text}" ends at ${counter.bottom}, the list starts at ${popup.top}`,
  },
  {
    story: 'components-multi-select--limit',
    name: 'Multi-select: a press on an option at the limit says why, beside the other options',
    elements: {
      tooltip: 'body > .kawai-tooltip:popover-open',
      option: '[role="option"].active',
    },
    act: async (page) => {
      await page.locator('[role="option"][aria-disabled]').first().click({ force: true });
      await settlePopups(page);
    },
    verify: ({ tooltip, option }) =>
      (tooltip?.text === 'You have already selected 3 of 3' &&
        tooltip.top >= option.top &&
        tooltip.bottom <= option.bottom) ||
      `"${tooltip?.text}" at ${tooltip?.top}-${tooltip?.bottom}, the option at ` +
        `${option.top}-${option.bottom}`,
  },
  {
    story: 'components-multi-select--loading',
    name: 'Multi-select: "Loading" starts where the options\' texts do, its spinner under their boxes',
    elements: {
      box: '[role="option"] .box',
      text: '[role="option"] .text',
      spinner: '.status kawai-spinner',
      loading: '.status .breathing',
    },
    verify: ({ box, text, spinner, loading }) =>
      (near(loading.left, text.left) &&
        spinner.left >= box.left &&
        spinner.right <= box.right &&
        loading.animationName === 'none') ||
      `text at ${loading.left}, an option's at ${text.left}; spinner ${spinner.left}-` +
        `${spinner.right}, a box ${box.left}-${box.right}; animation ${loading.animationName}`,
  },
  ...[false, true].map((reducedMotion) => ({
    story: 'components-multi-select--loading-motion',
    reducedMotion: reducedMotion,
    name: reducedMotion
      ? 'Multi-select: "Loading" stands still under reduced motion'
      : 'Multi-select: "Loading" breathes with expressive motion',
    elements: { loading: '.status .breathing' },
    verify: ({ loading }) =>
      (loading.animationName === 'none') === reducedMotion || `animation ${loading.animationName}`,
  })),
  {
    story: 'components-multi-select--one-choice',
    name: 'Multi-select: with one choice the texts take the place of the checkboxes, and give it back',
    elements: {
      option: '#one-choice [role="option"]',
      box: '#one-choice [role="option"] .box',
      text: '#one-choice [role="option"] .text',
      choice: '#one-choice .trigger .text',
    },
    verify: ({ box, text, choice }) =>
      (box.opacity === 0 && near(text.left, choice.left)) ||
      `box at opacity ${box.opacity}, option text at ${text.left}, choice at ${choice.left}`,
  },
  {
    story: 'components-dropdown--stay-open',
    name: 'Dropdown: a scroll leaves it attached by the browser, not to a script a frame behind',
    act: async (page) => {
      await openDropdown(page, '#stay-open button');
      for (const top of [20, 40, 60]) {
        await page.evaluate((to) => (document.querySelector('#stay-scroller').scrollTop = to), top);
        await settlePopups(page);
      }
    },
    elements: { button: '#stay-open button', box: '#stay-dropdown .box' },
    verify: ({ button, box }) =>
      (box.positionAnchor.startsWith('--kawai-popup-') &&
        near(box.top, button.bottom + DROPDOWN_GAP)) ||
      `anchored to ${box.positionAnchor}; box at ${box.top}px, button ends at ${button.bottom}px`,
  },
  {
    story: 'components-dropdown--glass',
    name: 'Looks: a glass dropdown blurs in a layer under its content, never around it',
    elements: {
      box: '#glass-dropdown .box',
      surface: '#glass-dropdown .surface',
      content: '#glass-dropdown .content',
      button: '#glass-dropdown button',
    },
    verify: ({ box, surface, content, button }) =>
      (surface.backdropFilter !== 'none' &&
        button.backdropFilter !== 'none' &&
        box.backdropFilter === 'none' &&
        content.backdropFilter === 'none') ||
      `blur: box ${box.backdropFilter}, surface ${surface.backdropFilter}, content ` +
        `${content.backdropFilter}, button ${button.backdropFilter}`,
  },
  {
    story: 'components-dropdown--glass-strong',
    name: 'Glass: kawai-contrast="strong" around the page makes a dropdown in the top layer opaque too',
    elements: { surface: '#strong-glass-dropdown .surface' },
    verify: ({ surface }) =>
      near(alphaOf(surface.background) * 100, 90) || `tint ${surface.background}`,
  },
  {
    story: 'components-dropdown--sizes',
    name: 'Dropdown: a size sets the padding (sm 4px, md 8px, lg 12px)',
    elements: {
      sm: '#size-sm-dropdown .content',
      md: '#size-md-dropdown .content',
      lg: '#size-lg-dropdown .content',
    },
    verify: ({ sm, md, lg }) =>
      [sm, md, lg].map(({ paddingLeft }) => paddingLeft).join() === '4px,8px,12px' ||
      `${sm.paddingLeft}, ${md.paddingLeft}, ${lg.paddingLeft}`,
  },
  {
    story: 'components-menu--sizes',
    name: 'Menu: an item is as tall as a button of its size (24, 32, 40px)',
    elements: {
      sm: '#size-sm-menu .item',
      md: '#size-md-menu .item',
      lg: '#size-lg-menu .item',
    },
    verify: ({ sm, md, lg }) =>
      [sm, md, lg].map(({ top, bottom }) => Math.round(bottom - top)).join() === '24,32,40' ||
      [sm, md, lg].map(({ top, bottom }) => bottom - top).join(', '),
  },
  {
    story: 'components-menu--long-labels',
    name: 'Menu: a long label stays on one line, in a menu no wider than its limit (400px)',
    elements: {
      content: '#long-menu .content',
      short: '#long-menu .item:first-child',
      long: '#long-menu .item:last-child',
    },
    verify: ({ content, short, long }) =>
      (near(content.right - content.left, 400) &&
        near(long.bottom - long.top, short.bottom - short.top)) ||
      `menu ${content.right - content.left}px wide, items ${short.bottom - short.top}px and ` +
        `${long.bottom - long.top}px tall`,
  },
  {
    story: 'components-menu--many-items',
    name: 'Menu: taller than the screen it scrolls, and End brings its last item in whole',
    act: async (page) => {
      await openDropdown(page, '#many button');
      await page.keyboard.press('End');
      await settlePopups(page);
    },
    elements: { content: '#many-menu .content', last: '#many-menu .item:last-child' },
    verify: ({ content, last }) =>
      (content.bottom <= WINDOW_HEIGHT &&
        last.bottom <= content.bottom &&
        last.top > content.top) ||
      `menu to ${content.bottom}px, last item ${last.top} to ${last.bottom}px`,
  },
  {
    story: 'components-menu--context-menu',
    name: 'Menu: a right-click opens it at the pointer, and another one moves it there',
    act: async (page) => {
      for (const x of [60, 120]) {
        await page.click('#storybook-root #context-area', {
          button: 'right',
          position: { x: x, y: 30 },
        });
        await settlePopups(page);
      }
    },
    elements: { area: '#context-area', box: '#context-menu .box' },
    verify: ({ area, box }) =>
      (near(box.left, area.left + 121) && near(box.top, area.top + 31 + DROPDOWN_GAP)) ||
      `area at ${area.left}, ${area.top}; box at ${box.left}, ${box.top}`,
  },
  {
    story: 'components-menu--context-menu',
    name: 'Menu: a right-click takes it over from its button, and the focus goes into it',
    act: async (page) => {
      await openDropdown(page, '#context-button button');
      await page.click('#storybook-root #context-area', {
        button: 'right',
        position: { x: 60, y: 30 },
      });
      await settlePopups(page);
    },
    // Otherwise `button` or `menu` isn't found and the check fails.
    elements: {
      area: '#context-area',
      box: '#context-menu .box',
      button: '#context-button button[aria-expanded="false"]',
      menu: '#context-menu .content:focus',
    },
    verify: ({ area, box }) =>
      (box.display !== 'none' && near(box.left, area.left + 61)) ||
      `box ${box.display} at ${box.left}, area at ${area.left}`,
  },
  {
    story: 'components-menu--open',
    name: 'Menu: Tab closes it and moves on from its button, past its items',
    act: async (page) => {
      await page.evaluate(() => {
        const next = document.createElement('button');
        next.id = 'after-menu';
        next.textContent = 'Next';
        document.querySelector('#storybook-root #menu').after(next);
      });
      await openDropdown(page, '#trigger button');
      await page.keyboard.press('Tab');
      await settlePopups(page);
    },
    // Not focused, `next` isn't found and the check fails.
    elements: { box: '#menu .box', next: '#after-menu:focus' },
    verify: ({ box }) => box.display === 'none' || `box ${box.display}`,
  },
  {
    story: 'components-dropdown--open',
    name: 'Dropdown: once its closing animation is over, the box is gone',
    act: async (page) => {
      await openDropdown(page, '#trigger button');
      await page.keyboard.press('Escape');
      await settlePopups(page);
    },
    elements: { box: '#dropdown .box' },
    verify: ({ box }) => box.display === 'none' || `box ${box.display}`,
  },
  {
    story: 'components-dropdown--in-a-clickable-row',
    name: 'Dropdown: the text styles of the cell it is in don’t reach the box',
    act: (page) => openDropdown(page, '#row-Ocean button'),
    elements: { cell: 'td:last-child', content: '#row-Ocean-dropdown .content' },
    verify: ({ cell, content }) =>
      (cell.textAlign === 'end' &&
        cell.whiteSpace === 'nowrap' &&
        content.textAlign === 'start' &&
        content.whiteSpace === 'normal') ||
      `cell ${cell.textAlign}, ${cell.whiteSpace}; box ${content.textAlign}, ${content.whiteSpace}`,
  },
  {
    story: 'components-dropdown--contained',
    name: 'Dropdown: contained, it covers the buttons of the rows below it',
    act: (page) => openDropdown(page, '#contained-Desert button'),
    elements: { next: '#contained-Forest button', box: '#contained-Desert-dropdown .box' },
    overlap: ['next', 'box'],
    verify: ({ next, box }, onTop) =>
      (overlapping(next, box) && onTop === 'box') || `${onTop} is on top`,
  },
  {
    story: 'components-dropdown--contained',
    name: 'Dropdown: contained in a narrow positioned cell, it is as wide as its content',
    act: async (page) => {
      await page.evaluate(() => {
        const cell = document.querySelector('#contained-Ocean').parentElement;
        cell.id = 'narrow-cell';
        cell.style.position = 'relative';
      });
      await openDropdown(page, '#contained-Ocean button');
    },
    elements: {
      cell: '#narrow-cell',
      box: '#contained-Ocean-dropdown .box',
      content: '#contained-Ocean-dropdown .content',
    },
    verify: ({ cell, box, content }) =>
      (box.width > cell.width + 1 && content.scrollWidth <= content.clientWidth) ||
      `cell ${cell.width}px, box ${box.width}px, content ${content.scrollWidth} in ` +
        `${content.clientWidth}px`,
  },
  {
    story: 'components-dropdown--contained',
    name: 'Dropdown: contained, it scrolls with its row and is cut off with it at the list’s edge',
    act: async (page) => {
      await openDropdown(page, '#contained-Desert button');
      await page.evaluate(() => (document.querySelector('#contained-list').scrollTop = 60));
      await settlePopups(page);
    },
    elements: {
      list: '#contained-list',
      button: '#contained-Desert button',
      box: '#contained-Desert-dropdown .box',
    },
    verify: ({ list, button, box }) =>
      (box.position === 'absolute' &&
        box.visibility === 'visible' &&
        button.top < list.top &&
        near(box.top, button.bottom + DROPDOWN_GAP) &&
        near(box.right, button.right)) ||
      `${box.position}, ${box.visibility}; list at ${list.top}, button ends at ${button.bottom}, ` +
        `box at ${box.top}px`,
  },
  ...DROPDOWN_PLACEMENT.flatMap((check) => [
    { ...check, name: `Dropdown: ${check.name}` },
    { ...check, name: `Dropdown, placed by script: ${check.name}`, scriptPlacement: true },
  ]),
  {
    story: 'directives-tooltip--glass',
    name: 'Glass: the tooltip is the clear tint, its looks layer first',
    elements: { tooltip: 'body > .kawai-tooltip:popover-open' },
    verify: ({ tooltip }) =>
      (near(alphaOf(tooltip.background) * 100, 60) &&
        tooltip.backdropFilter.includes('blur(16px)') &&
        tooltip.firstChildClass === 'looks') ||
      `tint ${tooltip.background}, blur ${tooltip.backdropFilter}, first child ` +
        tooltip.firstChildClass,
  },
  {
    story: 'directives-tooltip--glass-strong',
    name: 'Glass: the tooltip copies kawai-contrast="strong" from its host',
    elements: { tooltip: 'body > .kawai-tooltip:popover-open' },
    verify: ({ tooltip }) =>
      (near(alphaOf(tooltip.background) * 100, 90) &&
        tooltip.backdropFilter.includes('blur(12px)')) ||
      `tint ${tooltip.background}, blur ${tooltip.backdropFilter}`,
  },
  {
    story: 'components-accordion--indicator-at-start',
    dir: 'rtl',
    name: 'Accordion: right to left, an indicator at the start sits on the right of the heading',
    elements: { header: 'button', indicator: '.indicator', text: '.label' },
    verify: ({ header, indicator, text }) =>
      (indicator.left >= text.right - 0.5 && indicator.right <= header.right) ||
      `header ${header.left}-${header.right}, indicator ${indicator.left}-${indicator.right}, ` +
        `text ${text.left}-${text.right}`,
  },
  {
    story: 'components-segmented-control--vertical-label-at-start-required',
    name: 'Segmented control: a required label beside a column stays level with the first option',
    elements: { label: '.label .kawai-label-text', first: '.options button:nth-child(1) span' },
    verify: ({ label, first }) =>
      (first.height > 30 && near(label.textMiddle, first.textMiddle)) ||
      `first option ${first.height}px tall; text middles: label ${label.textMiddle}px, ` +
        `first option ${first.textMiddle}px`,
  },
  {
    story: 'directives-label--required',
    name: 'Label: the required mark comes right after a short text, and a long text is cut off before it',
    elements: {
      short: '#required-short',
      shortText: '#required-short .kawai-label-text',
      long: '#required-long',
      longText: '#required-long .kawai-label-text',
    },
    verify: ({ short, shortText, long, longText }) =>
      (near(shortText.left, short.left) &&
        shortText.scrollWidth <= shortText.clientWidth &&
        shortText.right < short.right - 40 &&
        longText.scrollWidth > longText.clientWidth &&
        longText.right < long.right - 4 &&
        long.scrollWidth <= long.clientWidth) ||
      `short label ${short.left} to ${short.right}px, its text to ${shortText.right}px; long label to ` +
        `${long.right}px, its text to ${longText.right}px`,
  },
  {
    story: 'directives-label--required',
    name: 'Label: `align: end` puts the text and its required mark at the end together',
    elements: { label: '#required-end', text: '#required-end .kawai-label-text' },
    verify: ({ label, text }) =>
      (text.left > label.left + 40 &&
        text.right < label.right - 4 &&
        text.right > label.right - 20) ||
      `label ${label.left} to ${label.right}px, text ${text.left} to ${text.right}px`,
  },
  {
    story: 'directives-label--required',
    dir: 'rtl',
    name: 'Label: right to left, the required mark is on the left of the text',
    elements: {
      short: '#required-short',
      shortText: '#required-short .kawai-label-text',
      long: '#required-long',
      longText: '#required-long .kawai-label-text',
    },
    verify: ({ short, shortText, long, longText }) =>
      (near(shortText.right, short.right) && longText.left > long.left + 4) ||
      `short label to ${short.right}px, its text to ${shortText.right}px; long label from ` +
        `${long.left}px, its text from ${longText.left}px`,
  },
  {
    story: 'directives-label--required-mark-color',
    name: 'Label: `requiredMarkColor` colors the mark of every control, and not its label',
    elements: REQUIRED_MARKS,
    verify: (labels) => {
      const wrong = Object.entries(labels).filter(
        ([, { color, afterColor }]) =>
          afterColor === color || afterColor !== labels.checkbox.afterColor,
      );
      return (
        wrong.length === 0 ||
        wrong
          .map(([name, { color, afterColor }]) => `${name}: label ${color}, mark ${afterColor}`)
          .join('; ')
      );
    },
  },
  {
    story: 'directives-label--required-mark-color',
    forcedColors: true,
    name: 'Label: under forced colors a colored required mark has its label’s color, gray too',
    elements: { usable: '#color-text-field .label', disabled: '#color-disabled .label' },
    verify: ({ usable, disabled }) =>
      (usable.afterColor === usable.color &&
        disabled.afterColor === disabled.color &&
        disabled.color !== usable.color) ||
      `usable: label ${usable.color}, mark ${usable.afterColor}; disabled: label ${disabled.color}, ` +
        `mark ${disabled.afterColor}`,
  },
];

/** In the page: what `verify` gets for each named element, or `null` when it isn't there. */
function measure(elements) {
  const root = document.querySelector('#storybook-root');
  return Object.fromEntries(
    Object.entries(elements).map(([name, selector]) => {
      // `body > …` for what renders outside the story (the tooltip).
      const element = (selector.startsWith('body > ') ? document : root)?.querySelector(selector);
      if (!element) {
        return [name, null];
      }
      const style = getComputedStyle(element);
      const padding = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
      const box = element.getBoundingClientRect();
      // Where the element's text is drawn, apart from its padding and border.
      const range = document.createRange();
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      return [
        name,
        {
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          top: box.top,
          bottom: box.bottom,
          left: box.left,
          right: box.right,
          textMiddle: (text.top + text.bottom) / 2,
          lineHeight: parseFloat(style.lineHeight),
          contentWidth: element.clientWidth - padding,
          clientWidth: element.clientWidth,
          text: element.textContent.trim(),
          scrollWidth: element.scrollWidth,
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight,
          radius: style.borderStartStartRadius,
          startEndRadius: style.borderStartEndRadius,
          endEndRadius: style.borderEndEndRadius,
          minBlockSize: style.minBlockSize,
          maskImage: style.maskImage,
          display: style.display,
          backdropFilter: style.backdropFilter,
          clipPath: style.clipPath,
          overflowClipMargin: style.overflowClipMargin,
          boxShadow: style.boxShadow,
          afterBackgroundImage: getComputedStyle(element, '::after').backgroundImage,
          afterColor: getComputedStyle(element, '::after').color,
          opacity: Number(style.opacity),
          beforeOpacity: Number(getComputedStyle(element, '::before').opacity),
          beforeContent: getComputedStyle(element, '::before').content,
          position: style.position,
          positionAnchor: style.positionAnchor,
          visibility: style.visibility,
          isolation: style.isolation,
          firstChildClass: element.firstElementChild?.className ?? null,
          checked: element.checked,
          indeterminate: element.indeterminate,
          color: style.color,
          background: style.backgroundColor,
          borderColor: style.borderInlineStartColor,
          borderStyle: style.borderInlineStartStyle,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          animationName: style.animationName,
          paddingLeft: style.paddingInlineStart,
          textAlign: style.textAlign,
          whiteSpace: style.whiteSpace,
          borderBlockStartWidth: parseFloat(style.borderBlockStartWidth),
          borderInlineStartWidth: parseFloat(style.borderInlineStartWidth),
          outlineColor: style.outlineColor,
          outlineStyle: style.outlineStyle,
        },
      ];
    }),
  );
}

/** In the page: which of two named elements is on top in the middle of where they overlap. */
function topmost(params) {
  const { elements, names } = params;

  const root = document.querySelector('#storybook-root');
  const found = names.map((name) => root.querySelector(elements[name]));
  const [a, b] = found.map((element) => element.getBoundingClientRect());
  const hit = document.elementFromPoint(
    (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2,
    (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2,
  );
  return names.find((_, i) => found[i].contains(hit)) ?? null;
}

const known = new Set(readStories().map((story) => story.id));
/**
 * The checks of each story, wherever they are in the table, measured together on one page from
 * one render. So no page is ever asked to switch to the story it already shows.
 */
const checksByStory = new Map();
CHECKS.forEach((check, index) => {
  const reducedMotion = check.reducedMotion ?? false;
  const forcedColors = check.forcedColors ?? false;
  const moreContrast = check.moreContrast ?? false;
  const scriptPlacement = check.scriptPlacement ?? false;
  const key = `${check.story} ${check.dir ?? 'ltr'} ${reducedMotion} ${forcedColors} ${moreContrast} ${scriptPlacement}`;
  const group = checksByStory.get(key) ?? {
    story: check.story,
    dir: check.dir,
    reducedMotion: reducedMotion,
    forcedColors: forcedColors,
    moreContrast: moreContrast,
    scriptPlacement: scriptPlacement,
    checks: [],
  };
  group.checks.push({ check: check, index: index });
  checksByStory.set(key, group);
});
/** Script placement last: it needs a page of its own, so each worker changes pages at most once. */
const groups = [...checksByStory.values()].sort((a, b) => a.scriptPlacement - b.scriptPlacement);
const pages = Math.min(pageCount(), groups.length);
const server = await serveStorybook();
/** Failures by check, so they print in table order. */
const results = CHECKS.map(() => []);
let next = 0;

/**
 * Shows `story` on `page` and measures each of its checks, into `results`. The preview loads
 * once, later stories switch inside it (measuring changes nothing); after any problem, or a
 * throw, the next story loads it afresh, since it may be stuck or still rendering this one.
 * Resolves to whether the preview is still loaded.
 */
async function measureStory(params) {
  const { page, loaded, story, dir, checks } = params;

  const failAll = (problem) => {
    for (const { check, index } of checks) {
      results[index].push(`${check.name}: ${problem}`);
    }
  };
  try {
    const problem = loaded
      ? await switchStory(page, story)
      : await openStory(page, server.origin, story, 'light', { dir: dir });
    if (problem) {
      failAll(problem);
      return false;
    }
    for (const { check, index } of checks) {
      await runCheck({ page: page, check: check, index: index });
    }
    return true;
  } catch (error) {
    failAll(String(error).split('\n')[0]);
    return false;
  }
}

/** A page whose browser says it has no CSS anchor positioning, before anything asks. */
async function scriptPlacementPage() {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...query) => !query.join(' ').includes('anchor(') && supports(...query);
  });
  return page;
}

/** Measures one check on the story `page` shows, into `results`. */
async function runCheck(params) {
  const { page, check, index } = params;
  if (check.act) {
    await check.act(page);
  }
  const measured = await page.evaluate(measure, check.elements);
  const missing = Object.keys(measured).filter((name) => measured[name] === null);
  if (missing.length) {
    results[index].push(
      `${check.name}: ${missing.map((name) => check.elements[name]).join(', ')} not rendered`,
    );
    return;
  }
  const onTop = check.overlap
    ? await page.evaluate(topmost, { elements: check.elements, names: check.overlap })
    : undefined;
  const result = check.verify(measured, onTop);
  if (result !== true) {
    results[index].push(`${check.name}: ${result}`);
  }
}

// With scrollbars, which headless Chromium hides: they take space from the text beside them.
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
try {
  await Promise.all(
    Array.from({ length: pages }, async () => {
      let page = await browser.newPage();
      let placesByScript = false;
      let loaded = false;
      /** The direction the loaded preview was opened in; another one opens it afresh. */
      let loadedDir;
      /** Whether the page emulates `prefers-reduced-motion: reduce`; media changes live. */
      let emulatedReducedMotion = false;
      /** Whether the page emulates `forced-colors: active`. */
      let emulatedForcedColors = false;
      /** Whether the page emulates `prefers-contrast: more`. */
      let emulatedMoreContrast = false;
      while (next < groups.length) {
        const { story, dir, reducedMotion, forcedColors, moreContrast, scriptPlacement, checks } =
          groups[next++];
        if (scriptPlacement && !placesByScript) {
          await page.close();
          page = await scriptPlacementPage();
          placesByScript = true;
          loaded = false;
          emulatedReducedMotion = false;
          emulatedForcedColors = false;
          emulatedMoreContrast = false;
        }
        if (dir !== loadedDir) {
          loaded = false;
          loadedDir = dir;
        }
        if (reducedMotion !== emulatedReducedMotion) {
          await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
          emulatedReducedMotion = reducedMotion;
        }
        if (forcedColors !== emulatedForcedColors) {
          await page.emulateMedia({ forcedColors: forcedColors ? 'active' : 'none' });
          emulatedForcedColors = forcedColors;
        }
        if (moreContrast !== emulatedMoreContrast) {
          await page.emulateMedia({ contrast: moreContrast ? 'more' : 'no-preference' });
          emulatedMoreContrast = moreContrast;
        }
        if (!known.has(story)) {
          for (const { check, index } of checks) {
            results[index].push(`${check.name}: story ${story} not found`);
          }
          continue;
        }
        loaded = await measureStory({
          page: page,
          loaded: loaded,
          story: story,
          dir: dir,
          checks: checks,
        });
      }
      await page.close();
    }),
  );
} finally {
  await browser.close();
  server.close();
}

const failures = results.flat();
if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${CHECKS.length} style checks pass.`);
