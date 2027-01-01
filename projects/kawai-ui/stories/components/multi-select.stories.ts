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
  type KawaiMultiSelectClearButton,
  type KawaiMultiSelectClearScope,
  KawaiMultiSelectComponent,
  type KawaiMultiSelectCounter,
  type KawaiMultiSelectMaxLengthBehavior,
  type KawaiMultiSelectSelectAll,
  type KawaiMultiSelectSelectAllOverflow,
  type KawaiMultiSelectSize,
  KawaiMultiSelectValueDirective,
  type KawaiMultiSelectValueOrder,
  type KawaiPopupRender,
  type KawaiPopupSide,
  KawaiSelectComponent,
  KawaiSelectContentDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectLoadingDirective,
  type KawaiSelectMessagePosition,
  KawaiSelectOptionDirective,
  type KawaiSelectOptionMark,
  type KawaiSelectOptionOverflow,
  type KawaiSelectReadonlyOpen,
  KawaiSwitchComponent,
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
  value: readonly string[];
  placeholder: string;
  hint: string;
  hintPosition: KawaiSelectMessagePosition;
  error: string;
  errorPosition: KawaiSelectMessagePosition;
  optionMark: KawaiSelectOptionMark;
  optionOverflow: KawaiSelectOptionOverflow;
  clearButton: KawaiMultiSelectClearButton;
  clearScope: KawaiMultiSelectClearScope;
  multiple: boolean;
  deselectable: boolean;
  valueOrder: KawaiMultiSelectValueOrder;
  maxLength: number | undefined;
  maxLengthBehavior: KawaiMultiSelectMaxLengthBehavior;
  counter: KawaiMultiSelectCounter | null;
  limitTooltip: boolean;
  selectAll: boolean | KawaiMultiSelectSelectAll;
  selectAllOverflow: KawaiMultiSelectSelectAllOverflow;
  loading: boolean;
  required: boolean;
  readonly: boolean;
  readonlyOpen: KawaiSelectReadonlyOpen;
  disabled: boolean;
  positionSide: KawaiPopupSide;
  render: KawaiPopupRender;
  look: KawaiLook;
  size: KawaiMultiSelectSize;
  motion: KawaiMotion;
  valueChange: (value: readonly string[]) => void;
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
const LAYERS = [
  { id: 'terrain', name: 'Terrain', detail: 'Always on', fixed: true },
  { id: 'climate', name: 'Climate', detail: 'Rain and heat' },
  { id: 'rivers', name: 'Rivers', detail: 'From spring to sea' },
  { id: 'borders', name: 'Borders', detail: 'Who holds what' },
];

const LONG_OPTIONS = [
  'Autosave',
  'A long expedition through the northern mountains, before the river was found',
  'The harbour town',
];

/** Room for the list to open in. */
const room = componentWrapperDecorator(
  (story) => `<div style="min-block-size: 24rem">${story}</div>`,
);

/** Opens the multi-select with this id (or the first one), so axe and the screenshot see its list. */
function openList(id?: string): NonNullable<Story['play']> {
  return async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      `${id ? `[id$="${id}"] ` : ''}[role="combobox"]`,
    );
    if (!trigger) {
      throw new Error('The multi-select is not rendered');
    }

    if (trigger.getAttribute('aria-expanded') !== 'true') {
      trigger.click();
    }
    await waitFor(() => {
      if (trigger.getAttribute('aria-expanded') !== 'true') {
        throw new Error('The multi-select did not open');
      }
    });
  };
}

const props = (args: Args): Record<string, unknown> => ({
  ...args,
  label: labelOptions(args),
});

