import { Directive, TemplateRef, inject } from '@angular/core';

/**
 * The dropdown's content, made on demand: `<ng-template kawaiDropdownContent>…</ng-template>`.
 * Created each time the dropdown opens and destroyed once it has closed, so it starts fresh and
 * costs nothing while closed. It has no context: what it shows (a tile, a row) comes from your own
 * state, set before `show()` or in the trigger's `(click)`.
 */
@Directive({ selector: 'ng-template[kawaiDropdownContent]' })
export class KawaiDropdownContentDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}
