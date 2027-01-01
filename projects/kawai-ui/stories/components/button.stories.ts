import { type Signal, type WritableSignal, computed, signal } from '@angular/core';
import { RouterLink, provideRouter, withDisabledInitialNavigation } from '@angular/router';
import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  KawaiButtonComponent,
  KawaiButtonErrorDirective,
  KawaiButtonLoadingDirective,
  type KawaiButtonOverflow,
  type KawaiButtonSize,
  type KawaiButtonStatus,
  type KawaiButtonStrings,
  KawaiButtonSuccessDirective,
  type KawaiButtonType,
  type KawaiButtonVariant,
  type KawaiButtonWidth,
  type KawaiDeepPartial,
  KawaiTooltipDirective,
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

// The size `CustomSize` and the variant `CustomVariant` add, registered as an app does.
declare module '../../src/lib/ui/components/button/button.model' {
  interface KawaiButtonSizeRegistry {
    xl: true;
  }
  interface KawaiButtonVariantRegistry {
    brand: true;
  }
}

/**
 * No arg may share a name with a member of the component (such as its `content` view child):
 * Storybook copies story props onto the component instance. So the projected text is
 * `buttonText`, not `content`, and the line count of `overflow` is `overflowLineCount`, not
 * `overflowLines`.
 */
interface Args extends LabelArgs {
  buttonText: string;
  variant: KawaiButtonVariant;
  size: KawaiButtonSize;
  width: KawaiButtonWidth;
  /** `overflow`, with `lines` standing for `{ lines: overflowLineCount }`. */
  overflow: 'wrap' | 'truncate' | 'lines';
  overflowLineCount: number;
  disabled: boolean;
  status: KawaiButtonStatus;
  type: KawaiButtonType;
  statusLoading: string;
  statusSuccess: string;
  statusError: string;
  /** Story only: `--kawai-comp-button-label-width`. */
  labelWidth: string;
  clicked: () => void;
}

/** Rebuilds `overflow` from the flattened controls. */
function overflowValue(args: Args): KawaiButtonOverflow {
  return args.overflow === 'lines' ? { lines: args.overflowLineCount } : args.overflow;
}

/** Rebuilds `strings` from the flattened controls; empty ones keep their default. */
function stringsOption(args: Args): KawaiDeepPartial<KawaiButtonStrings> | undefined {
  const status: KawaiDeepPartial<KawaiButtonStrings['status']> = {
    ...(args.statusLoading && { loading: args.statusLoading }),
    ...(args.statusSuccess && { success: args.statusSuccess }),
    ...(args.statusError && { error: args.statusError }),
  };
  return Object.keys(status).length ? { status: status } : undefined;
}

