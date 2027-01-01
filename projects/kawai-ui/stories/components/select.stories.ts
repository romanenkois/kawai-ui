import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn, waitFor } from 'storybook/test';

import {
  KawaiButtonComponent,
  KawaiDropdownComponent,
  KawaiDropdownTriggerDirective,
  type KawaiLook,
  type KawaiMotion,
  type KawaiPopupRender,
  type KawaiPopupSide,
  type KawaiSelectClearButton,
  KawaiSelectComponent,
  KawaiSelectContentDirective,
  KawaiSelectEmptyDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectIndicatorDirective,
  type KawaiSelectMessagePosition,
  KawaiSelectOptionDirective,
  type KawaiSelectOptionMark,
  type KawaiSelectOptionOverflow,
  KawaiSelectPrefixDirective,
  type KawaiSelectReadonlyOpen,
  type KawaiSelectSize,
  KawaiSelectSuffixDirective,
  KawaiSelectValueDirective,
  KawaiTextFieldComponent,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  type LabelArgs,
  labelOptions,
} from '../shared/label-controls';

interface Args extends LabelArgs {
  options: readonly string[];
  value: string | null;
  placeholder: string;
  hint: string;
  hintPosition: KawaiSelectMessagePosition;
  error: string;
  errorPosition: KawaiSelectMessagePosition;
  optionMark: KawaiSelectOptionMark;
  optionOverflow: KawaiSelectOptionOverflow;
  clearButton: KawaiSelectClearButton;
  loading: boolean;
  required: boolean;
  readonly: boolean;
  readonlyOpen: KawaiSelectReadonlyOpen;
  disabled: boolean;
  positionSide: KawaiPopupSide;
  render: KawaiPopupRender;
  look: KawaiLook;
  size: KawaiSelectSize;
  motion: KawaiMotion;
  valueChange: (value: string | null) => void;
  openChange: (open: boolean) => void;
}

const BIOMES = [
  'Ocean',
  'Desert',
  'Tundra',
  'Rainforest',
  'Savanna',
  'Steppe',
  'Taiga',
  'Mangrove',
  'Glacier',
  'Badlands',
  'Wetland',
];
const LONG_OPTIONS = [
  'The save from the long evening when the northern harbour finally opened to trade again',
  'Autosave',
  'Before the flood',
];
const PRESETS = [
  { id: 'archipelago', name: 'Archipelago', detail: 'Many small islands', color: 'primary' },
  { id: 'pangaea', name: 'Pangaea', detail: 'One continent', color: 'success' },
  { id: 'dunes', name: 'Dunes', detail: 'No sea at all', color: 'danger', locked: true },
];
const MAP_ICON = `
  <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="1em" height="1em"
    fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
    <path d="M2 4l4-1.5 4 1.5 4-1.5v9.5l-4 1.5-4-1.5-4 1.5z" /><path d="M6 2.5V12M10 4v9.5" />
  </svg>`;

/** Room for the list to open in. */
const room = componentWrapperDecorator(
  (story) => `<div style="min-block-size: 24rem">${story}</div>`,
);

/** Opens the select with this id (or the first one), so axe and the screenshot see its list. */
function openList(id?: string): NonNullable<Story['play']> {
  return async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      `${id ? `[id$="${id}"] ` : ''}[role="combobox"]`,
    );
    if (!trigger) {
      throw new Error('The select is not rendered');
    }

    if (trigger.getAttribute('aria-expanded') !== 'true') {
      trigger.click();
    }
    await waitFor(() => {
      if (trigger.getAttribute('aria-expanded') !== 'true') {
        throw new Error('The select did not open');
      }
    });
  };
}

const props = (args: Args): Record<string, unknown> => ({
  ...args,
  label: labelOptions(args),
});

