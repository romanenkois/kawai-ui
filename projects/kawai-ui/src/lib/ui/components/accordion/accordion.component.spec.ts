import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { followZone } from '../../../testing/zone';
import { KawaiAccordionBodyDirective } from './accordion-templates.directive';
import { KawaiAccordionComponent } from './accordion.component';

/** A local level under the app level, plus instances with and without their own inputs. */
@Component({
  template: `
    <kawai-accordion id="plain" heading="Plain" [expanded]="true">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
    <kawai-accordion id="closed" heading="Closed" [expanded]="false">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
    <kawai-accordion id="quiet" heading="Quiet" [expanded]="true" region="false" overflow="scroll">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
    <kawai-accordion id="loud" heading="Loud" [expanded]="true" region="true">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
    <kawai-accordion
      id="own"
      heading="Own"
      [expanded]="true"
      [headingLevel]="4"
      layout="attached"
      indicator="start"
    >
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
  providers: [provideKawaiDefaults({ accordion: { layout: { innerCorners: 'square' } } })],
})
class HostComponent {}

/** A local level that turns `region` back on under an app level that turned it off. */
@Component({
  template: `
    <kawai-accordion id="local" heading="Local" [expanded]="true">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
  providers: [provideKawaiDefaults({ accordion: { region: true } })],
})
class LocalRegionComponent {}

