import { Component, Type, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, form, maxLength, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { joinMessages } from '../../shared/field/field.util';
import {
  KawaiTextFieldPrefixDirective,
  KawaiTextFieldSuffixDirective,
} from './text-field-templates.directive';
import { KawaiTextFieldComponent } from './text-field.component';
import {
  KawaiTextFieldCounter,
  KawaiTextFieldError,
  KawaiTextFieldMessagePosition,
  KawaiTextFieldOverflowMode,
  KawaiTextFieldType,
} from './text-field.model';
import { pastedOnOneLine, submitImplicitly } from './text-field.util';

type NativeField = HTMLInputElement | HTMLTextAreaElement;

/** The pause after which the field announces, as in the component. */
const PAUSE_MS = 1000;

/** Like `querySelector`, but the element must be there. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
function query<T extends Element>(params: { root: ParentNode; selector: string }): T {
  const { root, selector } = params;

  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`${selector} not rendered`);
  }
  return element;
}
function native(root: Element): NativeField {
  return query<NativeField>({ root: root, selector: '.native' });
}
function status(root: Element): string {
  return query({ root: root, selector: 'kawai-text-field > [role="status"]' }).textContent;
}
/** The texts behind the native element's `aria-describedby`, in order. */
function description(root: Element): string[] {
  const ids = native(root).getAttribute('aria-describedby')?.split(' ') ?? [];
  return ids.map((id) => query({ root: root, selector: `#${id}` }).textContent.trim());
}
function type(params: { field: NativeField; text: string }): void {
  const { field, text } = params;

  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}
/** `beforeinput` as a browser sends it; returns whether the field stopped it. */
function beforeInput(params: {
  field: NativeField;
  inputType: string;
  data?: string | null;
}): boolean {
  const { field, inputType, data = null } = params;

  return !field.dispatchEvent(
    new InputEvent('beforeinput', {
      inputType: inputType,
      data: data,
      bubbles: true,
      cancelable: true,
    }),
  );
}
async function render<T>(component: Type<T>): Promise<{
  fixture: ComponentFixture<T>;
  app: T;
  root: HTMLElement;
}> {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return {
    fixture: fixture,
    app: fixture.componentInstance,
    root: fixture.nativeElement as HTMLElement,
  };
}

@Component({
  template: `
    <kawai-text-field id="plain" label="Name" value="Harbour" [maxLength]="10" />
    <kawai-text-field
      id="own"
      [label]="{ text: 'Seed', align: 'start', position: 'start' }"
      value="42"
      overflow="scroll"
      clearButton="false"
      [counter]="0"
      [maxLength]="10"
    />
    <kawai-text-field id="secret" label="Password" type="password" />
  `,
  imports: [KawaiTextFieldComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center' },
      textField: { label: { truncate: false }, strings: { password: { show: 'Reveal {label}' } } },
    }),
  ],
})
class DefaultsComponent {}

