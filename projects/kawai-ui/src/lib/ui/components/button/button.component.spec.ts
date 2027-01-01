import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterLink, provideRouter } from '@angular/router';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import {
  KawaiButtonErrorDirective,
  KawaiButtonLoadingDirective,
  KawaiButtonSuccessDirective,
} from './button-templates.directive';
import { KawaiButtonComponent } from './button.component';
import { KawaiButtonSize, KawaiButtonStatus, KawaiButtonWidth } from './button.model';

// The names the tests register, as an app does. `giant` is registered but given values nowhere.
declare module './button.model' {
  interface KawaiButtonSizeRegistry {
    xl: true;
    huge: true;
    giant: true;
  }
  interface KawaiButtonVariantRegistry {
    cta: true;
    plain: true;
    loop: true;
    other: true;
    ghost: true;
  }
}

/**
 * A local level under the app level. It sets the shared `label` key (which `button.label`
 * beats), changes one field of a built-in size and adds a custom one.
 */
@Component({
  template: `
    <kawai-button id="plain" (clicked)="clicks = clicks + 1">Save</kawai-button>
    <kawai-button id="labelled" label="Name">Choose</kawai-button>
    <kawai-button
      id="own"
      variant="tertiary"
      size="lg"
      [label]="{ text: 'Avatar', align: 'end', position: 'start' }"
      [status]="status()"
      [disabled]="disabled()"
      (clicked)="clicks = clicks + 1"
    >
      Upload file
      <ng-template kawaiButtonLoading let-current>Saving ({{ current }})</ng-template>
      <ng-template kawaiButtonSuccess let-current>Saved ({{ current }})</ng-template>
      <ng-template kawaiButtonError let-current>Not saved ({{ current }})</ng-template>
    </kawai-button>
    <kawai-button
      id="sized"
      [size]="size()"
      [strings]="{ status: { error: 'Nicht gespeichert' } }"
      [status]="status()"
    >
      Sized
    </kawai-button>
    <kawai-button
      id="native"
      aria-expanded="false"
      aria-controls="menu"
      aria-haspopup="menu"
      [aria-describedby]="describedBy()"
      disabled="false"
    >
      Options
      <ng-template kawaiButtonError>Retry</ng-template>
    </kawai-button>
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <kawai-button id="submit" type="submit" [status]="status()" [disabled]="disabled()">
        Send
      </kawai-button>
    </form>
    <span id="menu">Menu</span>
    <span id="error-message">Saving failed.</span>
    <kawai-button id="danger" variant="danger">Delete</kawai-button>
    <kawai-button id="full" width="full">Wide</kawai-button>
    <kawai-button id="fixed" [width]="width()">Fixed</kawai-button>
    <kawai-button id="icon" aria-label="Close dialog">×</kawai-button>
    <kawai-button id="icon-labelled" label="Avatar" aria-label=" Remove ">×</kawai-button>
    <kawai-button id="reason" disabled kawaiTooltip="Fill in every field first"
      >Submit</kawai-button
    >
  `,
  imports: [
    KawaiButtonComponent,
    KawaiButtonLoadingDirective,
    KawaiButtonSuccessDirective,
    KawaiButtonErrorDirective,
    KawaiTooltipDirective,
  ],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      button: {
        label: { truncate: false },
        sizes: { sm: { fontSize: '11px' }, xl: { minSize: '3rem' } },
      },
    }),
  ],
})
class HostComponent {
  clicks = 0;
  submits = 0;
  readonly status = signal<KawaiButtonStatus>('idle');
  readonly disabled = signal<boolean>(false);
  readonly size = signal<KawaiButtonSize>('sm');
  readonly width = signal<KawaiButtonWidth>('12rem');
  readonly describedBy = signal<string | undefined>(undefined);
}