describe('KawaiAccordionComponent defaults chain', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function accordion(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({ accordion: { layout: 'separated', indicator: null } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('merges app and local levels for an instance without inputs', () => {
    const plain = accordion('plain');
    expect(plain.classList).toContain('separated'); // app level
    expect(plain.classList).toContain('square-inner'); // local level
    expect(plain.classList).toContain('bordered'); // library default
    expect(plain.querySelector('.indicator')).toBeNull(); // app level: null
  });

  it('lets instance inputs win, and turn a null default back on', () => {
    const own = accordion('own');
    expect(own.classList).not.toContain('separated');
    expect(own.querySelector('button')?.classList).toContain('indicator-start');
    expect(own.querySelector('.indicator svg')).not.toBeNull();
  });

  it('renders the heading at the resolved level', async () => {
    expect(accordion('plain').querySelector('.heading')?.tagName).toBe('H2'); // library default
    expect(accordion('own').querySelector('.heading')?.tagName).toBe('H4'); // instance
    appDefaults.set({ accordion: { headingLevel: 3 } });
    await fixture.whenStable();
    expect(accordion('plain').querySelector('.heading')?.tagName).toBe('H3'); // app level
    expect(accordion('own').querySelector('.heading')?.tagName).toBe('H4');
  });

  describe('region', () => {
    function body(id: string): HTMLElement {
      const element = accordion(id).querySelector<HTMLElement>('.body');
      if (!element) {
        throw new Error(`#${id} .body not rendered`);
      }
      return element;
    }

    it('makes the expanded body a region named by the button, never the host', () => {
      const button = accordion('plain').querySelector('button');
      expect(accordion('plain').hasAttribute('role')).toBe(false);
      expect(body('plain').getAttribute('role')).toBe('region');
      expect(body('plain').getAttribute('aria-labelledby')).toBe(button?.id);
    });

    it('is no region while collapsed', () => {
      expect(body('closed').hasAttribute('role')).toBe(false);
      expect(body('closed').hasAttribute('aria-labelledby')).toBe(false);
    });

    it('turns off from the app level, live, and per instance', async () => {
      appDefaults.set({ accordion: { region: false } });
      await fixture.whenStable();
      expect(body('plain').hasAttribute('role')).toBe(false); // app level
      // Instance `region="false"`; its scrolling body stays a named group, since it's a tab stop.
      expect(body('quiet').getAttribute('role')).toBe('group');
      expect(body('quiet').getAttribute('aria-labelledby')).toBe(
        accordion('quiet').querySelector('button')?.id,
      );
      expect(body('loud').getAttribute('role')).toBe('region'); // instance `true` beats the app
    });

    it('lets a local level turn it back on over the app level', async () => {
      appDefaults.set({ accordion: { region: false } });
      const local = TestBed.createComponent(LocalRegionComponent);
      await local.whenStable();
      const localBody = (local.nativeElement as HTMLElement).querySelector('#local .body');
      expect(localBody?.getAttribute('role')).toBe('region');
    });
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('updates when a signal default changes', async () => {
    appDefaults.set({ accordion: { layout: { border: false } } });
    await fixture.whenStable();
    const plain = accordion('plain');
    expect(plain.classList).not.toContain('separated');
    expect(plain.classList).not.toContain('bordered');
    expect(plain.querySelector('.indicator svg')).not.toBeNull();
  });
});

/** The parent owns `expanded` through `[(expanded)]`. */
@Component({
  template: `
    <kawai-accordion heading="Two-way" [(expanded)]="open">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
})
class TwoWayComponent {
  readonly open = signal<boolean>(false);
}

/** No `[expanded]` at all: the accordion keeps its own state and only reports it. */
@Component({
  template: `
    <kawai-accordion heading="Unbound" (expandedChange)="changes.push($event)">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
})
class UnboundComponent {
  readonly changes: boolean[] = [];
}

/**
 * One-way `[expanded]`: a group that keeps one section open refuses to close the open one, and
 * `follow` decides whether its handler accepts a press at all.
 */
@Component({
  template: `
    <kawai-accordion heading="One-way" [expanded]="open()" (expandedChange)="changed($event)">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
})
class OneWayComponent {
  readonly open = signal<boolean>(true);
  readonly follow = signal<boolean>(false);
  readonly changes: boolean[] = [];

  changed(expanded: boolean): void {
    this.changes.push(expanded);
    if (this.follow()) {
      this.open.set(expanded);
    }
  }
}

describe('KawaiAccordionComponent events', () => {
  it('emits the next expanded value, so [(expanded)] works', async () => {
    const fixture = TestBed.createComponent(TwoWayComponent);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    );
    if (!button) {
      throw new Error('header button not rendered');
    }

    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('opens and closes by itself with no binding, collapsed by default', async () => {
    const fixture = TestBed.createComponent(UnboundComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const button = host.querySelector<HTMLButtonElement>('button');
    if (!button) {
      throw new Error('header button not rendered');
    }
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.changes).toEqual([true]);

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.changes).toEqual([true, false]);
  });

  it('goes back to a one-way [expanded] the parent refused, and emits it', async () => {
    const fixture = TestBed.createComponent(OneWayComponent);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    );
    if (!button) {
      throw new Error('header button not rendered');
    }

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.changes).toEqual([false, true]);
  });

  it("emits the return to a one-way [expanded] in Angular's zone", async () => {
    const fixture = TestBed.createComponent(OneWayComponent);
    await fixture.whenStable();
    const isInZone = followZone();
    const inZone: boolean[] = [];
    fixture.componentInstance.changes.push = (): number => inZone.push(isInZone());

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')?.click();
    await fixture.whenStable();
    // The press's own emission runs wherever the browser's event does.
    expect(inZone).toEqual([false, true]);
    vi.restoreAllMocks();
  });

  it('keeps a press the one-way parent follows, now or later', async () => {
    const fixture = TestBed.createComponent(OneWayComponent);
    fixture.componentInstance.follow.set(true);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    );
    if (!button) {
      throw new Error('header button not rendered');
    }

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.changes).toEqual([false]);

    // Refused at first, then accepted later (after a save).
    fixture.componentInstance.follow.set(false);
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});

@Component({
  template: `
    <kawai-accordion heading="Locked" [(expanded)]="open" [disabled]="disabled()">
      <ng-template kawaiAccordionBody>Body</ng-template>
    </kawai-accordion>
  `,
  imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
})
class DisabledAccordionComponent {
  readonly open = signal<boolean>(true);
  readonly disabled = signal<boolean>(true);
}

describe('KawaiAccordionComponent disabled', () => {
  it('keeps the header button focusable but never toggles', async () => {
    const fixture = TestBed.createComponent(DisabledAccordionComponent);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    );
    if (!button) {
      throw new Error('header button not rendered');
    }
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(true);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    fixture.componentInstance.disabled.set(false);
    await fixture.whenStable();
    expect(button.hasAttribute('aria-disabled')).toBe(false);
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

describe('KawaiAccordionComponent looks', () => {
  @Component({
    template: `
      <kawai-accordion id="glass" look="glass" heading="Details">Body</kawai-accordion>
      <kawai-accordion id="plain" heading="Details">Body</kawai-accordion>
    `,
    imports: [KawaiAccordionComponent],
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
          looks: { plain: { accordion: { primary: { shadow: '0 0 4px red' } } } },
        }),
      ],
    });
    fixture = TestBed.createComponent(LooksHostComponent);
    await fixture.whenStable();
  });

  it('has the built-in glass', () => {
    expect(style({ id: 'glass', name: '--_kawai-accordion-variant-background' })).toBe(
      'var(--kawai-sys-color-glass)',
    );
    expect(style({ id: 'glass', name: '--_kawai-accordion-variant-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-accordion-variant-shadow' })).toBe('0 0 4px red');
    expect(style({ id: 'plain', name: '--_kawai-accordion-variant-backdrop-filter' })).toBe(''); // never set
  });
});

describe('KawaiAccordionComponent has-looks', () => {
  @Component({
    template: `
      <kawai-accordion id="glass" look="glass" heading="Details">Body</kawai-accordion>
      <kawai-accordion id="plain" heading="Details">Body</kawai-accordion>
    `,
    imports: [KawaiAccordionComponent],
  })
  class HasLooksHostComponent {}

  let fixture: ComponentFixture<HasLooksHostComponent>;

  function host(id: string): HTMLElement {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!found) {
      throw new Error(`#${id} not rendered`);
    }
    return found;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      // A look of `none` draws nothing.
      providers: [
        provideKawaiDefaults({ looks: { plain: { accordion: { primary: { shadow: 'none' } } } } }),
      ],
    });
    fixture = TestBed.createComponent(HasLooksHostComponent);
    await fixture.whenStable();
  });

  // The class sets up the looks layer, a stacking context the app's popups in the body would sit in.
  it('is set only while the variant draws looks', () => {
    expect(host('glass').classList.contains('has-looks')).toBe(true);
    expect(host('plain').classList.contains('has-looks')).toBe(false);
  });
});