describe('KawaiTextFieldComponent defaults', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<DefaultsComponent>;
  const field = (id: string): HTMLElement =>
    query<HTMLElement>({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` });

  beforeEach(async () => {
    appDefaults.set({
      textField: {
        label: { align: 'end' },
        overflow: { mode: 'grow', maxLines: 4 },
        counter: null,
        clearButton: true,
        strings: {
          clear: '{label} leeren',
          password: { show: '{label} anzeigen', hide: '{label} verbergen' },
        },
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(DefaultsComponent);
    await fixture.whenStable();
  });

  it('merges app and local levels', () => {
    const label = query<HTMLElement>({ root: field('plain'), selector: '.label' });
    expect(label.style.textAlign).toBe('end'); // app level, over the local shared `label` key
    expect(label.classList).not.toContain('kawai-label-truncate'); // local level
    expect(native(field('plain')).localName).toBe('textarea');
    expect(field('plain').style.getPropertyValue('--_kawai-text-field-max-lines')).toBe('4');
    expect(field('plain').querySelector('.counter')).toBeNull();
    expect(query({ root: field('plain'), selector: '.clear' }).getAttribute('aria-label')).toBe(
      'Name leeren',
    );
    const button = query<HTMLButtonElement>({
      root: field('secret'),
      selector: '.button:not(.clear)',
    });
    expect(button.getAttribute('aria-label')).toBe('Reveal Password'); // local level
  });

  it('lets instance inputs win, and turns a null counter back on', () => {
    expect(query<HTMLElement>({ root: field('own'), selector: '.label' }).style.textAlign).toBe(
      'start',
    );
    expect(field('own').classList).toContain('label-start');
    expect(native(field('own')).localName).toBe('input');
    expect(field('own').querySelector('.clear')).toBeNull();
    expect(query({ root: field('own'), selector: '.counter' }).textContent).toBe('2/10');
  });

  it('keeps types that cannot grow on one line', () => {
    expect(native(field('secret')).localName).toBe('input');
  });

  it('follows a signal default live, down to the shared label key', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(native(field('plain')).localName).toBe('input');
    expect(query({ root: field('plain'), selector: '.counter' }).textContent).toBe('7/10');
    expect(query<HTMLElement>({ root: field('plain'), selector: '.label' }).style.textAlign).toBe(
      'center',
    );
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <kawai-text-field
      label="Tile"
      aria-describedby="extra"
      [hint]="hint()"
      [hintPosition]="hintPosition()"
      [error]="error()"
      [errors]="errors()"
      [errorPosition]="errorPosition()"
      [invalid]="invalid()"
      [touched]="touched()"
      [maxLength]="maxLength()"
      [counter]="counter()"
      [(value)]="value"
    />
    <p id="extra">Extra</p>
    <button id="after">After</button>
  `,
  imports: [KawaiTextFieldComponent],
})
class MessagesComponent {
  readonly hint = signal<string | undefined>('For example 07-mb');
  readonly hintPosition = signal<KawaiTextFieldMessagePosition>('border');
  readonly error = signal<string>('');
  readonly errors = signal<KawaiTextFieldError[]>([]);
  readonly errorPosition = signal<KawaiTextFieldMessagePosition>('border');
  readonly invalid = signal<boolean>(false);
  readonly touched = signal<boolean>(true);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly counter = signal<KawaiTextFieldCounter | null>(0);
  readonly value = signal<string>('');
}

describe('KawaiTextFieldComponent hint, error and counter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('describes the field with the error, the hint, the own ids and the count, in order', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    expect(description(root)).toEqual(['For example 07-mb', 'Extra']);
    expect(
      query({ root: root, selector: 'kawai-text-field' }).hasAttribute('aria-describedby'),
    ).toBe(false);

    app.error.set('No such tile');
    app.maxLength.set(5);
    await fixture.whenStable();
    const all = ['No such tile', 'For example 07-mb', 'Extra', 'Characters left: 5'];
    expect(description(root)).toEqual(all);
    // In the border, the error has the hint's place.
    expect(root.querySelector('.hint')).toBeNull();
    await expectNoAxeViolations(root);

    app.errorPosition.set('below');
    app.hintPosition.set('below');
    await fixture.whenStable();
    expect(description(root)).toEqual(all);
    expect(Array.from(root.querySelectorAll('.below'), (each) => each.textContent.trim())).toEqual([
      'No such tile',
      'For example 07-mb',
    ]);
    await expectNoAxeViolations(root);
  });

  it('shows an error only once touched; `error` works alone and beats `errors`', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    app.touched.set(false);
    app.error.set('Own');
    app.errors.set([{ kind: 'required' }, { kind: 'pattern', message: 'From the form' }]);
    await fixture.whenStable();
    expect(root.querySelector('.error')).toBeNull();
    expect(native(root).hasAttribute('aria-invalid')).toBe(false);

    app.touched.set(true);
    await fixture.whenStable();
    expect(query({ root: root, selector: '.error' }).textContent.trim()).toBe('Own');
    expect(native(root).getAttribute('aria-invalid')).toBe('true');
    expect(query({ root: root, selector: 'kawai-text-field' }).classList).toContain('invalid');

    app.error.set('');
    app.invalid.set(true);
    await fixture.whenStable();
    expect(query({ root: root, selector: '.error' }).textContent.trim()).toBe('From the form');
  });

  it('announces an error only while focus is inside, once, and empties on leaving', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const settle = (): void => {
      fixture.detectChanges();
      vi.advanceTimersByTime(PAUSE_MS);
      fixture.detectChanges();
    };
    app.error.set('Outside');
    settle();
    expect(status(root)).toBe('');

    native(root).focus(); // heard with the field's description
    settle();
    expect(status(root)).toBe('');
    app.error.set('Inside');
    settle();
    expect(status(root)).toBe('Inside');

    query<HTMLButtonElement>({ root: root, selector: '#after' }).focus();
    fixture.detectChanges();
    expect(status(root)).toBe('');
  });

  it('announces an error again when it comes back, also without typing', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const settle = (): void => {
      fixture.detectChanges();
      vi.advanceTimersByTime(PAUSE_MS);
      fixture.detectChanges();
    };
    native(root).focus();
    app.error.set('No such tile');
    settle();
    expect(status(root)).toBe('No such tile');
    app.error.set('');
    fixture.detectChanges();
    expect(status(root)).toBe('');
    app.error.set('No such tile');
    settle();
    expect(status(root)).toBe('No such tile');
  });

  it('shows a cut-off hint or error in a tooltip while the field has focus, never as a tab stop', async () => {
    // jsdom has no layout: every message counts as cut off.
    const scrollWidth = vi
      .spyOn(Element.prototype, 'scrollWidth', 'get')
      .mockImplementation(function (this: Element): number {
        return this.matches('.message-text') ? 200 : 0;
      });
    const tooltip = (): string | undefined => document.querySelector('.kawai-tooltip')?.textContent;
    const { fixture, app, root } = await render(MessagesComponent);
    expect(tooltip()).toBeUndefined();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    native(root).focus();
    expect(tooltip()).toBe('For example 07-mb');
    expect(query({ root: root, selector: '.message-text' }).hasAttribute('tabindex')).toBe(false);

    app.error.set('No such tile'); // takes the hint's place while focus is inside
    await fixture.whenStable();
    expect(document.querySelectorAll('.kawai-tooltip')).toHaveLength(1);
    expect(tooltip()).toBe('No such tile');
    app.error.set('Still no such tile');
    await fixture.whenStable();
    expect(tooltip()).toBe('Still no such tile');
    expect(query({ root: root, selector: '.message-text' }).hasAttribute('tabindex')).toBe(false);

    query<HTMLButtonElement>({ root: root, selector: '#after' }).focus();
    expect(tooltip()).toBeUndefined();
    scrollWidth.mockRestore();
  });

  it('announces the count once per pause, after a new error, and keeps the description still', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    app.maxLength.set(5);
    await fixture.whenStable();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const field = native(root);
    field.focus();
    for (const text of ['a', 'ab', 'abc']) {
      type({ field: field, text: text });
      fixture.detectChanges();
      vi.advanceTimersByTime(PAUSE_MS / 2);
    }
    fixture.detectChanges();
    expect(query({ root: root, selector: '.counter' }).textContent).toBe('3/5'); // seen at once
    expect(description(root).at(-1)).toBe('Characters left: 5');
    expect(status(root)).toBe('');
    vi.advanceTimersByTime(PAUSE_MS / 2);
    fixture.detectChanges();
    expect(status(root)).toBe('Characters left: 2');
    expect(description(root).at(-1)).toBe('Characters left: 2');

    type({ field: field, text: 'abcdefg' });
    app.error.set('Too long');
    fixture.detectChanges();
    vi.advanceTimersByTime(PAUSE_MS);
    fixture.detectChanges();
    expect(status(root)).toBe('Too long. Characters over the limit: 2');
  });

  it('shows the counter from a number or a share of the limit, always when too long', async () => {
    const { fixture, app, root } = await render(MessagesComponent);
    const shown = async (params: {
      counter: KawaiTextFieldCounter | null;
      value: string;
    }): Promise<boolean> => {
      const { counter, value } = params;

      app.counter.set(counter);
      app.value.set(value);
      await fixture.whenStable();
      return root.querySelector('.counter') !== null;
    };
    expect(await shown({ counter: 0, value: '' })).toBe(false); // no `maxLength`
    app.maxLength.set(4);
    expect(await shown({ counter: 0, value: '' })).toBe(true);
    expect(await shown({ counter: 3, value: 'ab' })).toBe(false);
    expect(await shown({ counter: 3, value: 'abc' })).toBe(true);
    expect(await shown({ counter: '75%', value: 'ab' })).toBe(false);
    expect(await shown({ counter: '75%', value: 'abc' })).toBe(true);
    expect(await shown({ counter: 9, value: 'abcde' })).toBe(true);
    expect(await shown({ counter: null, value: 'abc' })).toBe(false);
  });

  it('is invalid by itself when too long, and only `stop` sets the native maxlength', async () => {
    @Component({
      template: `<kawai-text-field id="allow" label="A" value="abc" [maxLength]="2" />
        <kawai-text-field
          id="stop"
          label="B"
          value="ab"
          [maxLength]="2"
          maxLengthBehavior="stop"
        />`,
      imports: [KawaiTextFieldComponent],
    })
    class LengthComponent {}
    const { root } = await render(LengthComponent);
    const allow = native(query({ root: root, selector: '#allow' }));
    const stop = native(query({ root: root, selector: '#stop' }));
    expect(allow.getAttribute('aria-invalid')).toBe('true');
    expect(allow.hasAttribute('maxlength')).toBe(false);
    expect(query({ root: root, selector: '#allow .counter' }).classList).toContain('over');
    expect(stop.hasAttribute('aria-invalid')).toBe(false);
    expect(stop.getAttribute('maxlength')).toBe('2');
  });

  it('warns when it is shown as invalid with nothing saying why', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      template: `<kawai-text-field label="Quiet" invalid />
        <kawai-text-field label="Told" invalid error="Wrong" />
        <kawai-text-field label="Linked" invalid aria-describedby="why" />
        <kawai-text-field label="Counted" value="abc" [maxLength]="2" />
        <kawai-text-field label="Lines" type="email" lineBreaks />
        <p id="why">Wrong</p>`,
      imports: [KawaiTextFieldComponent],
    })
    class WarnComponent {}
    await render(WarnComponent);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"Quiet" is shown as invalid'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`lineBreaks` does nothing'));
    warn.mockRestore();
  });
});