const meta: Meta<Args> = {
  title: 'Components/Multi-select',
  component: KawaiMultiSelectComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiDropdownComponent,
        KawaiDropdownTriggerDirective,
        KawaiMultiSelectValueDirective,
        KawaiSelectComponent,
        KawaiSelectContentDirective,
        KawaiSelectFooterDirective,
        KawaiSelectHeaderDirective,
        KawaiSelectLoadingDirective,
        KawaiSelectOptionDirective,
        KawaiSwitchComponent,
        KawaiTextFieldComponent,
        ReactiveFormsModule,
      ],
    }),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Biomes',
    options: BIOMES,
    value: ['Desert', 'Taiga'],
    placeholder: '',
    hint: '',
    hintPosition: 'border',
    error: '',
    errorPosition: 'border',
    optionMark: 'checkbox',
    optionOverflow: 'truncate',
    clearButton: false,
    clearScope: 'enabled',
    multiple: true,
    deselectable: false,
    valueOrder: 'chosen',
    maxLength: undefined,
    maxLengthBehavior: 'stop',
    counter: 0,
    limitTooltip: true,
    selectAll: false,
    selectAllOverflow: 'fill',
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
    value: { control: 'object' },
    hintPosition: { control: 'inline-radio', options: ['border', 'below'] },
    errorPosition: { control: 'inline-radio', options: ['border', 'below'] },
    optionMark: { control: 'inline-radio', options: ['check', 'checkbox', 'none'] },
    optionOverflow: { control: 'inline-radio', options: ['truncate', 'wrap'] },
    clearButton: { control: 'inline-radio', options: [false, true, 'always'] },
    clearScope: { control: 'inline-radio', options: ['enabled', 'all'] },
    multiple: { control: 'boolean' },
    deselectable: { control: 'boolean' },
    valueOrder: { control: 'inline-radio', options: ['chosen', 'options'] },
    maxLength: { control: 'number' },
    maxLengthBehavior: { control: 'inline-radio', options: ['stop', 'allow'] },
    counter: {
      description:
        '`counter`: shows once this many are chosen, or a share of the limit (`75%`). `0`: always; `null`: never.',
      control: 'select',
      options: [0, 2, '75%', null],
    },
    limitTooltip: { control: 'boolean' },
    selectAll: { control: 'inline-radio', options: [false, true, 'shown', 'all', 'both'] },
    selectAllOverflow: { control: 'inline-radio', options: ['fill', 'disable'] },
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
      <kawai-multi-select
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
        [clearScope]="clearScope"
        [multiple]="multiple"
        [deselectable]="deselectable"
        [valueOrder]="valueOrder"
        [maxLength]="maxLength"
        [maxLengthBehavior]="maxLengthBehavior"
        [counter]="counter"
        [limitTooltip]="limitTooltip"
        [selectAll]="selectAll"
        [selectAllOverflow]="selectAllOverflow"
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

/** The list stays open while choosing. It opens at the first chosen option. */
export const Open: Story = { tags: ['modes', 'screenshot'], decorators: [room], play: openList() };

/** Nothing chosen yet: `placeholder`, or `strings.placeholder`. */
export const Placeholder: Story = {
  args: { value: [], placeholder: 'Pick where it lands' },
};

/**
 * `maxLength`: a counter in the border, and at the limit the other options fade until one is taken
 * back. Point at one of them, or press it, and a tooltip says why (`limitTooltip`).
 */
export const Limit: Story = {
  tags: ['modes', 'screenshot'],
  args: { value: ['Ocean', 'Tundra', 'Steppe'], maxLength: 3 },
  decorators: [room],
  play: openList(),
};

/** `motion="expressive"`: the options fade out at the limit, and one that is pressed shakes: no. */
export const LimitMotion: Story = {
  args: { value: ['Ocean', 'Tundra'], maxLength: 3, motion: 'expressive' },
  decorators: [room],
  play: openList(),
};

/**
 * `maxLengthBehavior="allow"`: more can be chosen, the counter says how many are over, and the form's
 * own rule says that it is invalid. `counter="75%"` shows it only near the limit.
 */
export const OverLimit: Story = {
  args: {
    value: ['Ocean', 'Tundra', 'Steppe', 'Taiga'],
    maxLength: 3,
    maxLengthBehavior: 'allow',
    counter: '75%',
    hint: 'Three fit on the map',
  },
};