const meta: Meta<Args> = {
  title: 'Components/Button',
  component: KawaiButtonComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonLoadingDirective,
        KawaiButtonSuccessDirective,
        KawaiButtonErrorDirective,
      ],
    }),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: '',
    buttonText: 'Save',
    variant: 'primary',
    size: 'md',
    width: 'content',
    overflow: 'wrap',
    overflowLineCount: 2,
    disabled: false,
    status: 'idle',
    type: 'button',
    statusLoading: '',
    statusSuccess: '',
    statusError: '',
    labelWidth: '',
    clicked: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    labelText: {
      description:
        '`label.text`, or `label` as a shorthand: the optional field label. Empty: none.',
    },
    buttonText: { description: 'Story only: the projected content of the button.' },
    variant: {
      description:
        '`variant`: what the button is for; every built-in look has the same ones. At most one `primary` per view; `danger` and `danger-hollow` for destructive actions.',
      control: 'select',
      options: [
        'primary',
        'primary-hollow',
        'secondary',
        'secondary-hollow',
        'danger',
        'danger-hollow',
        'tertiary',
        'bare',
      ],
    },
    size: {
      description:
        '`size`: a name from `button.sizes`. Built in: `sm`, `md`, `lg`, and `none` (for `bare`).',
      control: 'inline-radio',
      options: ['sm', 'md', 'lg', 'none'],
    },
    width: {
      description:
        '`width`: `content` (default), `full`, or a CSS width such as `12rem`. Never wider than the container.',
      control: 'text',
    },
    overflow: {
      description:
        '`overflow`: content wider than the button wraps (`wrap`), stays on one line (`truncate`), or takes at most `overflowLineCount` lines (`{ lines }`). Cut off, its full text opens in a tooltip.',
      control: 'inline-radio',
      options: ['wrap', 'truncate', 'lines'],
    },
    overflowLineCount: {
      description: '`overflow.lines`, when `overflow` is `lines`.',
      control: { type: 'number', min: 1, step: 1 },
    },
    disabled: { description: '`disabled`: focusable (`aria-disabled`), but does nothing.' },
    status: {
      description: '`status`, owned by the parent. Only `loading` blocks clicks.',
      control: 'inline-radio',
      options: ['idle', 'loading', 'success', 'error'],
    },
    type: {
      description: '`type` of the inner button. `button` unless set.',
      control: 'inline-radio',
      options: ['button', 'submit', 'reset'],
    },
    statusLoading: {
      description: '`strings.status.loading`: announced on loading. Empty keeps `Loading`.',
    },
    statusSuccess: {
      description: '`strings.status.success`: announced on success. Empty keeps `Done`.',
    },
    statusError: {
      description: '`strings.status.error`: announced on error. Empty keeps `Failed`.',
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-button-label-width`, for `label.position: start`. Empty fits the text.',
    },
  },
  render: (args) => ({
    props: {
      ...args,
      label: args.labelText ? labelOptions(args) : undefined,
      strings: stringsOption(args),
      overflowOption: overflowValue(args),
    },
    template: `
      <kawai-button
        [style.--kawai-comp-button-label-width]="labelWidth || null"
        [label]="label"
        [variant]="variant"
        [size]="size"
        [width]="width"
        [overflow]="overflowOption"
        [disabled]="disabled"
        [status]="status"
        [type]="type"
        [strings]="strings"
        (clicked)="clicked()"
      >
        {{ buttonText }}
      </kawai-button>
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/** The default variant is `primary`: filled, for the main action. */
export const Default: Story = { tags: ['modes', 'screenshot'] };

/** Filled: the one main action of a view. */
export const Primary: Story = { args: { variant: 'primary' } };

/** Text only: the quietest action, e.g. next to a primary one. */
export const Tertiary: Story = { args: { variant: 'tertiary' } };

/** Every built-in variant: filled and outlined (`-hollow`) in each color, then the quiet ones. */
export const Variants: Story = {
  tags: ['screenshot'],
  render: (args) => ({
    props: args,
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 0.5rem">
        <kawai-button id="variant-primary" variant="primary" (clicked)="clicked()">Primary</kawai-button>
        <kawai-button id="variant-primary-hollow" variant="primary-hollow" (clicked)="clicked()">Primary hollow</kawai-button>
        <kawai-button id="variant-secondary" variant="secondary" (clicked)="clicked()">Secondary</kawai-button>
        <kawai-button id="variant-secondary-hollow" variant="secondary-hollow" (clicked)="clicked()">Secondary hollow</kawai-button>
        <kawai-button id="variant-danger" variant="danger" (clicked)="clicked()">Danger</kawai-button>
        <kawai-button id="variant-danger-hollow" variant="danger-hollow" (clicked)="clicked()">Danger hollow</kawai-button>
        <kawai-button id="variant-tertiary" variant="tertiary" (clicked)="clicked()">Tertiary</kawai-button>
        <kawai-button id="variant-bare" variant="bare" size="none" (clicked)="clicked()">Bare</kawai-button>
      </div>
    `,
  }),
};

/**
 * `danger` and `danger-hollow` for destructive actions: filled for the main one ("Delete
 * account"), outlined for quieter ones. A link takes them too. Disabled still wins.
 */
export const Danger: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap">
        <kawai-button id="danger-filled" variant="danger" (clicked)="clicked()">Delete account</kawai-button>
        <kawai-button id="danger-hollow" variant="danger-hollow" (clicked)="clicked()">Remove</kawai-button>
        <a kawai-button id="danger-link" variant="danger-hollow" href="#leave">Leave team</a>
        <kawai-button variant="danger" disabled>Delete account</kawai-button>
      </div>
    `,
  }),
};

/**
 * `bare` with size `none`: a button with no fill, border or padding, in the color and font of
 * the text around it, for making an icon or a word clickable. It keeps the focus ring, keyboard,
 * `disabled` and the statuses of every button. It may be smaller than the 24px pointer target
 * WCAG 2.5.8 asks for: give it room, or use it where that is acceptable.
 */
export const Bare: Story = {
  render: (args) => ({
    props: args,
    template: `
      <p style="margin: 0">
        Your draft was saved.
        <kawai-button id="bare-word" variant="bare" size="none" (clicked)="clicked()">Undo</kawai-button>
        or
        <kawai-button variant="bare" size="none" aria-label="Close message" (clicked)="clicked()">×</kawai-button>
      </p>
    `,
  }),
};

/**
 * `look="glass"`: a frosted, see-through face in the text color, for buttons over an image or a
 * busy background: `success` and `error` turn into the solid status fill, and disabled stays glass,
 * dimmed.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap">
        <kawai-button id="glass-button" look="glass" variant="secondary-hollow" (clicked)="clicked()">Save</kawai-button>
        <a kawai-button id="glass-link" look="glass" variant="secondary-hollow" href="#glass">Open</a>
        <kawai-button look="glass" variant="secondary-hollow" status="loading">Save</kawai-button>
        <kawai-button look="glass" variant="secondary-hollow" status="success">Save</kawai-button>
        <kawai-button look="glass" variant="secondary-hollow" status="error">Save</kawai-button>
        <kawai-button look="glass" variant="secondary-hollow" disabled>Save</kawai-button>
      </div>
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/**
 * Every variant in `look="glass"`: a filled one keeps its color, a little see-through; an outlined one
 * is clear glass with its text in the text color and only its line in the button's. A text button is
 * flat in every state, disabled and failed (the last row) included.
 */
export const GlassVariants: Story = {
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, max-content); gap: 0.75rem">
        <kawai-button id="glass-primary" look="glass">Generate</kawai-button>
        <kawai-button id="glass-primary-hollow" look="glass" variant="primary-hollow">Preview</kawai-button>
        <kawai-button look="glass" variant="tertiary">Cancel</kawai-button>
        <kawai-button id="glass-disabled" look="glass" disabled>Generate</kawai-button>
        <kawai-button id="glass-secondary" look="glass" variant="secondary">Duplicate</kawai-button>
        <kawai-button look="glass" variant="secondary-hollow">Rename</kawai-button>
        <kawai-button look="glass" variant="bare">Skip</kawai-button>
        <kawai-button look="glass" status="loading">Generate</kawai-button>
        <kawai-button id="glass-danger" look="glass" variant="danger">Delete</kawai-button>
        <kawai-button id="glass-danger-hollow" look="glass" variant="danger-hollow">Remove</kawai-button>
        <kawai-button look="glass" status="success">Generate</kawai-button>
        <kawai-button look="glass" status="error">Generate</kawai-button>
        <kawai-button id="glass-text-disabled" look="glass" variant="tertiary" disabled>Cancel</kawai-button>
        <kawai-button id="glass-text-error" look="glass" variant="tertiary" status="error">Cancel</kawai-button>
        <kawai-button id="glass-bare-disabled" look="glass" variant="bare" disabled>Skip</kawai-button>
        <kawai-button id="glass-bare-error" look="glass" variant="bare" status="error">Skip</kawai-button>
      </div>
    `,
  }),
};

/** The same under strong contrast: filled buttons turn opaque, and every outline is clear. */
export const GlassVariantsStrong: Story = strongGlassStory(GlassVariants);

/**
 * `look="raised"`: soft shadows in place of borders; a filled button darkens a little to the bottom. Disabled ones lie
 * flat.
 */
export const Raised: Story = { ...raisedStory(GlassVariants), tags: ['screenshot'] };

/**
 * Apps define their own variants in `provideKawaiDefaults({ looks: { plain: { button } } })`. The
 * states a variant leaves out (here loading and success) follow its own colors; disabled and error
 * look as in the default variant. With `extends`, all of them come from the variant it names.
 * Register the name for type checking: `declare module 'kawai-ui' { interface
 * KawaiButtonVariantRegistry { brand: true } }`.
 */
export const CustomVariant: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          looks: {
            plain: {
              button: {
                brand: {
                  background: 'var(--kawai-sys-color-success)',
                  borderColor: 'var(--kawai-sys-color-success)',
                  color: 'var(--kawai-sys-color-on-success)',
                  hover: {
                    background: 'var(--kawai-sys-color-text)',
                    borderColor: 'var(--kawai-sys-color-text)',
                    color: 'var(--kawai-sys-color-surface)',
                  },
                },
              },
            },
          },
        }),
      ],
    }),
  ],
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button id="variant-brand" variant="brand" (clicked)="clicked()">Publish</kawai-button>
        <kawai-button variant="brand" status="loading">Publish</kawai-button>
        <kawai-button variant="brand" status="error">Publish</kawai-button>
      </div>
    `,
  }),
};