@Component({
  template: `
    <form (submit)="submitted($event)">
      <kawai-text-field
        label="Save name"
        [type]="type()"
        [overflow]="overflow()"
        [lineBreaks]="lineBreaks()"
        [readonly]="readonly()"
        [(value)]="value"
      />
      @if (button() !== 'none') {
        <button type="submit" [disabled]="button() === 'disabled'">Save</button>
      }
      @if (other()) {
        <input aria-label="Other" />
      }
    </form>
  `,
  imports: [KawaiTextFieldComponent],
})
class GrowComponent {
  readonly type = signal<KawaiTextFieldType>('text');
  readonly overflow = signal<KawaiTextFieldOverflowMode>('grow');
  readonly lineBreaks = signal<boolean>(false);
  readonly readonly = signal<boolean>(false);
  readonly button = signal<'enabled' | 'disabled' | 'none'>('enabled');
  readonly other = signal<boolean>(false);
  readonly value = signal<string>('');
  submits = 0;

  submitted(event: Event): void {
    event.preventDefault();
    this.submits++;
  }
}

describe('KawaiTextFieldComponent native element', () => {
  it('picks the element from type, overflow and lineBreaks', async () => {
    const { fixture, app, root } = await render(GrowComponent);
    expect(native(root).localName).toBe('textarea');
    expect(query({ root: root, selector: 'kawai-text-field' }).classList).toContain('grow');
    app.overflow.set('scroll');
    await fixture.whenStable();
    expect(native(root).localName).toBe('input');
    app.lineBreaks.set(true);
    await fixture.whenStable();
    expect(native(root).localName).toBe('textarea');
    expect(query<HTMLLabelElement>({ root: root, selector: '.label' }).control).toBe(native(root));
  });

  it('submits on Enter like an input: default button, disabled button, none', async () => {
    const { fixture, app, root } = await render(GrowComponent);
    const enter = (): boolean => beforeInput({ field: native(root), inputType: 'insertLineBreak' });
    expect(enter()).toBe(true);
    expect(app.submits).toBe(1);

    app.button.set('disabled');
    await fixture.whenStable();
    expect(enter()).toBe(true);
    expect(app.submits).toBe(1);

    app.button.set('none');
    await fixture.whenStable();
    enter();
    expect(app.submits).toBe(2);
    app.other.set(true); // a second text input keeps a form with no button from submitting
    await fixture.whenStable();
    enter();
    expect(app.submits).toBe(2);
  });

  it('submits on Enter while read-only, where browsers send no beforeinput', async () => {
    const { fixture, app, root } = await render(GrowComponent);
    const enter = (): void => {
      native(root).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };
    enter();
    expect(app.submits).toBe(0);
    app.readonly.set(true);
    await fixture.whenStable();
    enter();
    expect(app.submits).toBe(1);
  });

  it('finds the default button of a form inside a shadow root', () => {
    const root = document.createElement('div').attachShadow({ mode: 'open' });
    root.innerHTML = '<form><textarea></textarea><button disabled>Save</button></form>';
    const form = query<HTMLFormElement>({ root: root, selector: 'form' });
    const submit = vi.spyOn(form, 'requestSubmit').mockReturnValue();
    submitImplicitly(query<HTMLTextAreaElement>({ root: root, selector: 'textarea' }));
    expect(submit).not.toHaveBeenCalled(); // the button is disabled
  });

  it('lets Enter start a new line with lineBreaks', async () => {
    const { fixture, app, root } = await render(GrowComponent);
    app.lineBreaks.set(true);
    await fixture.whenStable();
    expect(beforeInput({ field: native(root), inputType: 'insertLineBreak' })).toBe(false);
    type({ field: native(root), text: 'a\nb' });
    expect(app.value()).toBe('a\nb');
    expect(app.submits).toBe(0);
  });

  it('keeps line breaks out of a growing field: pasted, typed and bound', async () => {
    const { fixture, app, root } = await render(GrowComponent);
    const execCommand = vi.fn<(command: string, ui: boolean, text: string) => boolean>();
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });
    expect(
      beforeInput({ field: native(root), inputType: 'insertFromPaste', data: 'one line' }),
    ).toBe(false);
    expect(
      beforeInput({ field: native(root), inputType: 'insertFromPaste', data: 'a\r\nb\n' }),
    ).toBe(true);
    expect(execCommand).toHaveBeenCalledExactlyOnceWith('insertText', false, 'a b');
    Reflect.deleteProperty(document, 'execCommand');

    type({ field: native(root), text: 'dropped\nin' });
    expect(native(root).value).toBe('dropped in');
    expect(app.value()).toBe('dropped in');

    app.value.set('from\nthe app');
    await fixture.whenStable();
    expect(native(root).value).toBe('from the app');
    expect(app.value()).toBe('from\nthe app'); // untouched until the user types
  });

  it('cleans pasted text and joins messages', () => {
    expect(pastedOnOneLine('\r\na\r\nb\nc\n\n')).toBe('a b c');
    expect(joinMessages(['Wrong', 'Left: 2'])).toBe('Wrong. Left: 2');
    expect(joinMessages(['Wrong!', 'Left: 2'])).toBe('Wrong! Left: 2');
  });

  it('fades the sides where text goes on, and measures the caret while focused', async () => {
    @Component({
      template: `<kawai-text-field label="Password" type="password" value="0123456789" />`,
      imports: [KawaiTextFieldComponent],
    })
    class FadeComponent {}
    const { root } = await render(FadeComponent);
    const field = query<HTMLInputElement>({ root: root, selector: 'input.native' });
    const px = (name: string): string =>
      field.style.getPropertyValue(`--_kawai-text-field-${name}`);
    expect(field.classList).not.toContain('fade'); // jsdom has no layout: nothing overflows

    Object.defineProperty(field, 'clientWidth', { value: 100 });
    Object.defineProperty(field, 'scrollWidth', { value: 200 });
    field.scrollLeft = 31;
    field.dispatchEvent(new Event('scroll'));
    expect(field.classList).toContain('fade');
    expect([px('hidden-left'), px('hidden-right')]).toEqual(['30px', '68px']);
    expect(px('caret-left')).toBe(''); // not focused: the caret is nowhere

    field.focus();
    field.setSelectionRange(5, 5); // half of the text: 100px in, 69px after the left side
    field.dispatchEvent(new Event('selectionchange'));
    expect([px('caret-left'), px('caret-right')]).toEqual(['69px', '31px']);
    field.setSelectionRange(0, 0); // scrolled out of view: near neither side
    field.dispatchEvent(new Event('selectionchange'));
    expect(px('caret-left')).toBe('');
  });

  it('focuses the field and selects its text with select()', async () => {
    @Component({
      template: `<kawai-text-field label="Name" value="Harbour" />`,
      imports: [KawaiTextFieldComponent],
    })
    class SelectComponent {
      readonly field = viewChild.required<KawaiTextFieldComponent>(KawaiTextFieldComponent);
    }
    const { app, root } = await render(SelectComponent);
    app.field().select();
    const field = native(root);
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 7]);
  });

  it('hands native attributes over and takes them off the host', async () => {
    @Component({
      template: `<kawai-text-field
        label="Mail"
        type="email"
        name="mail"
        placeholder="a@b.c"
        autocomplete="email"
        inputmode="email"
        enterkeyhint="go"
        spellcheck="false"
        required
      />`,
      imports: [KawaiTextFieldComponent],
    })
    class NativeComponent {}
    const { root } = await render(NativeComponent);
    const host = query({ root: root, selector: 'kawai-text-field' });
    const expected = {
      type: 'email',
      name: 'mail',
      placeholder: 'a@b.c',
      autocomplete: 'email',
      inputmode: 'email',
      enterkeyhint: 'go',
      spellcheck: 'false',
    };
    for (const [name, value] of Object.entries(expected)) {
      expect(native(root).getAttribute(name)).toBe(value);
      expect(host.hasAttribute(name)).toBe(false);
    }
    expect(native(root).required).toBe(true);
  });
});