const meta: Meta<Args> = {
  title: 'Components/Select',
  component: KawaiSelectComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiDropdownComponent,
        KawaiDropdownTriggerDirective,
        KawaiSelectContentDirective,
        KawaiSelectEmptyDirective,
        KawaiSelectFooterDirective,
        KawaiSelectHeaderDirective,
        KawaiSelectIndicatorDirective,
        KawaiSelectOptionDirective,
        KawaiSelectPrefixDirective,
        KawaiSelectSuffixDirective,
        KawaiSelectValueDirective,
        KawaiTextFieldComponent,
        ReactiveFormsModule,
      ],
    }),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Biome',
    options: BIOMES,
    value: 'Desert',
    placeholder: '',
    hint: '',
    hintPosition: 'border',
    error: '',
    errorPosition: 'border',
    optionMark: 'check',
    optionOverflow: 'truncate',
    clearButton: false,
    loading: false,
    required: false,
    readonly: false,
    readonlyOpen: 'never',
    disabled: false,
    positionSide: 'bottom',
    render: 'top-layer',
    look: 'plain',
    size: 'md',
    motion: 'subtle',
    valueChange: fn(),
    openChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    options: { control: 'object' },
    value: { control: 'text' },
    hintPosition: { control: 'inline-radio', options: ['border', 'below'] },
    errorPosition: { control: 'inline-radio', options: ['border', 'below'] },
    optionMark: { control: 'inline-radio', options: ['check', 'checkbox', 'none'] },
    optionOverflow: { control: 'inline-radio', options: ['truncate', 'wrap'] },
    clearButton: { control: 'inline-radio', options: [false, true, 'always'] },
    readonlyOpen: { control: 'inline-radio', options: ['never', 'chosen', 'all'] },
    positionSide: {
      description: '`position.side`, or `position` as a shorthand.',
      control: 'inline-radio',
      options: ['top', 'right', 'bottom', 'left'],
    },
    render: { control: 'inline-radio', options: ['top-layer', 'inline', 'contained'] },
    look: { control: 'inline-radio', options: ['plain', 'glass'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    motion: { control: 'inline-radio', options: ['none', 'subtle', 'expressive'] },
  },
  render: (args) => ({
    props: props(args),
    template: `
      <kawai-select
        [label]="label"
        [options]="options"
        [value]="value"
        [placeholder]="placeholder || undefined"
        [hint]="hint"
        [hintPosition]="hintPosition"
        [error]="error"
        [errorPosition]="errorPosition"
        [optionMark]="optionMark"
        [optionOverflow]="optionOverflow"
        [clearButton]="clearButton"
        [loading]="loading"
        [required]="required"
        [readonly]="readonly"
        [readonlyOpen]="readonlyOpen"
        [disabled]="disabled"
        [position]="positionSide"
        [render]="render"
        [look]="look"
        [size]="size"
        [motion]="motion"
        (valueChange)="value = $event; valueChange($event)"
        (openChange)="openChange($event)"
      />
    `,
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['modes'] };

/** The list opens at the chosen option, at least as wide as the field. */
export const Open: Story = { tags: ['modes', 'screenshot'], decorators: [room], play: openList() };

/** Nothing chosen yet: `placeholder`, or `strings.placeholder`. */
export const Placeholder: Story = {
  args: { value: null, placeholder: 'Pick where it lands' },
};

/** The hint and the error, in the border and below, as on the text field. */
export const Messages: Story = {
  render: () => ({
    props: { options: BIOMES },
    template: `
      <div style="display: grid; gap: 1.5rem">
        <kawai-select label="Biome" [options]="options" value="Ocean" hint="Where the planet lands" />
        <kawai-select label="Biome" [options]="options" error="Choose a biome" />
        <kawai-select label="Biome" [options]="options" error="Choose a biome first: the climate depends on it"
          hint="Where the planet lands" hintPosition="below" errorPosition="below" />
      </div>
    `,
  }),
};

export const Disabled: Story = { args: { disabled: true } };

/** Read-only: filled, and the list doesn't open. */
export const ReadOnly: Story = { args: { readonly: true } };

/** `readonlyOpen="all"`: the list opens for looking only. */
export const ReadOnlyOpen: Story = {
  args: { readonly: true, readonlyOpen: 'all' },
  decorators: [room],
  play: openList(),
};

/** `clearButton`: beside the arrow, keeping its space while nothing is chosen. */
export const ClearButton: Story = { args: { clearButton: true } };

/** Some options can't be chosen (`optionDisabled`); the keyboard still reaches them. */
export const DisabledOptions: Story = {
  decorators: [room],
  render: () => ({
    props: { presets: PRESETS },
    template: `
      <kawai-select label="Preset" [options]="presets" optionValue="id" optionLabel="name"
        optionDisabled="locked" value="pangaea" />
    `,
  }),
  play: openList(),
};

/** `optionMark`: a check at the end, a checkbox at the start, or no mark. */
export const OptionMarks: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES.slice(0, 4) },
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem">
        <kawai-select id="mark-checkbox" label="Checkbox" optionMark="checkbox" [options]="options" value="Desert" />
        <kawai-select id="mark-none" label="None" optionMark="none" [options]="options" value="Desert" />
      </div>
    `,
  }),
  play: openList('mark-checkbox'),
};

/** Options wider than the list are cut off, with a tooltip while the mouse or keyboard is on them. */
export const LongOptions: Story = {
  args: { labelText: 'Save', options: LONG_OPTIONS, value: 'Autosave' },
  decorators: [
    componentWrapperDecorator((story) => `<div style="inline-size: 12rem">${story}</div>`),
    room,
  ],
  play: openList(),
};

/** `optionOverflow="wrap"`: more lines instead. */
export const WrappingOptions: Story = {
  ...LongOptions,
  args: { ...LongOptions.args, optionOverflow: 'wrap' },
};

/** No options, and options on their way. */
export const EmptyAndLoading: Story = {
  decorators: [room],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-select id="select-loading" label="Track" [options]="[]" loading />
        <kawai-select id="select-empty" label="Playlist" [options]="[]">
          <ng-template kawaiSelectEmpty>No playlists yet</ng-template>
        </kawai-select>
      </div>
    `,
  }),
  play: openList('select-loading'),
};