/**
 * `<a kawai-button>` styles the app's own link, so `routerLink`, `href` and `target` work as
 * usual. `variant`, `size`, `width` and `disabled` apply; a disabled link keeps its focus and
 * doesn't navigate.
 */
export const Links: Story = {
  decorators: [
    applicationConfig({ providers: [provideRouter([], withDisabledInitialNavigation())] }),
    moduleMetadata({ imports: [RouterLink] }),
  ],
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <a kawai-button variant="primary" routerLink="/">Get started</a>
        <a kawai-button href="https://angular.dev" target="_blank">Angular docs</a>
        <a kawai-button variant="tertiary" href="#pricing">Pricing</a>
        <a kawai-button href="#archive" disabled>Archive</a>
      </div>
    `,
  }),
};

/**
 * The built-in sizes. Each sets height, padding, font size and radius, never the width (see
 * Widths); `sm` stays 24px tall (WCAG 2.5.8).
 */
export const Sizes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button size="sm">Small</kawai-button>
        <kawai-button size="md">Medium</kawai-button>
        <kawai-button size="lg">Large</kawai-button>
        <a kawai-button size="lg" variant="primary" href="#signup">Large link</a>
      </div>
    `,
  }),
};

/**
 * Apps define their own sizes, or change the built-in ones, in
 * `provideKawaiDefaults({ button: { sizes } })`. Fields left out of a new size come from `md`. A
 * `--kawai-comp-button-*` token still wins over a size: the last button sets
 * `--kawai-comp-button-radius`.
 */