@Component({
  template: `
    <form (submit)="$event.preventDefault()">
      <kawai-text-field
        label="Password"
        name="password"
        clearButton
        [type]="type()"
        [readonly]="readonly()"
        [disabled]="disabled()"
        [(value)]="value"
      >
        <ng-template kawaiTextFieldPrefix><i id="icon">*</i></ng-template>
        <ng-template kawaiTextFieldSuffix let-value let-disabled="disabled">
          <button type="button" id="own" [disabled]="disabled">{{ value }}</button>
        </ng-template>
      </kawai-text-field>
      <button type="submit" id="submit">Go</button>
    </form>
  `,
  imports: [KawaiTextFieldComponent, KawaiTextFieldPrefixDirective, KawaiTextFieldSuffixDirective],
})
class ButtonsComponent {
  readonly type = signal<KawaiTextFieldType>('password');
  readonly readonly = signal<boolean>(false);
  readonly disabled = signal<boolean>(false);
  readonly value = signal<string>('secret');
}

describe('KawaiTextFieldComponent buttons and templates', () => {
  const toggle = (root: HTMLElement): HTMLButtonElement =>
    query<HTMLButtonElement>({ root: root, selector: '.button:not(.clear)' });
  const click = (params: { button: HTMLElement; detail: number }): void => {
    const { button, detail } = params;

    button.dispatchEvent(
      new MouseEvent('click', { detail: detail, bubbles: true, cancelable: true }),
    );
  };

  it('clears the text, focuses the field, and hides while there is nothing to clear', async () => {
    const { fixture, app, root } = await render(ButtonsComponent);
    const clear = query<HTMLButtonElement>({ root: root, selector: '.clear' });
    expect(clear.getAttribute('aria-label')).toBe('Clear Password');
    expect(clear.classList).not.toContain('hidden');
    clear.click();
    await fixture.whenStable();
    expect(app.value()).toBe('');
    expect(native(root).value).toBe('');
    expect(document.activeElement).toBe(native(root));
    expect(clear.classList).toContain('hidden');
  });

  it('shows and hides the password, with its name and a message', async () => {
    const { fixture, root } = await render(ButtonsComponent);
    const field = native(root);
    expect(field.getAttribute('spellcheck')).toBe('false');
    expect(field.getAttribute('autocapitalize')).toBe('off');
    expect(toggle(root).getAttribute('aria-label')).toBe('Show Password');

    toggle(root).focus();
    click({ button: toggle(root), detail: 0 }); // keyboard: focus stays
    await fixture.whenStable();
    expect(field.getAttribute('type')).toBe('text');
    expect(toggle(root).getAttribute('aria-label')).toBe('Hide Password');
    expect(toggle(root).hasAttribute('aria-pressed')).toBe(false);
    expect(status(root)).toBe('Password is visible');
    expect(document.activeElement).toBe(toggle(root));
    await expectNoAxeViolations(root);

    field.setSelectionRange(2, 3);
    click({ button: toggle(root), detail: 1 }); // mouse: back to the field, cursor kept
    await fixture.whenStable();
    expect(field.getAttribute('type')).toBe('password');
    expect(status(root)).toBe('Password is hidden');
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 3]);
  });

  it('hides the password on submit, reset, disabling and a page from the cache', async () => {
    const { fixture, app, root } = await render(ButtonsComponent);
    const field = native(root);
    const form = query<HTMLFormElement>({ root: root, selector: 'form' });
    const show = (): void => {
      click({ button: toggle(root), detail: 1 });
      expect(field.getAttribute('type')).toBe('text');
    };
    show();
    query<HTMLButtonElement>({ root: root, selector: '#submit' }).click();
    expect(field.getAttribute('type')).toBe('password'); // at once, before the browser goes on

    show();
    form.reset();
    expect(field.getAttribute('type')).toBe('password');
    await new Promise((resolve) => setTimeout(resolve));
    expect(field.value).toBe('secret'); // `value` again, and never in the markup
    expect(field.hasAttribute('value')).toBe(false);

    show();
    const pageShow = new Event('pageshow');
    Object.defineProperty(pageShow, 'persisted', { value: true });
    window.dispatchEvent(pageShow);
    expect(field.getAttribute('type')).toBe('password');

    show();
    app.disabled.set(true);
    await fixture.whenStable();
    expect(field.getAttribute('type')).toBe('password');
  });

  it('blocks typing and clear while read-only or disabled; only disabled blocks show', async () => {
    const { fixture, app, root } = await render(ButtonsComponent);
    const field = native(root);
    const blocked = (): void => {
      expect(field.readOnly).toBe(true);
      type({ field: field, text: 'changed' });
      query<HTMLButtonElement>({ root: root, selector: '.clear' }).click();
      expect(app.value()).toBe('secret');
    };
    app.readonly.set(true);
    await fixture.whenStable();
    blocked();
    expect(field.hasAttribute('aria-disabled')).toBe(false);
    expect(
      new FormData(query<HTMLFormElement>({ root: root, selector: 'form' })).has('password'),
    ).toBe(true);
    click({ button: toggle(root), detail: 1 });
    expect(field.getAttribute('type')).toBe('text');

    app.readonly.set(false);
    app.disabled.set(true);
    await fixture.whenStable();
    blocked();
    expect(field.getAttribute('aria-disabled')).toBe('true');
    expect(field.disabled).toBe(false);
    // As with a native disabled field, the form is sent without it.
    expect(
      new FormData(query<HTMLFormElement>({ root: root, selector: 'form' })).has('password'),
    ).toBe(false);
    click({ button: toggle(root), detail: 1 });
    await fixture.whenStable();
    expect(field.getAttribute('type')).toBe('password');
    await expectNoAxeViolations(root);
  });

  it('gives templates the state, and focuses the field from their non-interactive parts', async () => {
    const { fixture, app, root } = await render(ButtonsComponent);
    const own = query<HTMLButtonElement>({ root: root, selector: '#own' });
    expect(own.textContent).toBe('secret');
    const press = (element: Element): boolean =>
      !element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(press(own)).toBe(false); // the app's button acts as usual
    expect(document.activeElement).not.toBe(native(root));
    expect(press(query({ root: root, selector: '#icon' }))).toBe(true);
    expect(document.activeElement).toBe(native(root));

    app.disabled.set(true);
    await fixture.whenStable();
    expect(own.disabled).toBe(true);
  });
});

