import { afterEveryRender, isDevMode } from '@angular/core';

import { TOOLTIP_ID_PREFIX } from '../../ui/directives/tooltip/tooltip.controller';

/**
 * Dev mode: warns once per attribute when `aria-*` sits on a component's host, where it doesn't
 * reach the inner control that screen readers read (`[attr.aria-describedby]` instead of the
 * `[aria-describedby]` input). A `kawaiTooltip` on the host describing it is fine. Call it in an
 * injection context, such as a constructor.
 */
export function warnAboutHostAria(params: {
  host: HTMLElement;
  selector: string;
  inputs: readonly string[];
  target: string;
}): void {
  const { host, selector, inputs, target } = params;

  const warned = new Set<string>();
  afterEveryRender({
    read: () => {
      for (const { name, value } of Array.from(host.attributes)) {
        if (!name.startsWith('aria-') || warned.has(name)) {
          continue;
        }
        if (name === 'aria-describedby' && isTooltipDescription(value)) {
          continue;
        }
        warned.add(name);
        if (isDevMode()) {
          console.warn(
            inputs.includes(name)
              ? `${selector}: \`${name}\` is on <${selector}>, not its ${target}. Bind the ` +
                  `input, \`[${name}]\`, not \`[attr.${name}]\`.`
              : `${selector}: \`${name}\` on <${selector}> doesn't reach its ${target}. Only ` +
                  `${inputs.map((input) => `\`${input}\``).join(', ')} do, as inputs.`,
          );
        }
      }
    },
  });
}

/** Whether every id in `aria-describedby` is a `kawaiTooltip` describing the host while open. */
function isTooltipDescription(value: string): boolean {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .every((id) => id.startsWith(TOOLTIP_ID_PREFIX));
}