/**
 * `selectAll`: a checkbox over the list for all of it, with a dash while only some are chosen. Ctrl+A
 * in the list presses it too. Disabled options are left alone.
 */
export const SelectAll: Story = {
  tags: ['modes', 'screenshot'],
  decorators: [room],
  render: () => ({
    props: { layers: LAYERS, chosen: ['terrain', 'rivers'] },
    template: `
      <kawai-multi-select label="Layers" selectAll [options]="layers" optionValue="id" optionLabel="name"
        optionDisabled="fixed" [value]="chosen" (valueChange)="chosen = $event" />
    `,
  }),
  play: openList(),
};

/**
 * `selectAllOverflow="disable"`: with less room in `maxLength` than options, "select all" is off, and
 * its tooltip says why. `fill` (default) chooses the first ones up to the limit instead.
 */
export const SelectAllLimit: Story = {
  args: {
    value: ['Ocean'],
    selectAll: true,
    selectAllOverflow: 'disable',
    maxLength: 3,
  },
  decorators: [room],
  play: openList(),
};

/**
 * Buttons of your own, in the popup or anywhere: `chooseAll()`, `chooseNone()` and `toggleAll()`,
 * with `allChosen` and `canToggleAll` for how they look.
 */
export const OwnSelectAll: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES.slice(0, 5), chosen: ['Ocean', 'Tundra'] },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-multi-select #biomes label="Biomes" [options]="options" [value]="chosen"
          (valueChange)="chosen = $event">
          <ng-template kawaiSelectFooter>
            <span style="display: flex; gap: 0.25rem">
              <kawai-button variant="tertiary" size="sm" (click)="biomes.chooseAll()">All</kawai-button>
              <kawai-button variant="tertiary" size="sm" (click)="biomes.chooseNone()">None</kawai-button>
            </span>
          </ng-template>
        </kawai-multi-select>
        <kawai-button variant="primary-hollow" style="justify-self: start" (click)="biomes.toggleAll()">{{ biomes.allChosen() === true ? 'Clear' : 'Choose all' }}</kawai-button>
      </div>
    `,
  }),
};

/**
 * `[multiple]="false"`: at most one, still in an array. The list stays open, and a check at the end
 * takes the place of the checkboxes, which fade first with `motion="expressive"`.
 */
export const OneChoice: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES.slice(0, 5), chosen: ['Tundra'], several: false },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-switch id="several" label="Several" [value]="several" (valueChange)="several = $event" />
        <kawai-multi-select id="one-choice" label="Biomes" motion="expressive" [options]="options"
          [multiple]="several" [value]="chosen" (valueChange)="chosen = $event" />
      </div>
    `,
  }),
  play: openList('one-choice'),
};

/**
 * The field shows the texts while they fit, and once they don't how many are chosen, with all of them
 * in a tooltip. It follows its width. A single text that is too long is cut off instead.
 */
export const ManyChosen: Story = {
  render: () => ({
    props: {
      options: [...BIOMES, 'Everywhere the rain falls in spring and the snow melts late'],
      few: ['Ocean', 'Taiga'],
      several: BIOMES.slice(0, 5),
      one: ['Everywhere the rain falls in spring and the snow melts late'],
    },
    template: `
      <div style="display: grid; gap: 1rem; inline-size: 16rem">
        <kawai-multi-select id="few" label="They fit" [options]="options" [value]="few" />
        <kawai-multi-select id="several" label="They don't" [options]="options" [value]="several" />
        <kawai-multi-select id="one" label="One too long" [options]="options" [value]="one" />
      </div>
    `,
  }),
};

/** The hint and the error, in the border and below, as on the select. */
export const Messages: Story = {
  render: () => ({
    props: { options: BIOMES, chosen: ['Ocean', 'Taiga'] },
    template: `
      <div style="display: grid; gap: 1.5rem">
        <kawai-multi-select label="Biomes" [options]="options" [value]="chosen" hint="Where the planet lands" />
        <kawai-multi-select label="Biomes" [options]="options" error="Choose at least one" />
        <kawai-multi-select label="Biomes" [options]="options" error="Choose at least one: the climate depends on it"
          hint="Where the planet lands" hintPosition="below" errorPosition="below" />
      </div>
    `,
  }),
};