export const CustomSize: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          button: {
            sizes: {
              xl: { minSize: '3rem', paddingX: '1.5rem', fontSize: '1.125rem' },
              sm: { fontSize: 'var(--kawai-sys-font-size-md)' },
            },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button size="sm">Small, bigger text</kawai-button>
        <kawai-button id="size-xl" size="xl" variant="primary">Extra large</kawai-button>
        <kawai-button id="size-pill" size="xl" style="--kawai-comp-button-radius: 999px">Pill</kawai-button>
      </div>
    `,
  }),
};

/**
 * `width`: `content` (default) sizes the button to its content; `full` fills the container; any
 * CSS width (`12rem`, `50%`) sets it. A percentage is of the container, on a button and a link
 * alike (the dashed box). A button is never wider than its container: in the narrow box, the
 * `16rem` button shrinks and its content wraps. In a grid like this one, a button keeps its own
 * width instead of stretching across the row. Set it app-wide or per section with
 * `provideKawaiDefaults({ button: { width } })`; an instance's own `width` always wins.
 */
export const Widths: Story = {
  render: () => ({
    template: `
      <div id="widths" style="display: grid; gap: 0.75rem; max-inline-size: 28rem">
        <kawai-button id="width-content">Content</kawai-button>
        <kawai-button id="width-full" width="full" variant="primary">Full</kawai-button>
        <kawai-button id="width-fixed" width="12rem">12rem</kawai-button>
        <a kawai-button id="width-link" width="full" variant="tertiary" href="#all">Full link</a>
        <div id="width-block" style="display: block; padding: 0.5rem; outline: 1px dashed var(--kawai-sys-color-border)">
          <kawai-button id="width-percent" width="50%">Half</kawai-button>
          <a kawai-button id="width-percent-link" width="50%" variant="tertiary" href="#half">Half link</a>
        </div>
        <div id="width-narrow" style="inline-size: 10rem; padding: 0.5rem; outline: 1px dashed var(--kawai-sys-color-border)">
          <kawai-button id="width-clamped" width="16rem">Wider than the box</kawai-button>
        </div>
      </div>
    `,
  }),
};

/**
 * An optional field label above the button. It joins the accessible name before the content:
 * "Avatar, Upload file".
 */
export const WithLabel: Story = {
  args: { labelText: 'Avatar', buttonText: 'Upload file' },
};

/**
 * A label longer than the button: the field is as wide as the label, the button keeps its own
 * width. Only where the container is narrower than the label does it truncate, with the full
 * text in a tooltip on hover and while the button has keyboard focus.
 */
export const LongLabel: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 1.5rem; justify-items: start">
        <kawai-button id="long-label" label="Profile photo for this account">Upload</kawai-button>
        <div id="long-label-box" style="inline-size: 10rem; outline: 1px dashed var(--kawai-sys-color-border)">
          <kawai-button id="long-label-clipped" label="Profile photo for this account">Upload</kawai-button>
        </div>
      </div>
    `,
  }),
};