describe('KawaiTextFieldComponent label positions', () => {
  it('puts the label on top, in the border, or only in the accessibility tree', async () => {
    @Component({
      template: `<kawai-text-field [label]="{ text: 'Name', truncate: false, position: at() }" />`,
      imports: [KawaiTextFieldComponent],
    })
    class PositionComponent {
      readonly at = signal<'top' | 'border' | 'hidden'>('top');
    }
    const { fixture, app, root } = await render(PositionComponent);
    expect(root.querySelector('kawai-text-field > .label')).not.toBeNull();

    app.at.set('border');
    await fixture.whenStable();
    const label = query<HTMLLabelElement>({ root: root, selector: '.edge.top > .label' });
    expect(label.control).toBe(native(root));
    expect(label.classList).toContain('kawai-label-truncate'); // always one line there

    app.at.set('hidden');
    await fixture.whenStable();
    expect(query({ root: root, selector: '.label' }).classList).toContain('kawai-label-hidden');
    await expectNoAxeViolations(root);
  });
});

describe('KawaiTextFieldComponent in forms', () => {
  it('works with Signal Forms: messages, maxLength, touched and focus', async () => {
    @Component({
      template: `<kawai-text-field label="Name" [formField]="game.name" />
        <button id="after">After</button>`,
      imports: [KawaiTextFieldComponent, FormField],
    })
    class SignalFormComponent {
      readonly model = signal<{ name: string }>({ name: '' });
      readonly game = form(this.model, (path) => {
        required(path.name, { message: 'Give it a name' });
        maxLength(path.name, 5, { message: 'Too long' });
      });
    }
    const { fixture, app, root } = await render(SignalFormComponent);
    expect(native(root).required).toBe(true);
    expect(query({ root: root, selector: '.counter' }).textContent).toBe('0/5');
    expect(root.querySelector('.error')).toBeNull();

    app.game.name().focusBoundControl();
    expect(document.activeElement).toBe(native(root));
    query<HTMLButtonElement>({ root: root, selector: '#after' }).focus();
    await fixture.whenStable();
    expect(app.game.name().touched()).toBe(true);
    expect(query({ root: root, selector: '.error' }).textContent.trim()).toBe('Give it a name');

    type({ field: native(root), text: 'Harbour' });
    await fixture.whenStable();
    expect(app.model().name).toBe('Harbour');
    expect(query({ root: root, selector: '.error' }).textContent.trim()).toBe('Too long');
  });

  it('works with a reactive FormControl, and shows null as empty', async () => {
    @Component({
      template: `<kawai-text-field
          label="Name"
          clearButton
          [formControl]="name"
          [error]="name.touched && name.invalid ? 'Give it a name' : undefined"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiTextFieldComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      readonly name = new FormControl<string | null>('Harbour', Validators.required);
      readonly changes: string[] = [];
    }
    const { fixture, app, root } = await render(ReactiveComponent);
    expect(native(root).value).toBe('Harbour');
    type({ field: native(root), text: 'Port' });
    expect(app.name.value).toBe('Port');

    app.name.reset();
    await fixture.whenStable();
    expect(native(root).value).toBe('');
    expect(query({ root: root, selector: '.clear' }).classList).toContain('hidden');
    expect(app.changes).toEqual(['Port']); // only the user's change emits

    native(root).focus();
    query<HTMLButtonElement>({ root: root, selector: '.clear' }).focus(); // inside the control: not touched yet
    expect(app.name.touched).toBe(false);
    query<HTMLButtonElement>({ root: root, selector: '#after' }).focus();
    await fixture.whenStable();
    expect(app.name.touched).toBe(true);
    expect(query({ root: root, selector: '.error' }).textContent.trim()).toBe('Give it a name');
  });

  it('takes back what a reactive form rejects, and keeps the caret', async () => {
    @Component({
      template: `<kawai-text-field label="Seed" [formControl]="seed" />`,
      imports: [KawaiTextFieldComponent, ReactiveFormsModule],
    })
    class DigitsComponent {
      readonly seed = new FormControl<string>('12', { nonNullable: true });

      constructor() {
        this.seed.valueChanges.subscribe((seed) => {
          this.seed.setValue(seed.replace(/\D/g, ''), { emitEvent: false });
        });
      }
    }
    const { fixture, app, root } = await render(DigitsComponent);
    const field = native(root);
    field.focus();
    for (let times = 0; times < 2; times++) {
      field.value = '1a2';
      field.setSelectionRange(2, 2); // after the "a"
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(app.seed.value).toBe('12');
      expect(field.value).toBe('12');
      expect([field.selectionStart, field.selectionEnd]).toEqual([1, 1]);
    }
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-text-field label="Name" [(ngModel)]="name" />`,
      imports: [KawaiTextFieldComponent, FormsModule],
    })
    class NgModelComponent {
      name = 'Harbour';
    }
    const { app, root } = await render(NgModelComponent);
    expect(native(root).value).toBe('Harbour');
    type({ field: native(root), text: 'Port' });
    expect(app.name).toBe('Port');
  });
});