export const Disabled: Story = { args: { disabled: true } };

/** Read-only: filled, and the list doesn't open. */
export const ReadOnly: Story = { args: { readonly: true } };

/** `readonlyOpen="chosen"`: the list opens for looking only, with the chosen options. */
export const ReadOnlyOpen: Story = {
  args: { readonly: true, readonlyOpen: 'chosen' },
  decorators: [room],
  play: openList(),
};

/** `clearButton`: beside the arrow, keeping its space while nothing is chosen. */
export const ClearButton: Story = { args: { clearButton: true } };

/** Some options can't be chosen or taken back (`optionDisabled`); the keyboard still reaches them. */
export const DisabledOptions: Story = {
  decorators: [room],
  render: () => ({
    props: { layers: LAYERS, chosen: ['terrain', 'rivers'] },
    template: `
      <kawai-multi-select label="Layers" [options]="layers" optionValue="id" optionLabel="name"
        optionDisabled="fixed" [value]="chosen" (valueChange)="chosen = $event" />
    `,
  }),
  play: openList(),
};

/** `optionMark`: a checkbox at the start, a check at the end, or no mark. */
export const OptionMarks: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES.slice(0, 4), chosen: ['Ocean', 'Tundra'] },
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem">
        <kawai-multi-select id="mark-check" label="Check" optionMark="check" [options]="options" [value]="chosen" />
        <kawai-multi-select id="mark-none" label="None" optionMark="none" [options]="options" [value]="chosen" />
      </div>
    `,
  }),
  play: openList('mark-check'),
};

/** The list grows with its options to its limit, then cuts them off. */
export const LongOptions: Story = {
  args: { labelText: 'Saves', options: LONG_OPTIONS, value: ['Autosave'], selectAll: true },
  decorators: [
    componentWrapperDecorator((story) => `<div style="inline-size: 12rem">${story}</div>`),
    room,
  ],
  play: openList(),
};

/** `optionOverflow="wrap"`: long options take more lines. */
export const WrappingOptions: Story = {
  ...LongOptions,
  args: { ...LongOptions.args, optionOverflow: 'wrap' },
};

/** No options: `strings.empty`, or your own `kawaiSelectEmpty`. */
export const Empty: Story = {
  args: { options: [], value: [], selectAll: true },
  decorators: [room],
  play: openList(),
};

/**
 * `loading`: options are on their way from your server, below the ones already there. This story
 * stays like that; in `LoadMore` they arrive.
 */
export const Loading: Story = {
  args: { options: BIOMES.slice(0, 3), loading: true },
  decorators: [room],
  play: openList(),
};

/** `motion="expressive"`: the text breathes too. */
export const LoadingMotion: Story = {
  ...Loading,
  args: { ...Loading.args, motion: 'expressive' },
};

/** `kawaiSelectLoading`: your own content while options load, here rows that hold their place. */
export const LoadingTemplate: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES.slice(0, 3) },
    template: `
      <kawai-multi-select label="Biomes" [options]="options" [value]="['Desert']" loading>
        <ng-template kawaiSelectLoading>
          <div style="display: grid; gap: 1rem; padding-block: 0.5rem">
            <span style="inline-size: 40%; block-size: 0.75rem; border-radius: 0.25rem;
              background: var(--kawai-sys-color-surface-active)"></span>
            <span style="inline-size: 60%; block-size: 0.75rem; border-radius: 0.25rem;
              background: var(--kawai-sys-color-surface-active)"></span>
          </div>
        </ng-template>
      </kawai-multi-select>
    `,
  }),
  play: openList(),
};

/**
 * `hasMore` and `loadMore`: near the end of the list your app fetches the next page, with `loading`
 * on until it is there. Scroll down to see it; here a page takes a second. What is chosen stays.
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
        chosen: [77],
        loading: loading,
        load: (): void => {
          loading.set(true);
          setTimeout(() => {
            tracks.update((all) => [...all, ...page(all.length + 1)]);
            loading.set(false);
          }, 1000);
        },
      },
      template: `
        <kawai-multi-select label="Tracks" [options]="tracks()" [knownOptions]="known" optionValue="id"
          optionLabel="title" [hasMore]="tracks().length < 100" [loading]="loading()" [value]="chosen"
          (valueChange)="chosen = $event" (loadMore)="load()" />
      `,
    };
  },
};

/** In a dropdown: its list is nested, so choosing in it keeps the dropdown open. */
export const InDropdown: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES, chosen: ['Tundra'] },
    template: `
      <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="filter">Filter</kawai-button>
      <kawai-dropdown #filter>
        <kawai-multi-select label="Biomes" [options]="options" [value]="chosen"
          (valueChange)="chosen = $event" />
      </kawai-dropdown>
    `,
  }),
};

/**
 * The choice drawn by you (`kawaiMultiSelectValue`), here as tags: nothing in it can be pressed. The
 * other slots are the select's; "All" and "None" in the footer are the app's own buttons.
 */
export const Templates: Story = {
  tags: ['modes'],
  decorators: [room],
  render: () => ({
    props: {
      layers: LAYERS,
      chosen: ['terrain', 'rivers'],
    },
    template: `
      <kawai-multi-select #select label="Layers" [options]="layers" optionValue="id" optionLabel="name"
        optionDisabled="fixed" [value]="chosen" (valueChange)="chosen = $event">
        <ng-template [kawaiMultiSelectValue]="layers" let-picked>
          <span style="display: flex; gap: 0.25rem; overflow: hidden">
            @for (layer of picked; track layer.id) {
              <span style="flex: none; padding-inline: 0.375rem; font-size: 0.875em; border-radius: var(--kawai-sys-radius-sm); background: var(--kawai-sys-color-surface-hover)">{{ layer.name }}</span>
            }
          </span>
        </ng-template>
        <ng-template [kawaiSelectOption]="layers" let-layer>{{ layer.name }}<br /><small>{{ layer.detail }}</small></ng-template>
        <ng-template [kawaiSelectHeader]="layers" let-shown>{{ chosen.length }} of {{ shown.length }} shown</ng-template>
        <ng-template kawaiSelectFooter>
          <span style="display: flex; gap: 0.25rem">
            <kawai-button variant="tertiary" size="sm" (click)="select.chooseAll()">All</kawai-button>
            <kawai-button variant="tertiary" size="sm" (click)="select.chooseNone()">None</kawai-button>
          </span>
        </ng-template>
      </kawai-multi-select>
    `,
  }),
  play: openList(),
};

/** A filter of your own in the header: what was chosen stays while it isn't in the list. */
export const Filtered: Story = {
  decorators: [room],
  render: () => ({
    props: { options: BIOMES, chosen: ['Ocean', 'Taiga'], query: 'de' },
    template: `
      <kawai-multi-select label="Biomes" [value]="chosen" (valueChange)="chosen = $event"
        [knownOptions]="options"
        [options]="options.filter((each) => each.toLowerCase().includes(query.toLowerCase()))">
        <ng-template kawaiSelectHeader>
          <kawai-text-field label="Filter" [value]="query" (valueChange)="query = $event" />
        </ng-template>
      </kawai-multi-select>
    `,
  }),
  play: openList(),
};

/** `kawaiSelectContent` replaces the whole popup; `toggle` leaves it open. */
export const OwnContent: Story = {
  decorators: [room],
  render: () => ({
    props: { layers: LAYERS, chosen: [LAYERS[0], LAYERS[2]] },
    template: `
      <kawai-multi-select label="Layers" [options]="layers" optionLabel="name" [value]="chosen"
        (valueChange)="chosen = $event">
        <ng-template [kawaiSelectContent]="layers" let-all let-isSelected="isSelected" let-toggle="toggle">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; padding: 0.5rem">
            @for (each of all; track each.id) {
              <kawai-button [variant]="isSelected(each) ? 'primary' : 'tertiary'" (click)="toggle(each)">{{ each.name }}</kawai-button>
            }
          </div>
        </ng-template>
      </kawai-multi-select>
    `,
  }),
  play: openList(),
};

/** In a form next to a select: they line up. Leave the empty one to see its error. */
export const InForm: Story = {
  render: () => ({
    props: {
      options: BIOMES,
      biomes: new FormControl<readonly string[]>([], {
        nonNullable: true,
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.required,
      }),
    },
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
        <kawai-select label="Capital" [options]="options" value="Steppe" />
        <kawai-multi-select label="Biomes" [options]="options" [formControl]="biomes" error="Choose at least one" />
      </div>
    `,
  }),
};

