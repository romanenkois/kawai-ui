import { Routes } from '@angular/router';

/** One page per kawai-ui component, and one for haptics. Add the nav link in `app.ts` too. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'accordion' },
  {
    path: 'accordion',
    title: 'Accordion',
    loadComponent: () => import('./pages/accordion-page').then((m) => m.AccordionPage),
  },
  {
    path: 'breadcrumbs',
    title: 'Breadcrumbs',
    loadComponent: () => import('./pages/breadcrumbs-page').then((m) => m.BreadcrumbsPage),
  },
  {
    path: 'button',
    title: 'Button',
    loadComponent: () => import('./pages/button-page').then((m) => m.ButtonPage),
  },
  {
    path: 'checkbox',
    title: 'Checkbox',
    loadComponent: () => import('./pages/checkbox-page').then((m) => m.CheckboxPage),
  },
  {
    path: 'dropdown',
    title: 'Dropdown',
    loadComponent: () => import('./pages/dropdown-page').then((m) => m.DropdownPage),
  },
  {
    path: 'haptics',
    title: 'Haptics',
    loadComponent: () => import('./pages/haptics-page').then((m) => m.HapticsPage),
  },
  {
    path: 'info-panel',
    title: 'Info panel',
    loadComponent: () => import('./pages/info-panel-page').then((m) => m.InfoPanelPage),
  },
  {
    path: 'label',
    title: 'Label',
    loadComponent: () => import('./pages/label-page').then((m) => m.LabelPage),
  },
  {
    path: 'menu',
    title: 'Menu',
    loadComponent: () => import('./pages/menu-page').then((m) => m.MenuPage),
  },
  {
    path: 'multi-select',
    title: 'Multi-select',
    loadComponent: () => import('./pages/multi-select-page').then((m) => m.MultiSelectPage),
  },
  {
    path: 'number-stepper',
    title: 'Number stepper',
    loadComponent: () => import('./pages/number-stepper-page').then((m) => m.NumberStepperPage),
  },
  {
    path: 'progress-bar',
    title: 'Progress bar',
    loadComponent: () => import('./pages/progress-bar-page').then((m) => m.ProgressBarPage),
  },
  {
    path: 'range-slider',
    title: 'Range slider',
    loadComponent: () => import('./pages/range-slider-page').then((m) => m.RangeSliderPage),
  },
  {
    path: 'segmented-control',
    title: 'Segmented control',
    loadComponent: () =>
      import('./pages/segmented-control-page').then((m) => m.SegmentedControlPage),
  },
  {
    path: 'select',
    title: 'Select',
    loadComponent: () => import('./pages/select-page').then((m) => m.SelectPage),
  },
  {
    path: 'slider',
    title: 'Slider',
    loadComponent: () => import('./pages/slider-page').then((m) => m.SliderPage),
  },
  {
    path: 'spinner',
    title: 'Spinner',
    loadComponent: () => import('./pages/spinner-page').then((m) => m.SpinnerPage),
  },
  {
    path: 'switch',
    title: 'Switch',
    loadComponent: () => import('./pages/switch-page').then((m) => m.SwitchPage),
  },
  {
    path: 'text-field',
    title: 'Text field',
    loadComponent: () => import('./pages/text-field-page').then((m) => m.TextFieldPage),
  },
  {
    path: 'tooltip',
    title: 'Tooltip',
    loadComponent: () => import('./pages/tooltip-page').then((m) => m.TooltipPage),
  },
];
