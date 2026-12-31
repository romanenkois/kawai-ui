import { DOCUMENT } from '@angular/common';
import { computed, inject } from '@angular/core';

import { injectKawaiDefaults } from '../defaults/kawai-defaults';
import type { KawaiMotion } from '../ui/shared/motion/motion.model';

/** On `<html>` while a switch's view transition runs: kawai-theme.css styles it. */
const SWITCHING_CLASS = 'kawai-theme-switching';
/** Next to {@link SWITCHING_CLASS} while the new look is revealed from a point. */
const REVEAL_CLASS = 'kawai-theme-reveal';
/** The reveal's center and final radius, which the reveal keyframes read. */
const REVEAL_PROPERTIES = {
  x: '--_kawai-theme-reveal-x',
  y: '--_kawai-theme-reveal-y',
  radius: '--_kawai-theme-reveal-radius',
} as const;

/** The latest switch, so an earlier one that ends late leaves its successor's classes alone. */
let latestSwitch = 0;

/** Where a switch of the theme or the contrast applies, and how it shows. */
export interface KawaiThemeSwitchOptions {
  /** The element that gets the attribute. Default `<html>`, the whole page. */
  target?: Element;
  /**
   * Reveal the new look in a growing circle from here, instead of a crossfade: an element (its
   * center; e.g. the toggle that was pressed) or a point in viewport pixels (a pointer event's
   * `clientX` and `clientY`).
   */
  from?: Element | { x: number; y: number };
}

/** Sets an attribute, showing the change; see `KawaiThemeSwitch.set()`. */
export type AttributeSwitch = (params: {
  value: string;
  options: KawaiThemeSwitchOptions | undefined;
}) => Promise<void>;

/**
 * What `injectKawaiTheme()` and `injectKawaiContrast()` share: setting an attribute the theme
 * stylesheet reads inside a view transition of the page. Call it in an injection context.
 * Internal, not exported from the package.
 */
export function injectAttributeSwitch(attribute: string): AttributeSwitch {
  const document = inject(DOCUMENT);
  const levels = injectKawaiDefaults();

  const motion = computed<KawaiMotion>(
    () => [...levels()].reverse().find((level) => level.motion !== undefined)?.motion ?? 'subtle',
  );

  return (params): Promise<void> => {
    const { value, options = {} } = params;
    const { target = document.documentElement, from } = options;

    const apply = (): void => {
      target.setAttribute(attribute, value);
    };

    const view = document.defaultView;
    const still =
      motion() === 'none' ||
      !view ||
      typeof document.startViewTransition !== 'function' ||
      view.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      apply();
      return Promise.resolve();
    }

    const root = document.documentElement;
    const id = ++latestSwitch;

    root.classList.add(SWITCHING_CLASS);
    if (from) {
      revealFrom({ root: root, view: view, from: from });
    } else {
      root.classList.remove(REVEAL_CLASS);
    }

    const transition = document.startViewTransition(apply);

    return transition.finished.then(
      () => {
        endSwitch({ root: root, id: id });
      },
      () => {
        endSwitch({ root: root, id: id });
      },
    );
  };
}

/** Sets the reveal's center and radius: far enough to reach the farthest viewport corner. */
function revealFrom(params: {
  root: HTMLElement;
  view: Window;
  from: Element | { x: number; y: number };
}): void {
  const { root, view, from } = params;

  const center = from instanceof Element ? centerOf(from) : from;

  const radius = Math.hypot(
    Math.max(center.x, view.innerWidth - center.x),
    Math.max(center.y, view.innerHeight - center.y),
  );

  root.style.setProperty(REVEAL_PROPERTIES.x, `${center.x}px`);
  root.style.setProperty(REVEAL_PROPERTIES.y, `${center.y}px`);
  root.style.setProperty(REVEAL_PROPERTIES.radius, `${radius}px`);
  root.classList.add(REVEAL_CLASS);
}

/** The center of an element's box, in viewport pixels. */
function centerOf(element: Element): { x: number; y: number } {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** Takes the switch's classes and properties off `<html>`, unless a later switch has begun. */
function endSwitch(params: { root: HTMLElement; id: number }): void {
  const { root, id } = params;
  if (id !== latestSwitch) {
    return;
  }

  root.classList.remove(SWITCHING_CLASS, REVEAL_CLASS);
  for (const property of Object.values(REVEAL_PROPERTIES)) {
    root.style.removeProperty(property);
  }
}
