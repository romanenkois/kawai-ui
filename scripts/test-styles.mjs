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
    story: 'components-segmented-control--vertical',
    // Options after the first carry the divider on top instead of at the start.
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
        near(first.width, box.clientWidth) &&
        near(last.width, box.clientWidth) &&
        second.top >= first.bottom - 0.5 &&
        second.borderBlockStartWidth > 0 &&
        second.borderInlineStartWidth === 0) ||
      `box ${box.clientWidth}px, options ${first.width}x${first.height}px and ` +
        `${last.width}x${last.height}px; second at ` +
        `${second.top}px under ${first.bottom}px; second borders: top ` +
        `${second.borderBlockStartWidth}px, start ${second.borderInlineStartWidth}px`,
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
      (near(long.width, box.clientWidth) && text.scrollWidth > text.clientWidth) ||
      `box ${box.clientWidth}px, option ${long.width}px; label ${text.scrollWidth}/` +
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
    name: 'Switch: read-only (hollow) has a ring thumb, unlike a switch that can be used',
    elements: {
      editableTrack: '#editable-off .track',
      editableThumb: '#editable-off .thumb',
      offTrack: '#readonly-off .track',
      offThumb: '#readonly-off .thumb',
      onTrack: '#readonly-on .track',
      onThumb: '#readonly-on .thumb',
    },
    verify: ({ editableTrack, editableThumb, offTrack, offThumb, onTrack, onThumb }) =>
      (editableThumb.background !== editableTrack.background &&
        offThumb.background === offTrack.background &&
        offThumb.borderColor !== offThumb.background &&
        onThumb.background === onTrack.background &&
        onThumb.borderColor === onTrack.borderColor &&
        onTrack.borderColor !== offTrack.borderColor) ||
      `editable off: thumb ${editableThumb.background} on ${editableTrack.background}; ` +
        `read-only off: thumb ${offThumb.background}, ring ${offThumb.borderColor} on ` +
        `${offTrack.background}; on: thumb ${onThumb.background}, ring ${onThumb.borderColor}, ` +
        `border ${onTrack.borderColor}`,
  },
  {
    story: 'components-switch--read-only-filled',
    name: 'Switch: read-only (filled) is the only outlined track, its checked color on the thumb',
    elements: {
      editableTrack: '#filled-off .track',
      offTrack: '#filled-readonly-off .track',
      offThumb: '#filled-readonly-off .thumb',
      onTrack: '#filled-readonly-on .track',
      onThumb: '#filled-readonly-on .thumb',
    },
    verify: ({ editableTrack, offTrack, offThumb, onTrack, onThumb }) =>
      (editableTrack.background !== offTrack.background &&
        offThumb.background !== offTrack.background &&
        onTrack.background === offTrack.background &&
        onThumb.background === onTrack.borderColor) ||
      `editable off ${editableTrack.background}; read-only off ${offTrack.background}, thumb ` +
        `${offThumb.background}; on ${onTrack.background}, border ${onTrack.borderColor}, thumb ` +
        `${onThumb.background}`,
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
    story: 'components-spinner--variants',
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
    story: 'components-spinner--variants',
    name: 'Spinner: the dots and grid shapes fill the spinner box (2.5rem)',
    elements: { host: '#variant-dots', dots: '#variant-dots .dots', cells: '#variant-grid .cells' },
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
      (native.scrollWidth > native.clientWidth && native.maskImage.includes('0px')) ||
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
  ...[
    ['text-field', 'Text field', 'kawai-text-field', '.field'],
    ['number-stepper', 'Number stepper', 'kawai-number-stepper', '.stepper'],
    ['segmented-control', 'Segmented control', 'kawai-segmented-control', '.options'],
    ['switch', 'Switch', 'kawai-switch', '.control'],
    ['button', 'Button', 'kawai-button', 'button'],
  ].map(([story, title, host, control]) => ({
    story: `components-${story}--hidden-label`,
    name: `${title}: a hidden label leaves no gap`,
    elements: { host, control, label: '.label' },
    verify: ({ host, control, label }) =>
      (near(host.height, control.height) && near(host.top, control.top) && label.width <= 1) ||
      `host ${host.height}px at ${host.top}, control ${control.height}px at ${control.top}, ` +
        `label ${label.width}px wide`,
  })),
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
          scrollWidth: element.scrollWidth,
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight,
          radius: style.borderStartStartRadius,
          minBlockSize: style.minBlockSize,
          maskImage: style.maskImage,
          color: style.color,
          background: style.backgroundColor,
          borderColor: style.borderInlineStartColor,
          borderBlockStartWidth: parseFloat(style.borderBlockStartWidth),
          borderInlineStartWidth: parseFloat(style.borderInlineStartWidth),
        },
      ];
    }),
  );
}

const known = new Set(readStories().map((story) => story.id));
const server = await serveStorybook();
const failures = [];
// With scrollbars, which headless Chromium hides: they take space from the text beside them.
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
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
