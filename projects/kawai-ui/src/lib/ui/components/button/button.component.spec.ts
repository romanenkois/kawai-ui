import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { TooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { ButtonErrorDirective, ButtonLoadingDirective } from './button-templates.directive';
import { ButtonComponent } from './button.component';
import { ButtonStatus, ButtonWidth } from './button.model';

/**
 * A local level under the app level. It sets the shared `label` key (which `button.label`
 * beats), changes one field of a built-in size and adds a custom one.
 */
@Component({
  imports: [ButtonComponent, ButtonLoadingDirective, ButtonErrorDirective, TooltipDirective],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      button: {
        label: { truncate: false },
        sizes: { sm: { fontSize: '11px' }, xl: { minSize: '3rem' } },
      },
    }),
  ],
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
    </kawai-button>
    <kawai-button
      id="sized"
      [size]="size()"
      [statusLabels]="{ error: 'Nicht gespeichert' }"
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
    <kawai-button id="full" width="full">Wide</kawai-button>
    <kawai-button id="fixed" [width]="width()">Fixed</kawai-button>
    <kawai-button id="reason" disabled kawaiTooltip="Fill in every field first"
      >Submit</kawai-button
    >
  `,
})
class HostComponent {
  clicks = 0;
  submits = 0;
  readonly status = signal<ButtonStatus>('default');
  readonly disabled = signal<boolean>(false);
  readonly size = signal<string>('sm');
  readonly width = signal<ButtonWidth>('12rem');
  readonly describedBy = signal<string | undefined>(undefined);
}

describe('ButtonComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function host(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }
  function button(id: string): HTMLButtonElement {
    const element = host(id).querySelector<HTMLButtonElement>('button');
    if (!element) throw new Error(`#${id} button not rendered`);
    return element;
  }
  function label(id: string): HTMLElement {
    const element = host(id).querySelector<HTMLElement>('.label');
    if (!element) throw new Error(`#${id} .label not rendered`);
    return element;
  }
  function statusRegion(id: string): HTMLElement {
    const element = host(id).querySelector<HTMLElement>('[role="status"]');
    if (!element) throw new Error(`#${id} status region not rendered`);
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

  describe('defaults', () => {
    it('takes the variant from the app level, and lets the instance win', () => {
      expect(host('plain').classList).toContain('kawai-button-primary'); // app level
      expect(host('own').classList).toContain('kawai-button-tertiary'); // instance
    });

    it('uses secondary once no level sets a variant, live', async () => {
      await set(() => {
        appDefaults.set({});
      });
      expect(host('plain').classList).toContain('kawai-button-secondary');
      expect(host('plain').classList).not.toContain('kawai-button-primary');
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

    it('renders no label without a label input', () => {
      expect(host('plain').querySelector('.label')).toBeNull();
      expect(button('plain').hasAttribute('aria-labelledby')).toBe(false);
    });

    it('puts the label beside the button with position start', () => {
      expect(host('own').classList).toContain('label-start');
      expect(host('plain').classList).not.toContain('label-start');
    });
  });

  describe('sizes', () => {
    function size(id: string, field: string): string {
      return host(id).style.getPropertyValue(`--_kawai-button-${field}`);
    }

    it('uses md by default and the built-in values of another size', () => {
      expect(size('plain', 'min-size')).toBe('2rem');
      expect(size('own', 'min-size')).toBe('2.5rem'); // lg
      expect(size('own', 'font-size')).toBe('var(--kawai-sys-font-size-lg)');
    });

    it('merges a level that changes one field of a built-in size', () => {
      expect(size('sized', 'font-size')).toBe('11px'); // local level
      expect(size('sized', 'min-size')).toBe('var(--kawai-sys-size-target-min)'); // library sm
    });

    it('uses a custom size, missing fields from md', async () => {
      await set(() => {
        fixture.componentInstance.size.set('xl');
      });
      expect(size('sized', 'min-size')).toBe('3rem');
      expect(size('sized', 'padding-x')).toBe('var(--kawai-sys-space-lg)'); // md
    });

    it('takes a custom size from the app level', async () => {
      await set(() => {
        appDefaults.set({ button: { size: 'huge', sizes: { huge: { minSize: '4rem' } } } });
      });
      expect(size('plain', 'min-size')).toBe('4rem');
    });

    it('warns about an unknown size and falls back to md', async () => {
      await set(() => {
        fixture.componentInstance.size.set('giant');
      });
      expect(size('sized', 'min-size')).toBe('2rem');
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
        appDefaults.set({ button: { statusLabels: { success: 'Gespeichert' } } });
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

    it('moves the native ARIA attributes from the host to the inner button', async () => {
      const native = host('native');
      for (const name of ['aria-expanded', 'aria-controls', 'aria-haspopup', 'disabled']) {
        expect(native.hasAttribute(name)).toBe(false);
      }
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

    it('warns in dev mode when the button has no text', async () => {
      @Component({ imports: [ButtonComponent], template: `<kawai-button />` })
      class EmptyComponent {}
      const empty = TestBed.createComponent(EmptyComponent);
      await empty.whenStable();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    });

    it('takes an image or a labelled icon as the name, without a warning', async () => {
      @Component({
        imports: [ButtonComponent],
        template: `
          <kawai-button><img src="data:," alt="Save" /></kawai-button>
          <kawai-button><svg role="img" aria-label="Delete"></svg></kawai-button>
        `,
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
        imports: [ButtonComponent],
        template: `<kawai-button label="Profile photo for this account">Upload</kawai-button>`,
      })
      class ClippedComponent {}
      const clipped = TestBed.createComponent(ClippedComponent);
      await clipped.whenStable();
      const root = clipped.nativeElement as HTMLElement;
      const clippedLabel = root.querySelector<HTMLElement>('.label');
      const inner = root.querySelector<HTMLElement>('button');
      if (!clippedLabel || !inner) throw new Error('label or button not rendered');
      expect(clippedLabel.hasAttribute('tabindex')).toBe(false);
      keyboardFocus(inner);
      expect(tooltip()?.textContent).toBe('Profile photo for this account');
      inner.blur();
      expect(tooltip()).toBeNull();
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
  imports: [ButtonComponent, RouterLink],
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
})
class LinkHostComponent {
  readonly disabled = signal<boolean>(false);
}

@Component({
  imports: [ButtonComponent],
  template: `<a kawai-button href="/docs" label="Docs" status="loading">Read the docs</a>`,
})
class MisusedLinkComponent {}

describe('ButtonComponent on a link', () => {
  let fixture: ComponentFixture<LinkHostComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function link(): HTMLAnchorElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      '#link',
    );
    if (!element) throw new Error('#link not rendered');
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
    expect(link().classList).toContain('kawai-button-primary');
    expect(link().style.getPropertyValue('--_kawai-button-min-size')).toBe('2.5rem');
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

  it('warns when a button-only input is set on a link', async () => {
    const misused = TestBed.createComponent(MisusedLinkComponent);
    await misused.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`label`, `status`'));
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