describe('KawaiTextFieldComponent looks', () => {
  @Component({
    template: `
      <kawai-text-field id="glass" look="glass" label="Tile" hint="For example 07-mb" />
      <kawai-text-field
        id="plain"
        [label]="{ text: 'Tile', position: 'border' }"
        hint="For example 07-mb"
      />
    `,
    imports: [KawaiTextFieldComponent],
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

  /** Measures as soon as it observes, as a browser does; jsdom has no `ResizeObserver`. */
  class FakeResizeObserver {
    constructor(private readonly _callback: ResizeObserverCallback) {}
    observe(): void {
      this._callback([], this as unknown as ResizeObserver);
    }
    disconnect(): void {
      // Nothing to let go of.
    }
  }

  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    TestBed.configureTestingModule({
      providers: [
        // The default variant with a look of its own, as an app adds one.
        provideKawaiDefaults({
          looks: {
            plain: {
              textField: {
                primary: {
                  shadow: '0 0 4px red',
                  hover: { shadow: '0 0 8px red' },
                  borderGradient: 'linear-gradient(red, blue)',
                },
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
    expect(style({ id: 'glass', name: '--_kawai-text-field-variant-background' })).toBe(
      'var(--kawai-sys-color-glass)',
    );
    expect(style({ id: 'glass', name: '--_kawai-text-field-variant-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-shadow' })).toBe('0 0 4px red');
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-shadow-hover' })).toBe(
      '0 0 8px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-shadow-error' })).toBe('none'); // a distinct state
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-backdrop-filter' })).toBe(''); // never set
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('draws a gradient border in place of the border color, open under the texts in it', () => {
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-border-color' })).toBe(
      'transparent',
    );
    // A distinct state without a gradient of its own keeps its color.
    expect(style({ id: 'plain', name: '--_kawai-text-field-variant-border-color-error' })).toBe(
      'var(--kawai-sys-color-danger)',
    );
    const frame = host('plain').querySelector<HTMLElement>('.frame');
    const gaps = frame?.style.getPropertyValue('--_kawai-field-gaps') ?? '';
    expect(gaps.match(/linear-gradient/g)?.length).toBe(2); // the label and the hint
  });

  it('blurs behind the texts in the border with a blurred frame', () => {
    const box = (id: string): Element | null => host(id).querySelector('kawai-field-box');
    expect(box('glass')?.classList).toContain('frosted');
    expect(box('plain')?.classList).not.toContain('frosted');
  });
});

describe('KawaiTextFieldComponent has-looks', () => {
  @Component({
    template: `
      <kawai-text-field id="glass" look="glass" label="Tile" />
      <kawai-text-field id="plain" label="Tile" />
    `,
    imports: [KawaiTextFieldComponent],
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
    fixture = TestBed.createComponent(HasLooksHostComponent);
    await fixture.whenStable();
  });

  // The class sets up the frame's looks, a stacking context the app's popups in the prefix or
  // suffix would sit in.
  it('is set only while the variant draws looks', () => {
    const hasLooks = (id: string): boolean | undefined =>
      host(id).querySelector('.field')?.classList.contains('has-looks');
    expect(hasLooks('glass')).toBe(true);
    expect(hasLooks('plain')).toBe(false);
  });
});