/**
 * Content that isn't words (`×`, an icon) gets its name from `aria-label`. With a field label, the
 * label still comes first: screen readers hear "Avatar, Remove avatar".
 */
export const AriaLabel: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 1.5rem; align-items: end">
        <kawai-button variant="tertiary" aria-label="Close dialog">×</kawai-button>
        <kawai-button label="Avatar" aria-label="Remove avatar">×</kawai-button>
      </div>
    `,
  }),
};

/** `label.position: 'start'` puts the label beside the button, as in a form layout. */
export const LabelAtStart: Story = {
  tags: ['modes'],
  args: {
    labelText: 'Avatar',
    buttonText: 'Upload file',
    labelPosition: 'start',
    labelWidth: '6rem',
  },
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = {
  args: { labelText: 'Files', labelPosition: 'hidden' },
};

/**
 * Disabled buttons stay focusable (`aria-disabled`), so hover and keyboard focus can show a
 * tooltip saying why, and screen readers hear it as the button's description. Clicks and form
 * submits do nothing, and the click stops at the button as on a native disabled one: page-level
 * "click outside" listeners see it only in the capture phase or on `pointerdown`.
 */
export const Disabled: Story = {
  decorators: [moduleMetadata({ imports: [KawaiTooltipDirective] })],
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button variant="primary" disabled kawaiTooltip="Fill in every field first" (clicked)="clicked()">
          Submit
        </kawai-button>
        <kawai-button disabled kawaiTooltip="Nothing to export yet" (clicked)="clicked()">
          Export
        </kawai-button>
        <kawai-button variant="tertiary" disabled kawaiTooltip="Already at the first page" (clicked)="clicked()">
          Back
        </kawai-button>
      </div>
    `,
  }),
};

