// Checks what only CSS decides, in a real browser: layout and token precedence that jsdom (no
// layout, no `var()`) can't see in the unit tests. Each check opens a story, measures the
// elements it names and compares. Needs the static Storybook from `npm run build-storybook`
// (`npm run test:a11y` builds it). Exits 1 on any failed check or story that fails to render.
import { chromium } from 'playwright';

import { openStory, serveStorybook, readStories } from './storybook-browser.mjs';

/** Sub-pixel rounding differs between engines and fonts. */
const near = (a, b) => Math.abs(a - b) <= 0.5;

/**
 * `elements` maps names to selectors inside the story root; `verify` gets each one's
 * measurements (see `measure` below) and returns `true` or why it failed.
 */
const CHECKS = [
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
    story: 'components-button--danger',
    name: 'Button: the danger tone fills, outlines or colors the text with one danger color',
    elements: {
      primary: '#danger-primary button',
      secondary: '#danger-secondary button',
      tertiary: '#danger-tertiary button',
    },
    verify: ({ primary, secondary, tertiary }) => {
      const danger = primary.background;
      return (
        (secondary.color === danger &&
          secondary.borderColor === danger &&
          tertiary.color === danger &&
          primary.color !== danger) ||
        `primary ${primary.color} on ${danger}; secondary ${secondary.color}, border ` +
          `${secondary.borderColor}; tertiary ${tertiary.color}`
      );
    },
  },
  {
    story: 'components-button--danger',
    name: 'Button: a danger link looks like the outlined danger button',
    elements: { secondary: '#danger-secondary button', link: '#danger-link' },
    verify: ({ secondary, link }) =>
      (link.color === secondary.color && link.borderColor === secondary.borderColor) ||
      `link ${link.color}, border ${link.borderColor}; button ${secondary.color}, border ` +
        `${secondary.borderColor}`,
  },
  {
    story: 'components-button--danger',
    name: 'Button: a status beats the danger tone on outlined and text-only buttons',
    elements: {
      secondary: '#danger-secondary-success button',
      tertiary: '#danger-tertiary-success button',
      neutralSecondary: '#neutral-secondary-success button',
      neutralTertiary: '#neutral-tertiary-success button',
    },
    verify: ({ secondary, tertiary, neutralSecondary, neutralTertiary }) =>
      (secondary.color === neutralSecondary.color &&
        secondary.borderColor === neutralSecondary.borderColor &&
        tertiary.color === neutralTertiary.color) ||
      `secondary ${secondary.color}, border ${secondary.borderColor} (neutral ` +
        `${neutralSecondary.color}, ${neutralSecondary.borderColor}); tertiary ${tertiary.color} ` +
        `(neutral ${neutralTertiary.color})`,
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
  {
    story: 'components-segmented-control--default',
    // The span is what is seen; options after the first also carry the 1px divider.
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
    name: 'Switch: the state text keeps the same width on and off',
    elements: { off: '#text-off .state', on: '#text-on .state' },
    verify: ({ off, on }) => near(off.width, on.width) || `off ${off.width}px, on ${on.width}px`,
  },
  {
    story: 'components-switch--read-only',
    name: 'Switch: read-only is outlined, its checked color on the border and thumb',
    elements: {
      offTrack: '#readonly-off .track',
      onTrack: '#readonly-on .track',
      onThumb: '#readonly-on .thumb',
    },
    verify: ({ offTrack, onTrack, onThumb }) =>
      (onTrack.background === offTrack.background &&
        onThumb.background === onTrack.borderColor &&
        onTrack.borderColor !== offTrack.borderColor) ||
      `on: ${onTrack.background}, border ${onTrack.borderColor}, thumb ${onThumb.background}; ` +
        `off: ${offTrack.background}, border ${offTrack.borderColor}`,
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
];

/** In the page: what `verify` gets for each named element, or `null` when it isn't there. */
function measure(elements) {
  const root = document.querySelector('#storybook-root');
  return Object.fromEntries(
    Object.entries(elements).map(([name, selector]) => {
      const element = root?.querySelector(selector);
      if (!element) return [name, null];
      const style = getComputedStyle(element);
      const padding = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
      return [
        name,
        {
          width: element.getBoundingClientRect().width,
          height: element.getBoundingClientRect().height,
          left: element.getBoundingClientRect().left,
          right: element.getBoundingClientRect().right,
          contentWidth: element.clientWidth - padding,
          clientWidth: element.clientWidth,
          scrollWidth: element.scrollWidth,
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight,
          radius: style.borderStartStartRadius,
          minBlockSize: style.minBlockSize,
          color: style.color,
          background: style.backgroundColor,
          borderColor: style.borderInlineStartColor,
        },
      ];
    }),
  );
}

const known = new Set(readStories().map((story) => story.id));
const server = await serveStorybook();
const failures = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const check of CHECKS) {
    if (!known.has(check.story)) {
      failures.push(`${check.name}: story ${check.story} not found`);
      continue;
    }
    const problem = await openStory(page, server.origin, check.story, 'light');
    if (problem) {
      failures.push(`${check.name}: ${problem}`);
      continue;
    }
    const measured = await page.evaluate(measure, check.elements);
    const missing = Object.keys(measured).filter((name) => measured[name] === null);
    if (missing.length) {
      failures.push(
        `${check.name}: ${missing.map((name) => check.elements[name]).join(', ')} not rendered`,
      );
      continue;
    }
    const result = check.verify(measured);
    if (result !== true) failures.push(`${check.name}: ${result}`);
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${CHECKS.length} style checks pass.`);