describe('KawaiAccordionComponent haptics', () => {
  @Component({
    template: `
      <kawai-accordion heading="Followed" [disabled]="disabled()" [(expanded)]="expanded">
        <ng-template kawaiAccordionBody>Body</ng-template>
      </kawai-accordion>
      <kawai-accordion heading="Refused" [expanded]="false">
        <ng-template kawaiAccordionBody>Body</ng-template>
      </kawai-accordion>
    `,
    imports: [KawaiAccordionComponent, KawaiAccordionBodyDirective],
  })
  class HapticsComponent {
    readonly expanded = signal<boolean>(false);
    readonly disabled = signal<boolean>(false);
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let played: string[];

  async function press(index: number): Promise<void> {
    (fixture.nativeElement as HTMLElement).querySelectorAll('button')[index].click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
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

  it('plays open and close, and only the press when the app refuses it', async () => {
    await press(0);
    await press(0);
    expect(played).toEqual(['open', 'close']);
    await press(1);
    expect(played).toEqual(['open', 'close', 'open']);
  });

  it('plays nothing for a change from code, or while disabled', async () => {
    fixture.componentInstance.expanded.set(true);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    await press(0);
    expect(fixture.componentInstance.expanded()).toBe(true);
    expect(played).toEqual([]);
  });
});