/**
 * Options from a server: `loadMore` near the end while `hasMore`, with `loading` below the ones
 * there until the next page is. Scroll down to see it; here a page takes a second. The saved value
 * isn't in the first page, so `knownOptions` gives its text.
 */
export const LoadMore: Story = {
  decorators: [room],
  render: () => {
    const page = (from: number): { id: number; title: string }[] =>
      Array.from({ length: 20 }, (_, index) => ({
        id: from + index,
        title: `Track ${from + index}`,
      }));
    // Signals: without zone.js, a timer that changes plain props draws nothing.
    const tracks = signal<readonly { id: number; title: string }[]>(page(1));
    const loading = signal<boolean>(false);
    return {
      props: {
        tracks: tracks,
        known: [{ id: 77, title: 'Track 77' }],
        loading: loading,
        value: 77,
        load: (): void => {
          loading.set(true);
          setTimeout(() => {
            tracks.update((all) => [...all, ...page(all.length + 1)]);
            loading.set(false);
          }, 1000);
        },
      },
      template: `
        <kawai-select label="Track" [options]="tracks()" [knownOptions]="known" optionValue="id"
          optionLabel="title" [hasMore]="tracks().length < 100" [loading]="loading()"
          [value]="value" (valueChange)="value = $event" (loadMore)="load()" />
      `,
    };
  },
};

/** Options, the choice and the arrow drawn by you, with a prefix, a suffix, a header and a footer. */
export const Templates: Story = {
  tags: ['modes'],
  decorators: [room],
  render: () => ({
    props: { presets: PRESETS },
    template: `
      <kawai-select #preset label="Preset" [options]="presets" optionValue="id" optionLabel="name"
        value="pangaea">
        <ng-template [kawaiSelectOption]="presets" let-each>
          <span style="display: flex; gap: 0.5rem; align-items: center">
            <span [style.background]="'var(--kawai-sys-color-' + each.color + ')'"
              style="inline-size: 1.25rem; block-size: 1.25rem; border-radius: 50%"></span>
            <span>{{ each.name }}<br /><small>{{ each.detail }}</small></span>
          </span>
        </ng-template>
        <ng-template [kawaiSelectValue]="presets" let-each>{{ each?.name }}: {{ each?.detail }}</ng-template>
        <ng-template kawaiSelectIndicator let-open>{{ open ? '−' : '+' }}</ng-template>
        <ng-template kawaiSelectPrefix>${MAP_ICON}</ng-template>
        <ng-template kawaiSelectSuffix>v2</ng-template>
        <ng-template [kawaiSelectHeader]="presets" let-shown>{{ shown.length }} presets</ng-template>
        <ng-template kawaiSelectFooter>
          <kawai-button variant="tertiary" width="full" size="sm" (click)="preset.hide()">Manage presets…</kawai-button>
        </ng-template>
      </kawai-select>
    `,
  }),
  play: openList(),
};

/** Controls in the header: a filter of your own, and a select in the select. */
export const HeaderControls: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES, planets: ['Kepler', 'Vesta'], query: '' },
    template: `
      <kawai-select id="outer-select" label="Biome" value="Taiga"
        [options]="query ? options.filter((each) => each.toLowerCase().includes(query.toLowerCase())) : options">
        <ng-template kawaiSelectHeader>
          <div style="display: grid; gap: 0.5rem">
            <kawai-select id="inner-select" label="Planet" [options]="planets" value="Kepler" />
            <kawai-text-field label="Filter" [value]="query" (valueChange)="query = $event" />
          </div>
        </ng-template>
      </kawai-select>
    `,
  }),
  play: openList('outer-select'),
};

/**
 * `--kawai-comp-select-list-max-size` lets the list be as tall as the window: it ends at the edge, and
 * only the options scroll, between the header and the footer.
 */
export const TallList: Story = {
  decorators: [room],
  render: () => ({
    props: { options: Array.from({ length: 60 }, (_, index) => `Sector ${index + 1}`) },
    template: `
      <kawai-select label="Sector" [options]="options" value="Sector 40"
        style="--kawai-comp-select-list-max-size: 100rem">
        <ng-template kawaiSelectHeader>60 sectors</ng-template>
        <ng-template kawaiSelectFooter>Scanned today</ng-template>
      </kawai-select>
    `,
  }),
  play: openList(),
};

