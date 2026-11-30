// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const storybookPlugin = require('eslint-plugin-storybook');

/** The plugin is ESM; `require` returns its namespace, so its config is under `default`. */
const storybook = storybookPlugin.default ?? storybookPlugin;

/** Angular signal factories that must always get an explicit type argument (esquery regex). */
const SIGNAL_FACTORIES =
  '/^(input|model|output|signal|computed|linkedSignal|viewChild|viewChildren|contentChild|contentChildren|resource|toSignal)$/';

/*
 * `no-restricted-syntax` groups. A file group below that adds its own replaces the rule's whole
 * list for those files (ESLint never merges rule options), so each group repeats the ones above it.
 */

/** Every TypeScript file: types are written out (project-rules.md, TypeScript). */
const TYPE_ARGUMENTS = [
  {
    selector: `CallExpression[callee.type='Identifier'][callee.name=${SIGNAL_FACTORIES}]:not([typeArguments])`,
    message:
      'Signal factories need an explicit type argument, e.g. output<void>() or signal<boolean>(false).',
  },
  {
    selector: `CallExpression[callee.object.name=${SIGNAL_FACTORIES}][callee.property.name='required']:not([typeArguments])`,
    message: 'Signal factories need an explicit type argument, e.g. input.required<string>().',
  },
];

/** Every TypeScript file: component metadata (component-guide.md §2). */
const COMPONENT_METADATA = [
  {
    selector:
      'Decorator > CallExpression[callee.name=/^(Component|Directive)$/] > ObjectExpression > Property[key.name=/^(standalone|changeDetection)$/]',
    message:
      'Standalone and OnPush are the defaults in Angular 22: leave out `standalone` and `changeDetection`.',
  },
];

/**
 * Library source: styles in their own file (component-guide.md §1), and `console.warn` and
 * `console.error` only inside an `isDevMode()` check. Stories and specs may inline styles.
 */
const LIBRARY_ONLY = [
  {
    selector:
      "Decorator > CallExpression[callee.name='Component'] > ObjectExpression > Property[key.name=/^(styles|styleUrls)$/]",
    message: 'Styles go in `<name>.component.scss`, referenced with `styleUrl`.',
  },
];
const DEV_MODE_CONSOLE = [
  {
    selector:
      "CallExpression[callee.object.name='console'][callee.property.name=/^(warn|error)$/]:not(IfStatement[test.callee.name='isDevMode'] > .consequent *)",
    message:
      'Library warnings go inside `if (isDevMode()) { … }`, so production apps never log them.',
  },
];

/** `<name>.model.ts`: types only (component-guide.md §1). */
const MODEL_EXPORTS = [
  {
    selector:
      'ExportNamedDeclaration > :matches(VariableDeclaration, FunctionDeclaration, ClassDeclaration, TSEnumDeclaration), ExportDefaultDeclaration',
    message:
      'A model file holds types only. Values go in `<name>.constant.ts`, helpers in `<name>.util.ts`.',
  },
];

/** `<name>.constant.ts`: only the library defaults (component-guide.md §1). */
const CONSTANT_EXPORTS = [
  {
    selector:
      'ExportNamedDeclaration > :matches(FunctionDeclaration, ClassDeclaration, TSEnumDeclaration, TSInterfaceDeclaration, TSTypeAliasDeclaration), ExportDefaultDeclaration',
    message:
      'A constant file exports only `KAWAI_<COMPONENT>_DEFAULTS`. Types go in `<name>.model.ts`.',
  },
  {
    selector:
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name!=/^KAWAI_[A-Z0-9_]+_DEFAULTS$/]',
    message: 'A constant file exports only `KAWAI_<COMPONENT>_DEFAULTS`.',
  },
];

/** Specs: nothing focused or skipped is committed. */
const FOCUSED_TESTS = [
  {
    selector:
      'MemberExpression[object.name=/^(it|describe|test)$/][property.name=/^(only|skip|todo)$/]',
    message: 'Focused or skipped tests (`.only`, `.skip`, `.todo`) must not be committed.',
  },
  {
    selector: 'CallExpression[callee.name=/^(fit|fdescribe|xit|xdescribe|xtest)$/]',
    message: 'Focused or skipped tests (`fit`, `xit`, …) must not be committed.',
  },
];