describe('KawaiButtonComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function host(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function button(id: string): HTMLButtonElement {
    const element = host(id).querySelector<HTMLButtonElement>('button');
    if (!element) {
      throw new Error(`#${id} button not rendered`);
    }
    return element;
  }
  function label(id: string): HTMLElement {
    const element = host(id).querySelector<HTMLElement>('.label');
    if (!element) {
      throw new Error(`#${id} .label not rendered`);
    }
    return element;
  }
  function statusRegion(id: string): HTMLElement {
    const element = host(id).querySelector<HTMLElement>('[role="status"]');
    if (!element) {
      throw new Error(`#${id} status region not rendered`);
    }
    return element;
  }
  function overlay(id: string): HTMLElement | null {
    return host(id).querySelector<HTMLElement>('.status');
  }
  function tooltip(): HTMLElement | null {
    return document.body.querySelector<HTMLElement>('.kawai-tooltip');
  }
  /** Focus that follows a Tab press, so the element matches `:focus-visible`. */
  function keyboardFocus(target: HTMLElement): void {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    target.focus();
  }
  async function set(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    appDefaults.set({ button: { variant: 'primary', label: { align: 'start' } } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** A value of the variant in use, as the host carries it. */
  function variant(params: { id: string; value: string }): string {
    const { id, value } = params;
    return host(id).style.getPropertyValue(`--_kawai-button-variant-${value}`);
  }

  describe('defaults', () => {
    it('takes the variant from the app level, and lets the instance win', () => {
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--kawai-sys-color-primary)'); // app level
      expect(variant({ id: 'own', value: 'background' })).toBe('transparent'); // instance: tertiary
      expect(variant({ id: 'own', value: 'border-color' })).toBe('transparent');
      expect(variant({ id: 'danger', value: 'background' })).toBe('var(--kawai-sys-color-danger)');
    });

    it('uses primary once no level sets a variant, live', async () => {
      await set(() => {
        appDefaults.set({});
      });
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--kawai-sys-color-primary)');
      expect(variant({ id: 'plain', value: 'border-color' })).toBe(
        'var(--kawai-sys-color-primary)',
      );
      expect(variant({ id: 'plain', value: 'color' })).toBe('var(--kawai-sys-color-on-primary)');
    });

    it('sets every state of the variant on the host', () => {
      expect(variant({ id: 'plain', value: 'background-hover' })).toBe(
        'var(--kawai-sys-color-primary-hover)',
      );
      expect(variant({ id: 'plain', value: 'background-error' })).toBe(
        'var(--kawai-sys-color-danger)',
      );
      expect(variant({ id: 'plain', value: 'background-disabled' })).toBe(
        'var(--kawai-sys-color-fill)',
      );
      expect(variant({ id: 'plain', value: 'label-color' })).toBe('var(--kawai-sys-color-text)');
      expect(variant({ id: 'plain', value: 'focus-ring-color' })).toBe(
        'var(--kawai-sys-color-primary)',
      );
    });

    it('resolves the label through app and local levels, the instance winning', () => {
      expect(label('own').textContent.trim()).toBe('Avatar');
      expect(label('own').classList).not.toContain('kawai-label-truncate'); // local `button.label`
      expect(label('own').style.textAlign).toBe('end'); // instance beats the app level
    });

    it('lets the component key beat the shared label key, even from a farther level', async () => {
      // App-level `button.label.align` beats the local level's shared `label.align`.
      expect(label('labelled').style.textAlign).toBe('start');
      // Local `button.label.truncate` beats the local shared `label.truncate`.
      expect(label('labelled').classList).not.toContain('kawai-label-truncate');
      await set(() => {
        appDefaults.set({});
      });
      expect(label('labelled').style.textAlign).toBe('center'); // shared key, once nothing beats it
    });
  });

  describe('variants', () => {
    it('builds a variant on another with extends, and adds its class', async () => {
      await set(() => {
        appDefaults.set({
          button: { variant: 'cta' },
          looks: {
            plain: {
              button: { cta: { extends: 'primary', background: 'var(--brand)', class: 'shiny' } },
            },
          },
        });
      });
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--brand)');
      expect(variant({ id: 'plain', value: 'background-hover' })).toBe(
        'var(--kawai-sys-color-primary-hover)',
      );
      expect(variant({ id: 'plain', value: 'color' })).toBe('var(--kawai-sys-color-on-primary)');
      expect(host('plain').classList).toContain('shiny');
    });

    it("fills a state a variant leaves out from the variant's own value", async () => {
      await set(() => {
        appDefaults.set({
          button: { variant: 'plain' },
          looks: { plain: { button: { plain: { color: 'red' } } } },
        });
      });
      expect(variant({ id: 'plain', value: 'color' })).toBe('red');
      expect(variant({ id: 'plain', value: 'color-hover' })).toBe('red');
      // The default variant's, `primary`.
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--kawai-sys-color-primary)');
    });

    it('lets a nearer level change one value of a built-in variant', async () => {
      await set(() => {
        appDefaults.set({
          button: { variant: 'primary' },
          looks: { plain: { button: { primary: { hover: { background: 'navy' } } } } },
        });
      });
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--kawai-sys-color-primary)');
      expect(variant({ id: 'plain', value: 'background-hover' })).toBe('navy');
    });

    it('warns about an extends loop and an unknown variant', async () => {
      await set(() => {
        appDefaults.set({
          button: { variant: 'loop' },
          looks: {
            plain: {
              button: { loop: { extends: 'other' }, other: { extends: 'loop', color: 'teal' } },
            },
          },
        });
      });
      expect(variant({ id: 'plain', value: 'color' })).toBe('teal');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('loops back'));
      await set(() => {
        appDefaults.set({ button: { variant: 'ghost' } });
      });
      expect(variant({ id: 'plain', value: 'background' })).toBe('var(--kawai-sys-color-primary)'); // the default
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('variant `ghost`'));
    });

    it('renders no label without a label input', () => {
      expect(host('plain').querySelector('.label')).toBeNull();
      expect(button('plain').hasAttribute('aria-labelledby')).toBe(false);
    });

    it('puts the label beside the button with position start', () => {
      expect(host('own').classList).toContain('label-start');
      expect(host('plain').classList).not.toContain('label-start');
    });
  });

  describe('local level', () => {
    @Component({
      template: `
        <kawai-button id="local" status="loading">Local</kawai-button>
        <kawai-button
          id="local-own"
          variant="primary"
          width="content"
          status="loading"
          [strings]="{ status: { loading: 'Bitte warten' } }"
        >
          Own
        </kawai-button>
      `,
      imports: [KawaiButtonComponent],
      providers: [
        provideKawaiDefaults({
          button: { variant: 'tertiary', width: 'full', strings: { status: { loading: 'Lädt' } } },
        }),
      ],
    })
    class LocalComponent {}

    function local(id: string): HTMLElement {
      const local = TestBed.createComponent(LocalComponent);
      local.detectChanges();
      const element = (local.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
      if (!element) {
        throw new Error(`#${id} not rendered`);
      }
      return element;
    }

    it('overrides the app level field by field', () => {
      appDefaults.set({
        button: {
          variant: 'secondary',
          width: '12rem',
          strings: { status: { success: 'App done' } },
        },
      });
      const element = local('local');
      expect(element.style.getPropertyValue('--_kawai-button-variant-border-color')).toBe(
        'transparent',
      ); // local tertiary beats app secondary
      expect(element.classList).toContain('kawai-button-full');
      expect(element.querySelector('[role="status"]')?.textContent.trim()).toBe('Lädt');
    });

    it('lets the instance beat the local level', () => {
      const element = local('local-own');
      expect(element.style.getPropertyValue('--_kawai-button-variant-background')).toBe(
        'var(--kawai-sys-color-primary)',
      );
      expect(element.classList).not.toContain('kawai-button-full');
      expect(element.querySelector('[role="status"]')?.textContent.trim()).toBe('Bitte warten');
    });
  });

  describe('sizes', () => {
    function size(params: { id: string; field: string }): string {
      const { id, field } = params;
      return host(id).style.getPropertyValue(`--_kawai-button-size-${field}`);
    }

    it('uses md by default and the built-in values of another size', () => {
      expect(size({ id: 'plain', field: 'min-size' })).toBe('var(--kawai-sys-size-control-md)');
      expect(size({ id: 'own', field: 'min-size' })).toBe('var(--kawai-sys-size-control-lg)'); // lg
      expect(size({ id: 'own', field: 'font-size' })).toBe('var(--kawai-sys-font-size-lg)');
    });

    it('merges a level that changes one field of a built-in size', () => {
      expect(size({ id: 'sized', field: 'font-size' })).toBe('11px'); // local level
      expect(size({ id: 'sized', field: 'min-size' })).toBe('var(--kawai-sys-size-control-sm)'); // library sm
    });

    it('takes the shared size key, which its own key beats', async () => {
      await set(() => {
        appDefaults.set({ size: 'lg' });
      });
      expect(size({ id: 'plain', field: 'min-size' })).toBe('var(--kawai-sys-size-control-lg)');
      await set(() => {
        appDefaults.set({ size: 'lg', button: { size: 'sm' } });
      });
      expect(size({ id: 'plain', field: 'min-size' })).toBe('var(--kawai-sys-size-control-sm)');
    });

    it('lets its own key beat the shared one from a farther level', () => {
      @Component({
        template: `<kawai-button id="near">Near</kawai-button>`,
        imports: [KawaiButtonComponent],
        providers: [provideKawaiDefaults({ size: 'lg' })],
      })
      class NearComponent {}
      appDefaults.set({ button: { size: 'sm' } });
      const near = TestBed.createComponent(NearComponent);
      near.detectChanges();
      const element = (near.nativeElement as HTMLElement).querySelector<HTMLElement>('#near');
      expect(element?.style.getPropertyValue('--_kawai-button-size-min-size')).toBe(
        'var(--kawai-sys-size-control-sm)',
      );
    });

    it('frees the button of its frame with size none', async () => {
      await set(() => {
        fixture.componentInstance.size.set('none');
      });
      expect(size({ id: 'sized', field: 'padding-x' })).toBe('0');
      expect(host('sized').classList).toContain('kawai-button-size-none');
    });

    it('uses a custom size from the instance or the app level, missing fields from md', async () => {
      await set(() => {
        fixture.componentInstance.size.set('xl');
      });
      expect(size({ id: 'sized', field: 'min-size' })).toBe('3rem');
      expect(size({ id: 'sized', field: 'padding-x' })).toBe('var(--kawai-sys-space-lg)'); // md

      await set(() => {
        appDefaults.set({ button: { size: 'huge', sizes: { huge: { minSize: '4rem' } } } });
      });
      expect(size({ id: 'plain', field: 'min-size' })).toBe('4rem');
    });

    it('warns about an unknown size and falls back to md', async () => {
      await set(() => {
        fixture.componentInstance.size.set('giant');
      });
      expect(size({ id: 'sized', field: 'min-size' })).toBe('var(--kawai-sys-size-control-md)');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('size `giant`'));
    });
  });

  describe('width', () => {
    function width(id: string): string {
      return host(id).style.getPropertyValue('--_kawai-button-width');
    }

    it('sizes to the content by default', () => {
      expect(width('plain')).toBe('');
      expect(host('plain').classList).not.toContain('kawai-button-full');
    });

    it('fills the container with full, and takes a CSS width', () => {
      expect(host('full').classList).toContain('kawai-button-full');
      expect(width('full')).toBe('100%');
      expect(width('fixed')).toBe('12rem');
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('width'));
    });

    it('spans the container with a percentage, so the button takes its share of it', async () => {
      for (const value of ['50%', 'calc(100% - 2rem)']) {
        await set(() => {
          fixture.componentInstance.width.set(value);
        });
        expect(host('fixed').classList).toContain('kawai-button-full');
        expect(width('fixed')).toBe(value);
      }
      await set(() => {
        fixture.componentInstance.width.set('12rem');
      });
      expect(host('fixed').classList).not.toContain('kawai-button-full');
    });

    it('takes the width from the app level, the instance winning, live', async () => {
      await set(() => {
        appDefaults.set({ button: { width: 'full' } });
      });
      expect(host('plain').classList).toContain('kawai-button-full'); // app level
      expect(width('fixed')).toBe('12rem'); // instance
      await set(() => {
        fixture.componentInstance.width.set('content');
      });
      expect(width('fixed')).toBe(''); // instance `content` beats the app's `full`
    });

    it('warns about a width CSS rejects', async () => {
      vi.stubGlobal('CSS', { supports: (_property: string, value: string) => value !== 'ful' });
      await set(() => {
        fixture.componentInstance.width.set('ful');
      });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('width `ful`'));
    });
  });

  describe('activation', () => {
    it('emits clicked from the inner button', () => {
      button('plain').click();
      expect(fixture.componentInstance.clicks).toBe(1);
    });

    it('does not emit on a click on the label', () => {
      label('own').click();
      expect(fixture.componentInstance.clicks).toBe(0);
    });

    it('blocks clicks while disabled, but keeps the button focusable', async () => {
      await set(() => {
        fixture.componentInstance.disabled.set(true);
      });
      expect(button('own').getAttribute('aria-disabled')).toBe('true');
      expect(button('own').hasAttribute('disabled')).toBe(false);
      button('own').click();
      expect(fixture.componentInstance.clicks).toBe(0);
      button('own').focus();
      expect(document.activeElement).toBe(button('own'));
    });

    it('blocks clicks while loading, and allows them after an error', async () => {
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      expect(button('own').getAttribute('aria-disabled')).toBe('true');
      button('own').click();
      expect(fixture.componentInstance.clicks).toBe(0);

      await set(() => {
        fixture.componentInstance.status.set('error');
      });
      expect(button('own').hasAttribute('aria-disabled')).toBe(false);
      button('own').click();
      expect(fixture.componentInstance.clicks).toBe(1);
    });

    it('is type button by default and submits only as type submit', async () => {
      expect(button('plain').getAttribute('type')).toBe('button');
      expect(button('submit').getAttribute('type')).toBe('submit');
      button('submit').click();
      expect(fixture.componentInstance.submits).toBe(1);

      await set(() => {
        fixture.componentInstance.disabled.set(true);
      });
      button('submit').click();
      await set(() => {
        fixture.componentInstance.disabled.set(false);
        fixture.componentInstance.status.set('loading');
      });
      button('submit').click();
      expect(fixture.componentInstance.submits).toBe(1); // neither disabled nor loading submits
    });
  });

  describe('status', () => {
    it('shows the spinner while loading, or the loading template', async () => {
      expect(overlay('sized')).toBeNull();
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      expect(overlay('sized')?.querySelector('kawai-spinner')).not.toBeNull();
      expect(overlay('own')?.textContent.trim()).toBe('Saving (loading)');
      expect(overlay('own')?.getAttribute('aria-hidden')).toBe('true');
      expect(host('own').classList).toContain('kawai-button-loading');
    });

    it('draws the loading spinner from the spinner defaults', async () => {
      appDefaults.set({ spinner: { shape: 'comet', ghost: true } });
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      const spinner = overlay('sized')?.querySelector('kawai-spinner');
      expect(spinner?.classList).toContain('comet');
      expect(spinner?.querySelector('svg.ghost')).not.toBeNull();
    });

    it("keeps the loading spinner's color and size, whatever the spinner defaults say", async () => {
      appDefaults.set({ size: 'lg', spinner: { variant: 'primary', size: 'lg' } });
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      const spinner = overlay('sized')?.querySelector<HTMLElement>('kawai-spinner');
      expect(spinner?.style.getPropertyValue('--_kawai-spinner-variant-color')).toBe(
        'currentColor',
      );
      expect(spinner?.style.getPropertyValue('--_kawai-spinner-size-size')).toBe('1em');
    });

    it('shows a built-in mark for success and error, or the error template', async () => {
      await set(() => {
        fixture.componentInstance.status.set('success');
      });
      expect(overlay('sized')?.querySelector('svg.mark')).not.toBeNull();
      expect(host('sized').classList).toContain('kawai-button-success');
      await set(() => {
        fixture.componentInstance.status.set('error');
      });
      expect(overlay('sized')?.querySelector('svg.mark')).not.toBeNull();
      expect(overlay('native')).toBeNull(); // has no status input
    });

    it('replaces each status with its template, then removes it at default', async () => {
      for (const [status, text] of [
        ['loading', 'Saving (loading)'],
        ['success', 'Saved (success)'],
        ['error', 'Not saved (error)'],
      ] as const) {
        await set(() => {
          fixture.componentInstance.status.set(status);
        });
        expect(overlay('own')?.textContent.trim()).toBe(text);
        expect(overlay('own')?.querySelector('svg.mark, kawai-spinner')).toBeNull();
      }
      await set(() => {
        fixture.componentInstance.status.set('idle');
      });
      expect(overlay('own')).toBeNull();
      expect(host('own').textContent).not.toContain('Not saved');
      expect(host('own').classList).not.toContain('kawai-button-error');
    });

    it('keeps the content as the name while a status shows', async () => {
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      const content = host('own').querySelector('.content');
      expect(content?.textContent.trim()).toBe('Upload file');
      expect(content?.getAttribute('aria-hidden')).toBeNull();
    });

    it('announces each status once through the status region, translated through the chain', async () => {
      expect(statusRegion('plain').textContent.trim()).toBe('');
      await set(() => {
        fixture.componentInstance.status.set('loading');
      });
      expect(statusRegion('own').textContent.trim()).toBe('Loading');
      await set(() => {
        appDefaults.set({ button: { strings: { status: { success: 'Gespeichert' } } } });
        fixture.componentInstance.status.set('success');
      });
      expect(statusRegion('own').textContent.trim()).toBe('Gespeichert'); // app level
      await set(() => {
        fixture.componentInstance.status.set('error');
      });
      expect(statusRegion('own').textContent.trim()).toBe('Failed'); // library default
      expect(statusRegion('sized').textContent.trim()).toBe('Nicht gespeichert'); // instance
    });
  });

  describe('accessibility', () => {
    it('names the button with the field label, then the content', () => {
      const ids = (button('own').getAttribute('aria-labelledby') ?? '').split(' ');
      const text = ids.map((id) => document.getElementById(id)?.textContent.trim());
      expect(text).toEqual(['Avatar', 'Upload file']);
    });

    it('names the button with aria-label, after the field label', () => {
      expect(host('icon').hasAttribute('aria-label')).toBe(false);
      expect(button('icon').getAttribute('aria-label')).toBe('Close dialog');
      expect(button('icon').hasAttribute('aria-labelledby')).toBe(false);

      // The button refers to itself, which reads its own aria-label: "Avatar, Remove".
      const inner = button('icon-labelled');
      const ids = (inner.getAttribute('aria-labelledby') ?? '').split(' ');
      expect(ids).toEqual([label('icon-labelled').id, inner.id]);
      expect(inner.getAttribute('aria-label')).toBe('Remove');
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    });

    it('focuses the inner button from focus()', () => {
      const component = fixture.debugElement.query(By.css('#plain'))
        .componentInstance as KawaiButtonComponent;
      component.focus();
      expect(document.activeElement).toBe(button('plain'));
    });

    it('moves the native ARIA attributes from the host to the inner button', async () => {
      const native = host('native');
      for (const name of ['aria-expanded', 'aria-controls', 'aria-haspopup', 'disabled']) {
        expect(native.hasAttribute(name)).toBe(false);
      }
      expect(host('submit').hasAttribute('type')).toBe(false);
      expect(button('native').getAttribute('aria-expanded')).toBe('false');
      expect(button('native').getAttribute('aria-controls')).toBe('menu');
      expect(button('native').getAttribute('aria-haspopup')).toBe('menu');
      expect(button('native').hasAttribute('aria-disabled')).toBe(false); // disabled="false"
      expect(button('native').hasAttribute('aria-describedby')).toBe(false);

      await set(() => {
        fixture.componentInstance.describedBy.set('error-message');
      });
      expect(button('native').getAttribute('aria-describedby')).toBe('error-message');
    });

    it('warns in dev mode about ARIA bound on the host, but not about its own tooltip', async () => {
      @Component({
        template: `
          <kawai-button [attr.aria-expanded]="open()" [attr.aria-pressed]="open()"
            >Menu</kawai-button
          >
          <kawai-button id="hinted" [kawaiTooltip]="{ text: 'Hint', showDelay: 0 }"
            >Save</kawai-button
          >
        `,
        imports: [KawaiButtonComponent, KawaiTooltipDirective],
      })
      class BoundComponent {
        readonly open = signal<boolean>(false);
      }
      const bound = TestBed.createComponent(BoundComponent);
      await bound.whenStable();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`[aria-expanded]`, not'));
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('`aria-pressed` on <kawai-button>'),
      );

      vi.clearAllMocks();
      const hinted = (bound.nativeElement as HTMLElement).querySelector<HTMLElement>('#hinted');
      hinted?.dispatchEvent(new MouseEvent('mouseenter'));
      expect(hinted?.getAttribute('aria-describedby')).toMatch(/^kawai-tooltip-/);
      bound.componentInstance.open.set(true);
      await bound.whenStable();
      expect(warn).not.toHaveBeenCalled(); // each name once, and the tooltip's own id is fine
    });

    it('warns in dev mode when the button has no text', async () => {
      @Component({
        template: `<kawai-button />`,
        imports: [KawaiButtonComponent],
      })
      class EmptyComponent {}
      const empty = TestBed.createComponent(EmptyComponent);
      await empty.whenStable();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    });

    it('takes an image or a labelled icon as the name, without a warning', async () => {
      @Component({
        template: `
          <kawai-button><img src="data:," alt="Save" /></kawai-button>
          <kawai-button><svg role="img" aria-label="Delete"></svg></kawai-button>
          <kawai-button aria-label="Close"><svg aria-hidden="true"></svg></kawai-button>
        `,
        imports: [KawaiButtonComponent],
      })
      class IconComponent {}
      const icons = TestBed.createComponent(IconComponent);
      await icons.whenStable();
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    });

    it('describes the inner button with a tooltip on the host, also while disabled', () => {
      keyboardFocus(button('reason'));
      const open = tooltip();
      expect(open?.textContent).toBe('Fill in every field first');
      expect(button('reason').getAttribute('aria-describedby')).toBe(open?.id);
      expect(host('reason').hasAttribute('aria-describedby')).toBe(false);
      button('reason').blur();
      expect(tooltip()).toBeNull();
      expect(button('reason').hasAttribute('aria-describedby')).toBe(false);
    });

    it('opens a clipped label while the button has keyboard focus, with no tab stop of its own', async () => {
      // jsdom has no layout: every `.label` counts as clipped.
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.classList.contains('label') ? 200 : 0;
      });
      @Component({
        template: `<kawai-button label="Profile photo for this account">Upload</kawai-button>`,
        imports: [KawaiButtonComponent],
      })
      class ClippedComponent {}
      const clipped = TestBed.createComponent(ClippedComponent);
      await clipped.whenStable();
      const root = clipped.nativeElement as HTMLElement;
      const clippedLabel = root.querySelector<HTMLElement>('.label');
      const inner = root.querySelector<HTMLElement>('button');
      if (!clippedLabel || !inner) {
        throw new Error('label or button not rendered');
      }
      expect(clippedLabel.hasAttribute('tabindex')).toBe(false);
      keyboardFocus(inner);
      expect(tooltip()?.textContent).toBe('Profile photo for this account');
      inner.blur();
      expect(tooltip()).toBeNull();
    });

    it('keeps truncated content on one line, its full text in a tooltip while cut off', async () => {
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.classList.contains('content') ? 200 : 0;
      });
      @Component({
        template: `
          <kawai-button id="cut" overflow="truncate" [status]="status()">{{ text() }}</kawai-button>
          <kawai-button id="whole">Wraps</kawai-button>
        `,
        imports: [KawaiButtonComponent],
      })
      class TruncateComponent {
        readonly text = signal<string>('Open the quarterly report');
        readonly status = signal<KawaiButtonStatus>('idle');
      }
      const cut = TestBed.createComponent(TruncateComponent);
      await cut.whenStable();
      const root = cut.nativeElement as HTMLElement;
      const find = (selector: string): HTMLElement => {
        const element = root.querySelector<HTMLElement>(selector);
        if (!element) {
          throw new Error(`${selector} not rendered`);
        }
        return element;
      };
      expect(find('#cut').classList).toContain('kawai-button-truncate');
      expect(find('#whole').classList).not.toContain('kawai-button-truncate');

      keyboardFocus(find('#cut button'));
      expect(tooltip()?.textContent).toBe('Open the quarterly report');
      find('#cut button').blur();

      cut.componentInstance.text.set('Open the yearly report');
      await cut.whenStable();
      keyboardFocus(find('#cut button'));
      expect(tooltip()?.textContent).toBe('Open the yearly report'); // follows projected text
      find('#cut button').blur();

      // A status hides the content, so its full text doesn't open over the mark.
      cut.componentInstance.status.set('success');
      await cut.whenStable();
      keyboardFocus(find('#cut button'));
      expect(tooltip()).toBeNull();
      find('#cut button').blur();

      keyboardFocus(find('#whole button'));
      expect(tooltip()).toBeNull();
    });

    it('resolves overflow through the defaults chain, and clamps to a number of lines', async () => {
      // Clipped at the bottom only: a line clamp.
      vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.classList.contains('content') ? 60 : 0;
      });
      @Component({
        template: `
          <kawai-button id="local">Archive every finished project of last year</kawai-button>
          <kawai-button id="own" overflow="wrap">Wraps</kawai-button>
          <kawai-button id="bad" [overflow]="{ lines: 0 }">Wraps</kawai-button>
        `,
        imports: [KawaiButtonComponent],
        providers: [provideKawaiDefaults({ button: { overflow: { lines: 2 } } })],
      })
      class OverflowComponent {}
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      appDefaults.set({ button: { overflow: 'truncate' } });
      const overflowFixture = TestBed.createComponent(OverflowComponent);
      await overflowFixture.whenStable();
      const root = overflowFixture.nativeElement as HTMLElement;
      const find = (selector: string): HTMLElement => {
        const element = root.querySelector<HTMLElement>(selector);
        if (!element) {
          throw new Error(`${selector} not rendered`);
        }
        return element;
      };
      // The local level beats the app's `truncate`.
      expect(find('#local').classList).toContain('kawai-button-clamp');
      expect(find('#local').classList).not.toContain('kawai-button-truncate');
      expect(find('#local').style.getPropertyValue('--_kawai-button-lines')).toBe('2');
      expect(find('#own').classList).not.toContain('kawai-button-clamp'); // instance wins
      expect(find('#bad').classList).not.toContain('kawai-button-clamp');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`{ lines: 0 }`'));

      keyboardFocus(find('#local button'));
      expect(tooltip()?.textContent).toBe('Archive every finished project of last year');
      find('#local button').blur();
    });

    it('opens only the app tooltip on a cut-off button that has one', async () => {
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.classList.contains('content') ? 200 : 0;
      });
      @Component({
        template: `
          <kawai-button id="both" overflow="truncate" [kawaiTooltip]="hint()">
            Open the quarterly report
          </kawai-button>
        `,
        imports: [KawaiButtonComponent, KawaiTooltipDirective],
      })
      class BothComponent {
        readonly hint = signal<string | { text: string; onlyWhenTruncated: boolean } | null>(
          'Opens in the editor',
        );
      }
      const both = TestBed.createComponent(BothComponent);
      await both.whenStable();
      const inner = (both.nativeElement as HTMLElement).querySelector<HTMLElement>('#both button');
      if (!inner) {
        throw new Error('#both button not rendered');
      }
      keyboardFocus(inner);
      const open = Array.from(document.querySelectorAll('.kawai-tooltip'));
      expect(open.map((element) => element.textContent)).toEqual(['Opens in the editor']);
      inner.blur();

      // With the app's tooltip off, the full text is back.
      both.componentInstance.hint.set(null);
      await both.whenStable();
      keyboardFocus(inner);
      expect(tooltip()?.textContent).toBe('Open the quarterly report');
      inner.blur();

      // A truncation-only one never opens on the host, so the full text stays.
      both.componentInstance.hint.set({ text: 'Opens in the editor', onlyWhenTruncated: true });
      await both.whenStable();
      keyboardFocus(inner);
      expect(tooltip()?.textContent).toBe('Open the quarterly report');
      inner.blur();
    });

    it('has no axe violations in every variant and status', async () => {
      await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
      await set(() => {
        fixture.componentInstance.status.set('loading');
        fixture.componentInstance.disabled.set(true);
      });
      await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
      for (const status of ['success', 'error'] as const) {
        await set(() => {
          fixture.componentInstance.disabled.set(false);
          fixture.componentInstance.status.set(status);
        });
        await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
      }
    });
  });
});