/**
 * Inside a `<fieldset disabled>` the inner buttons are natively disabled (the browser takes them
 * out of the tab order), and look like disabled buttons whatever their status.
 */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 1.5rem; align-items: center">
        <fieldset disabled style="display: flex; gap: 0.5rem; margin: 0; padding: 0.5rem; border: 0">
          <legend style="padding: 0">Shipping</legend>
          <kawai-button id="fieldset-primary" variant="primary">Save</kawai-button>
          <kawai-button id="fieldset-secondary" status="error">Retry</kawai-button>
          <kawai-button id="fieldset-loading" status="loading">Send</kawai-button>
        </fieldset>
        <kawai-button id="disabled-primary" variant="primary" disabled>Save</kawai-button>
        <kawai-button id="disabled-secondary" disabled>Retry</kawai-button>
      </div>
    `,
  }),
};

/**
 * While loading, the content turns transparent (the button keeps its width and its name) and a
 * spinner sits in its place. Clicks and form submits do nothing; "Loading" is announced once.
 */
export const Loading: Story = { args: { status: 'loading' } };

/** A ✓ in the variant's own colors. Still clickable. */
export const Success: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button variant="primary" status="success">Save</kawai-button>
        <kawai-button status="success">Save</kawai-button>
        <kawai-button variant="tertiary" status="success">Save</kawai-button>
      </div>
    `,
  }),
};

/**
 * A ! in the error color. Still clickable, so the user can retry at once. The mark doesn't say
 * what went wrong: show the app's own message in text too (see Save cycle).
 */
export const ErrorStatus: Story = {
  name: 'Error',
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button variant="primary" status="error">Save</kawai-button>
        <kawai-button status="error">Save</kawai-button>
        <kawai-button variant="tertiary" status="error">Save</kawai-button>
      </div>
    `,
  }),
};

/**
 * `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` replace the status content.
 * Status content wider than the button's own content widens the button while it shows (last
 * button); the built-in marks never do.
 */
export const CustomStatusContent: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button variant="primary" status="loading">
          Save changes
          <ng-template kawaiButtonLoading>Saving…</ng-template>
        </kawai-button>
        <kawai-button status="success">
          Save changes
          <ng-template kawaiButtonSuccess>Saved</ng-template>
        </kawai-button>
        <kawai-button status="error">
          Save changes
          <ng-template kawaiButtonError let-status>Retry</ng-template>
        </kawai-button>
        <kawai-button id="wide-status" status="loading">
          Save
          <ng-template kawaiButtonLoading>Saving your changes…</ng-template>
        </kawai-button>
      </div>
    `,
  }),
};

/**
 * The parent owns `status`: click → `loading` → `success` or `error` (every other save fails)
 * → `idle`. After an error, the button points at the app's own error message with
 * `aria-describedby`.
 */
export const SaveCycle: Story = {
  render: (args) => {
    const status: WritableSignal<KawaiButtonStatus> = signal<KawaiButtonStatus>('idle');
    const failNext: WritableSignal<boolean> = signal<boolean>(false);
    const failed: Signal<boolean> = computed<boolean>(() => status() === 'error');
    // A click during the success window starts a new save: the pending reset must not cut it.
    let reset: ReturnType<typeof setTimeout> | undefined;
    return {
      props: {
        ...args,
        status: status,
        failed: failed,
        save: (): void => {
          args.clicked();
          clearTimeout(reset);
          status.set('loading');
          setTimeout(() => {
            const fail = failNext();
            failNext.set(!fail);
            status.set(fail ? 'error' : 'success');
            if (!fail) {
              reset = setTimeout(() => {
                status.set('idle');
              }, 2000);
            }
          }, 1500);
        },
      },
      template: `
        <div style="display: flex; gap: 0.75rem; align-items: center">
          <kawai-button
            variant="primary"
            [status]="status()"
            [aria-describedby]="failed() ? 'save-error' : undefined"
            (clicked)="save()"
          >
            Save
          </kawai-button>
          <span id="save-error" [hidden]="!failed()">Saving failed. Check your connection and try again.</span>
        </div>
      `,
    };
  },
};

/** By default (`overflow: 'wrap'`) the content wraps when the button is narrower than it. */
export const LongContent: Story = {
  args: { buttonText: 'Save the document and notify every reviewer on the list' },
  decorators: [
    componentWrapperDecorator((story) => `<div style="inline-size: 14rem">${story}</div>`),
  ],
};