/** `sm`, `md` and `lg`, as tall as the select's. `sm` is under the 24px pointer target. */
export const Sizes: Story = {
  tags: ['small-targets', 'screenshot'],
  render: () => ({
    props: { options: BIOMES, chosen: ['Ocean', 'Taiga'] },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-multi-select id="size-sm" size="sm" label="sm" [options]="options" [value]="chosen" clearButton />
        <kawai-multi-select id="size-md" size="md" label="md" [options]="options" [value]="chosen" clearButton />
        <kawai-multi-select id="size-lg" size="lg" label="lg" [options]="options" [value]="chosen" clearButton />
      </div>
      <div style="display: grid; gap: 1rem; margin-block-start: 1rem">
        <kawai-select id="select-sm" size="sm" label="Select sm" [options]="options" value="Ocean" clearButton />
        <kawai-select id="select-md" size="md" label="Select md" [options]="options" value="Ocean" clearButton />
        <kawai-select id="select-lg" size="lg" label="Select lg" [options]="options" value="Ocean" clearButton />
      </div>
    `,
  }),
};

/**
 * `look="glass"`: a frosted, see-through field and list, for a multi-select over an image or a
 * map. At normal contrast it may be hard to read over a busy backdrop; `kawai-contrast="strong"`
 * makes it nearly opaque.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    props: { options: BIOMES.slice(0, 5), chosen: ['Desert', 'Savanna'], harbour: ['Harbour'] },
    template: `
      <div style="display: grid; gap: 1.5rem; justify-self: stretch; min-block-size: 20rem; align-content: start">
        <kawai-multi-select id="glass-readonly" look="glass" [label]="{ text: 'Maps', position: 'border' }"
          [options]="harbour" [value]="harbour" readonly />
        <kawai-multi-select id="glass-multi-select" look="glass" selectAll
          [label]="{ text: 'Biomes', position: 'border' }" [options]="options" [value]="chosen" />
      </div>
    `,
  }),
  play: openList('glass-multi-select'),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: a field and a list with soft shadows and no borders. Read-only ones lie flat. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** The label in the top border, on one line. */
export const LabelInBorder: Story = { args: { labelPosition: 'border' } };

/** The label beside the field, level with the choice. */
export const LabelAtStart: Story = {
  args: { labelPosition: 'start', hint: 'Where the planet lands' },
};

/** Only screen readers get the label. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/** `motion="expressive"`: the list also grows from the field. See `OneChoice` for the checkboxes. */
export const Motion: Story = { args: { motion: 'expressive' } };

/** `provideKawaiDefaults({ multiSelect: { … } })` sets it all once, texts included. */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          multiSelect: {
            optionMark: 'check',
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
    template: `<kawai-multi-select label="Biomes" [options]="options" />`,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `select`
 * and `deselect`. "Select all" is one. With `true` Chrome on Android vibrates for 24 ms. Off by
 * default: switch it on for every control with the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  props: { options: BIOMES },
  template:
    '<kawai-multi-select label="Biomes" selectAll clearButton [options]="options" [haptics]="play" />',
});