@Component({ template: '' })
class PageComponent {}

@Component({
  template: `
    <a
      kawai-button
      id="link"
      variant="primary"
      size="lg"
      routerLink="/signup"
      aria-describedby="hint"
      width="full"
      [disabled]="disabled()"
    >
      Get started
    </a>
    <span id="hint">Free for 30 days</span>
  `,
  imports: [KawaiButtonComponent, RouterLink],
})
class LinkHostComponent {
  readonly disabled = signal<boolean>(false);
}

@Component({
  template: `<a kawai-button href="/docs" label="Docs" status="loading" type="submit"
    >Read the docs</a
  >`,
  imports: [KawaiButtonComponent],
})
class MisusedLinkComponent {}

/** ARIA on a link both ways: the app's own `[attr.*]` and the component's inputs. */
@Component({
  template: `
    <a
      kawai-button
      id="bound"
      href="/menu"
      width="50%"
      [attr.aria-describedby]="hint()"
      [attr.aria-controls]="'menu'"
      [aria-expanded]="expanded()"
      [aria-label]="name()"
    >
      Menu
    </a>
    <span id="first">First</span>
    <span id="second">Second</span>
    <span id="menu">Menu</span>
  `,
  imports: [KawaiButtonComponent],
})
class BoundLinkComponent {
  readonly hint = signal<string>('first');
  readonly expanded = signal<boolean | undefined>(false);
  readonly name = signal<string | undefined>('Open the menu');
}

