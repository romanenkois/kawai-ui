import { computed, signal, type Signal, type WritableSignal } from '@angular/core';
import { provideRouter, RouterLink, withDisabledInitialNavigation } from '@angular/router';
import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  ButtonComponent,
  ButtonErrorDirective,
  ButtonLoadingDirective,
  ButtonSuccessDirective,
  provideKawaiDefaults,
  TooltipDirective,
  type ButtonStatus,
  type ButtonStatusLabels,
  type ButtonType,
  type ButtonVariant,
  type KawaiDeepPartial,
} from '../../src/public-api';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  labelOptions,
  type LabelArgs,
} from '../shared/label-controls';

/**
 * No arg may share a name with a member of the component (such as its `content` view child):
 * Storybook copies story props onto the component instance. So the projected text is
 * `buttonText`, not `content`.
 */
interface Args extends LabelArgs {
  buttonText: string;
  variant: ButtonVariant;
  size: string;
  disabled: boolean;
  status: ButtonStatus;
  type: ButtonType;
  statusLoading: string;
  statusSuccess: string;
  statusError: string;
  /** Story only: `--kawai-comp-button-label-width`. */
  labelWidth: string;
  clicked: () => void;
}

/** Rebuilds `statusLabels` from the flattened controls; empty ones keep their default. */
function statusLabels(args: Args): KawaiDeepPartial<ButtonStatusLabels> | undefined {
  const labels: KawaiDeepPartial<ButtonStatusLabels> = {
    ...(args.statusLoading && { loading: args.statusLoading }),
    ...(args.statusSuccess && { success: args.statusSuccess }),
    ...(args.statusError && { error: args.statusError }),
  };
  return Object.keys(labels).length ? labels : undefined;
}

const meta: Meta<Args> = {
  title: 'Components/Button',
  component: ButtonComponent,
  decorators: [
    moduleMetadata({
      imports: [ButtonLoadingDirective, ButtonSuccessDirective, ButtonErrorDirective],
    }),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: '',
    buttonText: 'Save',
    variant: 'secondary',
    size: 'md',
    disabled: false,
    status: 'default',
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
      description: '`variant`: emphasis by role. At most one `primary` per view.',
      control: 'inline-radio',
      options: ['primary', 'secondary', 'tertiary'],
    },
    size: {
      description: '`size`: a name from `button.sizes`. Built in: `sm`, `md`, `lg`.',
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
    },
    disabled: { description: '`disabled`: focusable (`aria-disabled`), but does nothing.' },
    status: {
      description: '`status`, owned by the parent. Only `loading` blocks clicks.',
      control: 'inline-radio',
      options: ['default', 'loading', 'success', 'error'],
    },
    type: {
      description: '`type` of the inner button. `button` unless set.',
      control: 'inline-radio',
      options: ['button', 'submit', 'reset'],
    },
    statusLoading: {
      description: '`statusLabels.loading`: announced on loading. Empty keeps `Loading`.',
    },
    statusSuccess: {
      description: '`statusLabels.success`: announced on success. Empty keeps `Done`.',
    },
    statusError: {
      description: '`statusLabels.error`: announced on error. Empty keeps `Failed`.',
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
      statusLabels: statusLabels(args),
    },
    template: `
      <kawai-button
        [style.--kawai-comp-button-label-width]="labelWidth || null"
        [label]="label"
        [variant]="variant"
        [size]="size"
        [disabled]="disabled"
        [status]="status"
        [type]="type"
        [statusLabels]="statusLabels"
        (clicked)="clicked()"
      >
        {{ buttonText }}
      </kawai-button>
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/** The default variant is `secondary`: outlined, for most actions. */
export const Default: Story = {};

/** Filled: the one main action of a view. */
export const Primary: Story = { args: { variant: 'primary' } };

/** Text only: the quietest action, e.g. next to a primary one. */
export const Tertiary: Story = { args: { variant: 'tertiary' } };

/** The three variants side by side, as a view would use them. */
export const Variants: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 0.5rem; align-items: center">
        <kawai-button variant="primary" (clicked)="clicked()">Save</kawai-button>
        <kawai-button (clicked)="clicked()">Save as draft</kawai-button>
        <kawai-button variant="tertiary" (clicked)="clicked()">Cancel</kawai-button>
      </div>
    `,
  }),
};

/**
 * `<a kawai-button>` styles the app's own link, so `routerLink`, `href` and `target` work as
 * usual. `variant`, `size` and `disabled` apply; a disabled link keeps its focus and doesn't
 * navigate.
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
 * The built-in sizes. Each sets height, padding, font size and radius; `sm` stays 24px tall
 * (WCAG 2.5.8).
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
 * Apps define their own sizes, or change the built-in ones, in `provideKawaiDefaults({ button:
 * { sizes } })`. Fields left out of a new size come from `md`. A `--kawai-comp-button-*` token
 * still wins over a size: the last button sets `--kawai-comp-button-radius`.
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
        <kawai-button size="xl" variant="primary">Extra large</kawai-button>
        <kawai-button size="xl" style="--kawai-comp-button-radius: 999px">Pill</kawai-button>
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

/** `label.position: 'start'` puts the label beside the button, as in a form layout. */
export const LabelAtStart: Story = {
  args: {
    labelText: 'Avatar',
    buttonText: 'Upload file',
    labelPosition: 'start',
    labelWidth: '6rem',
  },
};

/**
 * Disabled buttons stay focusable (`aria-disabled`), so hover and keyboard focus can show a
 * tooltip saying why. Clicks and form submits do nothing.
 */
export const Disabled: Story = {
  decorators: [moduleMetadata({ imports: [TooltipDirective] })],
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
 * While loading, the content turns transparent (the button keeps its size and its name) and a
 * spinner sits over it. Clicks and form submits do nothing; "Loading" is announced once.
 */
export const Loading: Story = { args: { status: 'loading' } };

/** A ✓ in the success color: the filled variant fills with it. Still clickable. */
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

/** `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` replace the status content. */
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
      </div>
    `,
  }),
};

/**
 * The parent owns `status`: click → `loading` → `success` or `error` (every other save fails)
 * → `default`. After an error, the button points at the app's own error message with
 * `aria-describedby`.
 */
export const SaveCycle: Story = {
  render: (args) => {
    const status: WritableSignal<ButtonStatus> = signal<ButtonStatus>('default');
    const failNext: WritableSignal<boolean> = signal<boolean>(false);
    const failed: Signal<boolean> = computed<boolean>(() => status() === 'error');
    return {
      props: {
        ...args,
        status,
        failed,
        save: (): void => {
          args.clicked();
          status.set('loading');
          setTimeout(() => {
            const fail = failNext();
            failNext.set(!fail);
            status.set(fail ? 'error' : 'success');
            if (!fail) {
              setTimeout(() => {
                status.set('default');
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

/** The library doesn't truncate the content: it wraps when the button is narrower than it. */
export const LongContent: Story = {
  args: { buttonText: 'Save the document and notify every reviewer on the list' },
  decorators: [
    componentWrapperDecorator((story) => `<div style="inline-size: 14rem">${story}</div>`),
  ],
};

/** `type="submit"` submits its form; without it, a button never submits by accident. */
export const SubmitInForm: Story = {
  render: (args) => {
    const sent: WritableSignal<string> = signal<string>('');
    return {
      props: {
        ...args,
        sent,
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
            statusLabels: { loading: 'Lädt', success: 'Gespeichert', error: 'Fehlgeschlagen' },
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