/** `kawaiSelectContent` replaces the whole popup: its keyboard and what is heard are yours. */
export const OwnContent: Story = {
  decorators: [room],
  render: () => ({
    props: { presets: PRESETS, value: PRESETS[1] },
    template: `
      <kawai-select label="Preset" [options]="presets" optionLabel="name" [value]="value"
        (valueChange)="value = $event">
        <ng-template [kawaiSelectContent]="presets" let-all let-isSelected="isSelected" let-toggle="toggle">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; padding: 0.5rem">
            @for (each of all; track each.id) {
              <kawai-button [variant]="isSelected(each) ? 'primary' : 'tertiary'" (click)="toggle(each)">{{ each.name }}</kawai-button>
            }
          </div>
        </ng-template>
      </kawai-select>
    `,
  }),
  play: openList(),
};

/** In a form next to a text field: they line up. Leave the empty one to see its error. */
export const InForm: Story = {
  render: () => ({
    props: {
      options: BIOMES,
      biome: new FormControl<string | null>(null, {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.required,
      }),
    },
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
        <kawai-text-field label="Planet" value="Kepler" />
        <kawai-select label="Biome" [options]="options" [formControl]="biome" error="Choose a biome" />
      </div>
    `,
  }),
};

/** In a dropdown: its list is nested, so the dropdown stays open. */
export const InDropdown: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES },
    template: `
      <kawai-button [kawaiDropdownTrigger]="filter">Filter</kawai-button>
      <kawai-dropdown #filter>
        <kawai-select label="Biome" [options]="options" value="Tundra" />
      </kawai-dropdown>
    `,
  }),
};

/** `sm`, `md` and `lg`, as tall as the text field's. `sm` is under the 24px pointer target. */
export const Sizes: Story = {
  tags: ['small-targets', 'screenshot'],
  render: () => ({
    props: { options: BIOMES },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-select id="size-sm" size="sm" label="sm" [options]="options" value="Ocean" clearButton />
        <kawai-select id="size-md" size="md" label="md" [options]="options" value="Ocean" clearButton />
        <kawai-select id="size-lg" size="lg" label="lg" [options]="options" value="Ocean" clearButton />
      </div>
      <div style="display: grid; gap: 1rem; margin-block-start: 1rem">
        <kawai-text-field id="field-sm" size="sm" label="Text field sm" value="Ocean" clearButton />
        <kawai-text-field id="field-md" size="md" label="Text field md" value="Ocean" clearButton />
        <kawai-text-field id="field-lg" size="lg" label="Text field lg" value="Ocean" clearButton />
      </div>
    `,
  }),
};

/**
 * `look="glass"`: a frosted, see-through field and list, for a select over an image or a map. At
 * normal contrast it may be hard to read over a busy backdrop; `kawai-contrast="strong"` makes it
 * nearly opaque.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    props: { options: BIOMES.slice(0, 5) },
    template: `
      <div style="display: grid; gap: 1.5rem; justify-self: stretch; min-block-size: 20rem; align-content: start">
        <kawai-select id="glass-readonly" look="glass" [label]="{ text: 'Map', position: 'border' }"
          [options]="['Harbour']" value="Harbour" readonly />
        <kawai-select id="glass-disabled" look="glass" [label]="{ text: 'Seed', position: 'border' }"
          [options]="['4127']" value="4127" disabled />
        <kawai-select id="glass-select" look="glass" optionMark="checkbox"
          [label]="{ text: 'Biome', position: 'border' }" [options]="options" value="Desert" />
      </div>
    `,
  }),
  play: openList('glass-select'),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: a field and a list with soft shadows and no borders. Read-only and disabled ones lie flat. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** The label in the top border, on one line. */
export const LabelInBorder: Story = { args: { labelPosition: 'border' } };

/** The label beside the field, level with the choice. */
export const LabelAtStart: Story = {
  args: { labelPosition: 'start', hint: 'Where the planet lands' },
};

/** Only screen readers get the label. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/** `motion="expressive"`: the list also grows from the field. */
export const Motion: Story = { args: { motion: 'expressive' } };

/** `provideKawaiDefaults({ select: { … } })` sets it all once, texts included. */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          select: {
            optionMark: 'checkbox',
            clearButton: true,
            label: { position: 'border' },
            strings: { placeholder: 'Обрати…', clear: 'Очистити: {label}' },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    props: { options: BIOMES },
    template: `<kawai-select label="Biome" [options]="options" />`,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given:
 * `select`, and `deselect` when cleared. With `true` Chrome on Android vibrates for 24 ms. Off by
 * default: switch it on for every control with the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  props: { options: BIOMES },
  template: '<kawai-select label="Biome" clearButton [options]="options" [haptics]="play" />',
});