describe('KawaiButtonComponent on a link', () => {
  let fixture: ComponentFixture<LinkHostComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function link(): HTMLAnchorElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      '#link',
    );
    if (!element) {
      throw new Error('#link not rendered');
    }
    return element;
  }

  beforeEach(async () => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'signup', component: PageComponent }])],
    });
    fixture = TestBed.createComponent(LinkHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('styles the link itself, with the content straight inside', () => {
    expect(link().style.getPropertyValue('--_kawai-button-variant-background')).toBe(
      'var(--kawai-sys-color-primary)',
    );
    expect(link().style.getPropertyValue('--_kawai-button-size-min-size')).toBe(
      'var(--kawai-sys-size-control-lg)',
    );
    expect(link().style.getPropertyValue('--_kawai-button-width')).toBe('100%');
    expect(link().querySelector('button')).toBeNull();
    expect(link().textContent.trim()).toBe('Get started');
  });

  it('navigates with routerLink', async () => {
    link().click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/signup');
  });

  it('does not navigate while disabled, and keeps its href and focus', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(link().getAttribute('aria-disabled')).toBe('true');
    expect(link().getAttribute('href')).toBe('/signup');
    link().click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/');
    link().focus();
    expect(document.activeElement).toBe(link());
  });

  it("keeps the app's ARIA on the link", () => {
    expect(link().getAttribute('aria-describedby')).toBe('hint');
    expect(warn).not.toHaveBeenCalled();
  });

  it("never removes ARIA the app binds on the link, and writes the inputs' own", async () => {
    const bound = TestBed.createComponent(BoundLinkComponent);
    await bound.whenStable();
    const anchor = (bound.nativeElement as HTMLElement).querySelector<HTMLElement>('#bound');
    if (!anchor) {
      throw new Error('#bound not rendered');
    }
    expect(anchor.getAttribute('aria-describedby')).toBe('first');
    expect(anchor.getAttribute('aria-controls')).toBe('menu');
    expect(anchor.getAttribute('aria-expanded')).toBe('false');
    expect(anchor.getAttribute('aria-label')).toBe('Open the menu');

    bound.componentInstance.hint.set('second');
    bound.componentInstance.expanded.set(undefined);
    bound.componentInstance.name.set(undefined);
    await bound.whenStable();
    expect(anchor.getAttribute('aria-describedby')).toBe('second');
    expect(anchor.hasAttribute('aria-expanded')).toBe(false); // the input's own, gone with it
    expect(anchor.hasAttribute('aria-label')).toBe(false);
    expect(anchor.getAttribute('aria-controls')).toBe('menu');
    // A percentage on a link resolves against the container already: the link doesn't span it.
    expect(anchor.classList).not.toContain('kawai-button-full');
    expect(warn).not.toHaveBeenCalled();
  });

  it('focuses the link from focus()', () => {
    const component = fixture.debugElement.query(By.css('#link'))
      .componentInstance as KawaiButtonComponent;
    component.focus();
    expect(document.activeElement).toBe(link());
  });

  it('warns when a button-only input is set on a link, and never writes its type', async () => {
    const misused = TestBed.createComponent(MisusedLinkComponent);
    await misused.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`label`, `status`, `type`'));
    const anchor = (misused.nativeElement as HTMLElement).querySelector('a');
    expect(anchor?.querySelector('.label, .status, [role="status"]')).toBeNull();
  });

  it('has no axe violations, enabled and disabled', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <kawai-button id="still" motion="none" status="loading">Save</kawai-button>
    <kawai-button id="lively" motion="expressive" [status]="status()">Save</kawai-button>
  `,
  imports: [KawaiButtonComponent],
})
class MotionHostComponent {
  readonly status = signal<KawaiButtonStatus>('success');
}

describe('KawaiButtonComponent motion', () => {
  it('gives its motion to its spinner, and a success check that can draw itself', async () => {
    const fixture = TestBed.createComponent(MotionHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#still kawai-spinner')?.classList).toContain('kawai-motion-none');
    expect(root.querySelector('#lively')?.classList).toContain('kawai-motion-expressive');
    expect(root.querySelector('#lively .mark.success path')?.getAttribute('pathLength')).toBe('1');
  });

  it('plays the status marks only for a status that changes after the first render', async () => {
    const fixture = TestBed.createComponent(MotionHostComponent);
    await fixture.whenStable();
    const lively = (fixture.nativeElement as HTMLElement).querySelector('#lively');

    expect(lively?.classList).not.toContain('status-changed');

    fixture.componentInstance.status.set('error');
    await fixture.whenStable();
    expect(lively?.classList).toContain('status-changed');
  });

  it("gives an instance motion to its own tooltips, not to the app's", async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('content') ? 200 : 0;
    });
    @Component({
      template: `
        <kawai-button id="still" motion="none" overflow="truncate">Open the report</kawai-button>
        <kawai-button id="shared" overflow="truncate">Open the report</kawai-button>
        <kawai-button id="app" motion="none" kawaiTooltip="Saves the draft">Save</kawai-button>
      `,
      imports: [KawaiButtonComponent, KawaiTooltipDirective],
    })
    class TooltipMotionComponent {}
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults({ motion: 'expressive' })] });
    const fixture = TestBed.createComponent(TooltipMotionComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    /** The classes of the tooltip that opens on keyboard focus of `id`'s button. */
    const tooltipClasses = (id: string): DOMTokenList | undefined => {
      const button = root.querySelector<HTMLElement>(`#${id} button`);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      button?.focus();
      const classes = document.body.querySelector('.kawai-tooltip')?.classList;
      button?.blur();
      return classes;
    };
    expect(tooltipClasses('still')).toContain('kawai-motion-none');
    expect(tooltipClasses('shared')).toContain('kawai-motion-expressive');
    expect(tooltipClasses('app')).toContain('kawai-motion-expressive');
    vi.restoreAllMocks();
  });
});

