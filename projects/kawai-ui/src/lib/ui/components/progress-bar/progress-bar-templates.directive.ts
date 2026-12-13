import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiProgressBarCheckpointTemplateContext } from './progress-bar.model';

/**
 * Replaces the dot of every checkpoint:
 *
 * ```html
 * <ng-template kawaiProgressBarCheckpoint let-reached let-label="label">
 *   {{ reached ? '★' : '☆' }}
 * </ng-template>
 * ```
 *
 * It is centred on the checkpoint's value. Set `--kawai-comp-progress-bar-checkpoint-size` to its
 * width, so the gap in the track and the pointer target fit it. Only a look: the checkpoint keeps
 * its tooltip, focus and name (`strings.checkpoint`), and screen readers hear that name instead of
 * what is inside, so don't put buttons or links in it.
 */
@Directive({ selector: 'ng-template[kawaiProgressBarCheckpoint]' })
export class KawaiProgressBarCheckpointDirective {
  readonly template = inject<TemplateRef<KawaiProgressBarCheckpointTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiProgressBarCheckpointDirective,
    _context: unknown,
  ): _context is KawaiProgressBarCheckpointTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