/** `['error', …groups]` for `no-restricted-syntax`. */
const restricted = (...groups) => ['error', ...groups.flat()];

/**
 * Globs for files in the library's `src/`. ESLint uses the nearest config file, so library files
 * are linted through `projects/kawai-ui/eslint.config.js`, with paths relative to
 * `projects/kawai-ui/`; from the root they're relative to the root. Both forms are listed.
 */
const inLibrarySource = (glob) => [`src/${glob}`, `projects/kawai-ui/src/${glob}`];

module.exports = defineConfig([
  // Build output and caches, never source.
  // The playground is a sandbox: it only has to build.
  { ignores: ['dist/', 'out-tsc/', '.angular/', 'coverage/', 'projects/playground/'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: {
        // Finds each file's tsconfig through the root tsconfig.json references.
        projectService: {
          allowDefaultProject: ['projects/kawai-ui/.storybook/main.ts'],
        },
        tsconfigRootDir: __dirname,
      },
    },
    processor: angular.processInlineTemplates,
    rules: {
      // Parameters starting with `_` are deliberately unused, e.g. in `ngTemplateContextGuard(_dir, _context)`.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Angular classes can be empty when the decorator does the work (template-only components).
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Numbers in template strings (generated ids, px values) are always safe to interpolate.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],

      // Types are written out, never left to defaults or inference:
      // signal factories always take explicit type arguments, even when equal to the default.
      '@typescript-eslint/no-unnecessary-type-arguments': 'off',
      'no-restricted-syntax': restricted(TYPE_ARGUMENTS, COMPONENT_METADATA),
      // Signal APIs and native control flow only (component-guide.md §2).
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@angular/core',
              importNames: [
                'Input',
                'Output',
                'HostBinding',
                'HostListener',
                'ViewChild',
                'ViewChildren',
                'ContentChild',
                'ContentChildren',
              ],
              message:
                'Use input(), output(), model(), viewChild() or contentChild(), and the `host` object of the decorator.',
            },
            {
              name: '@angular/common',
              importNames: [
                'CommonModule',
                'NgClass',
                'NgStyle',
                'NgIf',
                'NgFor',
                'NgForOf',
                'NgSwitch',
              ],
              message:
                'Use @if, @for and @switch, and [class.x] / [style.x] bindings; import only the directives used.',
            },
          ],
        },
      ],
      // Needed for output<void>(): this rule rejects void in any call's type arguments, with no option to allow it.
      '@typescript-eslint/no-invalid-void-type': 'off',
      // Every function states its return type, `: void` included. Only callbacks whose type is fixed
      // by where they're passed or assigned (`onDestroy(() => …)`, `.map(x => …)`) are exempt.
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: false,
          allowTypedFunctionExpressions: true,
          allowHigherOrderFunctions: false,
          allowDirectConstAssertionInArrowFunctions: false,
          allowIIFEs: false,
        },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'kawai',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'kawai',
          style: 'kebab-case',
        },
      ],
    },
  },
  // Library source: dev-mode warnings only.
  {
    files: inLibrarySource('**/*.ts'),
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
      ),
    },
  },
  {
    files: inLibrarySource('**/*.model.ts'),
    rules: {
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
        MODEL_EXPORTS,
      ),
    },
  },
  {
    files: inLibrarySource('**/*.constant.ts'),
    rules: {
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
        CONSTANT_EXPORTS,
      ),
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': restricted(TYPE_ARGUMENTS, COMPONENT_METADATA, FOCUSED_TESTS),
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // [class.x] and [style.x] bindings, never [ngClass] / [ngStyle] (component-guide.md §2).
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/prefer-style-binding': 'error',
    },
  },
  // Story files and .storybook/main.ts.
  ...storybook.configs['flat/recommended'],
]);