describe('KawaiButtonComponent looks', () => {
  @Component({
    template: `
      <kawai-button id="glass" look="glass" variant="secondary-hollow">Save</kawai-button>
      <kawai-button id="plain">Save</kawai-button>
    `,
    imports: [KawaiButtonComponent],
  })
  class LooksHostComponent {}

  let fixture: ComponentFixture<LooksHostComponent>;

  function host(id: string): HTMLElement {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!found) {
      throw new Error(`#${id} not rendered`);
    }
    return found;
  }
  function style(params: { id: string; name: string }): string {
    const { id, name } = params;
    return host(id).style.getPropertyValue(name);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        // The default variant with a look of its own, as an app adds one.
        provideKawaiDefaults({
          looks: {
            plain: {
              button: {
                primary: { shadow: '0 0 4px red', hover: { shadow: '0 0 8px red' } },
              },
            },
          },
        }),
      ],
    });
    fixture = TestBed.createComponent(LooksHostComponent);
    await fixture.whenStable();
  });

  it('has the built-in glass', () => {
    expect(style({ id: 'glass', name: '--_kawai-button-variant-background' })).toBe(
      'var(--kawai-sys-color-glass)',
    );
    expect(style({ id: 'glass', name: '--_kawai-button-variant-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-button-variant-shadow' })).toBe('0 0 4px red');
    expect(style({ id: 'plain', name: '--_kawai-button-variant-shadow-hover' })).toBe(
      '0 0 8px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-button-variant-shadow-disabled' })).toBe('none'); // a distinct state
    expect(style({ id: 'plain', name: '--_kawai-button-variant-backdrop-filter' })).toBe(''); // never set
  });
});