/**
 * `overflow`: `truncate` keeps the content on one line, cut off with an ellipsis; `{ lines: 2 }`
 * lets it wrap onto two lines, the second cut off. While cut off, the full text opens in a
 * tooltip on hover or keyboard focus. For buttons in tight rows.
 */
export const Overflow: Story = {
  args: { buttonText: 'Save the document and notify every reviewer on the list, then close it' },
  render: (args) => ({
    props: { ...args, twoLines: { lines: 2 } },
    template: `
      <div style="display: grid; gap: 0.5rem; inline-size: 14rem">
        <kawai-button id="overflow-wrap" [variant]="variant" (clicked)="clicked()">{{ buttonText }}</kawai-button>
        <kawai-button id="overflow-truncate" overflow="truncate" [variant]="variant" (clicked)="clicked()">{{ buttonText }}</kawai-button>
        <kawai-button id="overflow-lines" [overflow]="twoLines" [variant]="variant" (clicked)="clicked()">{{ buttonText }}</kawai-button>
      </div>
    `,
  }),
};

/** `type="submit"` submits its form; without it, a button never submits by accident. */
export const SubmitInForm: Story = {
  render: (args) => {
    const sent: WritableSignal<string> = signal<string>('');
    return {
      props: {
        ...args,
        sent: sent,
        submit: (event: SubmitEvent, field: HTMLInputElement): void => {
          event.preventDefault();
          sent.set(field.value);
        },
      },
      template: `
        <form style="display: flex; gap: 0.5rem; align-items: end" (submit)="submit($event, email)">
          <label style="display: grid; gap: 0.25rem">
            Email
            <input #email type="email" value="ada@example.com" />
          </label>
          <kawai-button type="submit" variant="primary">Subscribe</kawai-button>
          <kawai-button type="reset" variant="tertiary">Reset</kawai-button>
        </form>
        <p aria-live="polite">{{ sent() ? 'Subscribed ' + sent() : '' }}</p>
      `,
    };
  },
};

/**
 * App-wide defaults: every button below is `primary` and `sm` and announces its status in
 * German, set once with `provideKawaiDefaults()`.
 */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          button: {
            variant: 'primary',
            size: 'sm',
            strings: {
              status: { loading: 'Lädt', success: 'Gespeichert', error: 'Fehlgeschlagen' },
            },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button>Speichern</kawai-button>
        <kawai-button status="loading">Speichern</kawai-button>
        <kawai-button variant="secondary">Abbrechen</kawai-button>
      </div>
    `,
  }),
};

/**
 * `motion`: `none` (nothing moves), `subtle` (the default: colors fade) and `expressive`, which
 * also shrinks the button a little while pressed, draws the success check and shakes once on
 * error. Set it for every component with the shared `provideKawaiDefaults({ motion })` key, or
 * for buttons with `button.motion`. Reduced motion turns it all off.
 */
export const Motion: Story = {
  render: () => ({
    props: { status: 'idle' as KawaiButtonStatus },
    template: `
      <div style="display: grid; gap: 1rem; justify-items: start">
        <div role="group" aria-label="Status" style="display: flex; gap: 0.5rem">
          <button type="button" (click)="status = 'idle'">Idle</button>
          <button type="button" (click)="status = 'loading'">Loading</button>
          <button type="button" (click)="status = 'success'">Success</button>
          <button type="button" (click)="status = 'error'">Error</button>
        </div>
        <kawai-button id="motion-none" motion="none" [status]="status">None</kawai-button>
        <kawai-button id="motion-subtle" motion="subtle" [status]="status">Subtle</kawai-button>
        <kawai-button id="motion-expressive" motion="expressive" [status]="status">Expressive</kawai-button>
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `press`.
 * Never while disabled or loading, nor on a link. With `true` Chrome on Android vibrates for 24
 * ms. Off by default: switch it on for every control with the shared
 * `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: '<div><kawai-button [haptics]="play">Save</kawai-button></div>',
});
