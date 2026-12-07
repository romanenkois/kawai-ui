import type { BreadcrumbsDefaults } from './breadcrumbs.model';

/**
 * Library defaults for every breadcrumbs configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_BREADCRUMBS_DEFAULTS: Readonly<BreadcrumbsDefaults> = {
  overflow: 'scroll',
  separator: '›',
  labels: { path: 'Breadcrumbs', more: 'Show {count} more' },
};