describe('KawaiButtonComponent haptics', () => {
  @Component({
    template: `
      <kawai-button id="save" [disabled]="disabled()" [status]="status()">Save</kawai-button>
      <a kawai-button id="link" href="#docs">Docs</a>
      @if (misused()) {
        <a kawai-button href="#more" [haptics]="true">More</a>
      }
    `,
    imports: [KawaiButtonComponent],
  })
  class HapticsComponent {
    readonly disabled = signal<boolean>(false);
    readonly status = signal<KawaiButtonStatus>('idle');
    readonly misused = signal<boolean>(false);
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let played: string[];
  let warn: ReturnType<typeof vi.spyOn>;

  function click(selector: string): void {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector)?.click();
  }

  beforeEach(async () => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    fixture = TestBed.createComponent(HapticsComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays press, but not while disabled or loading, nor on a link', async () => {
    click('#save button');
    expect(played).toEqual(['press']);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    click('#save button');
    fixture.componentInstance.disabled.set(false);
    fixture.componentInstance.status.set('loading');
    await fixture.whenStable();
    click('#save button');
    click('#link');
    expect(played).toEqual(['press']);
    expect(warn).not.toHaveBeenCalled(); // the app's default is fine on a link
  });

  it('warns when a link is given haptics of its own', async () => {
    fixture.componentInstance.misused.set(true);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`haptics`'));
  });
});
