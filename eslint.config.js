// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const importX = require('eslint-plugin-import-x');
const storybookPlugin = require('eslint-plugin-storybook');
const globals = require('globals');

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

/** `<name>.constant.ts`: no functions, classes or types (component-guide.md §1). */
const CONSTANT_VALUES_ONLY = {
  selector:
    'ExportNamedDeclaration > :matches(FunctionDeclaration, ClassDeclaration, TSEnumDeclaration, TSInterfaceDeclaration, TSTypeAliasDeclaration), ExportDefaultDeclaration',
  message:
    'A constant file exports only `KAWAI_<COMPONENT>_DEFAULTS`. Types go in `<name>.model.ts`.',
};

/**
 * `<name>.constant.ts` and `strings-en.ts`: values built only from literals and other constants
 * by name. Bundlers keep any top-level value built from a property read (`OTHER.x`), a spread or
 * a call, and everything it refers to, in every app's bundle, used or not. Functions inside a
 * value (a default `format`) may do anything.
 */
const PLAIN_TOP_LEVEL_VALUES = [
  'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator',
  'Program > VariableDeclaration > VariableDeclarator',
].map((declarator) => ({
  selector: `${declarator} :matches(MemberExpression, SpreadElement, CallExpression, NewExpression):not(:function *)`,
  message:
    'Build constants from literals and other constants by name: bundlers keep a value built from a property read, spread or call in every app (component-guide.md §5).',
}));

/** `<name>.constant.ts`: only the library defaults (component-guide.md §1). */
const CONSTANT_EXPORTS = [
  CONSTANT_VALUES_ONLY,
  ...PLAIN_TOP_LEVEL_VALUES,
  {
    selector:
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name!=/^KAWAI_[A-Z0-9_]+_DEFAULTS$/]',
    message: 'A constant file exports only `KAWAI_<COMPONENT>_DEFAULTS`.',
  },
];

/**
 * `shared/strings/strings.constant.ts`: language packs of the library's own text, one per
 * language, `KAWAI_STRINGS_<LANG>` (component-guide.md §8).
 */
const STRINGS_CONSTANT_EXPORTS = [
  CONSTANT_VALUES_ONLY,
  ...PLAIN_TOP_LEVEL_VALUES,
  {
    selector:
      'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name!=/^KAWAI_STRINGS_[A-Z]{2}$/]',
    message: 'The strings constant file exports only language packs, `KAWAI_STRINGS_<LANG>`.',
  },
];

/**
 * Files a barrel exports: every exported class, interface and type starts with `Kawai`
 * (component-guide.md §2). `check:theme` also checks it goes on with the folder's full name.
 */
const PUBLIC_NAMES = [
  {
    selector:
      'ExportNamedDeclaration > :matches(ClassDeclaration, TSInterfaceDeclaration, TSTypeAliasDeclaration)[id.name!=/^Kawai/]',
    message:
      'Public names start with `Kawai` and the full name of their component or directive (`KawaiButtonSize`).',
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

/**
 * The maintainer's code style (code-styles: general.md, typescript.md) that applies to any
 * JavaScript or TypeScript: the library's `.ts` files and the `.mjs` scripts alike.
 */
const CODE_STYLE_RULES = {
  // Always braces, also around a one-line guard.
  curly: ['error', 'all'],
  // Keys are written out, also when the value has the same name: `{ userId: userId }`.
  'object-shorthand': ['error', 'never'],
  // Names inside one import sorted case-sensitively: classes and types first, then functions.
  // The order of the import lines themselves is `import-x/order`'s.
  'sort-imports': ['error', { ignoreCase: false, ignoreDeclarationSort: true }],
  // Angular and third-party packages together, then path aliases, then relative imports,
  // farther first; one blank line between the groups.
  'import-x/order': [
    'error',
    {
      groups: [['builtin', 'external'], 'internal', ['parent', 'sibling', 'index']],
      pathGroups: [{ pattern: '@angular/**', group: 'external', position: 'before' }],
      pathGroupsExcludedImportTypes: [],
      distinctGroup: false,
      'newlines-between': 'always',
      alphabetize: { order: 'asc', caseInsensitive: false },
    },
  ],
};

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
    plugins: { 'import-x': importX },
    processor: angular.processInlineTemplates,
    rules: {
      // Parameters starting with `_` are deliberately unused, e.g. in `ngTemplateContextGuard(_dir, _context)`.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Angular classes can be empty when the decorator does the work (template-only components).
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Numbers in template strings (generated ids, px values) are always safe to interpolate.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],

      // Code style (the maintainer's code-styles: general.md, typescript.md, angular.md).
      ...CODE_STYLE_RULES,
      // Decorator keys in one order: what it is, its files, what it uses, then its host.
      '@angular-eslint/sort-keys-in-type-decorator': [
        'error',
        {
          Component: [
            'selector',
            'exportAs',
            'styleUrl',
            'styleUrls',
            'styles',
            'templateUrl',
            'template',
            'imports',
            'providers',
            'viewProviders',
            'hostDirectives',
            'host',
            'inputs',
            'outputs',
          ],
          Directive: [
            'selector',
            'exportAs',
            'providers',
            'hostDirectives',
            'host',
            'inputs',
            'outputs',
          ],
          allowUnconfiguredProperties: true,
        },
      ],
      '@angular-eslint/sort-lifecycle-methods': 'error',
      // Private members start with `_`, and only they do (typescript.md, angular.md).
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'memberLike',
          modifiers: ['private'],
          format: null,
          leadingUnderscore: 'require',
        },
        {
          selector: ['classProperty', 'classMethod', 'accessor', 'parameterProperty'],
          modifiers: ['public'],
          format: null,
          leadingUnderscore: 'forbid',
        },
        {
          selector: ['classProperty', 'classMethod', 'accessor', 'parameterProperty'],
          modifiers: ['protected'],
          format: null,
          leadingUnderscore: 'forbid',
        },
      ],
      // Fields, the constructor, then methods: public, protected, private (angular.md). The rule
      // can't tell injections, inputs and signals apart, so the order of fields is a review matter,
      // apart from injections, which `inject-at-top` keeps first.
      '@typescript-eslint/member-ordering': [
        'error',
        {
          default: [
            'signature',
            'call-signature',
            'field',
            'static-initialization',
            'constructor',
            ['get', 'set'],
            'public-method',
            'protected-method',
            'private-method',
          ],
        },
      ],
      '@angular-eslint/inject-at-top': [
        'error',
        { additionalInjectFunctions: ['injectKawaiDefaults'] },
      ],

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
        PUBLIC_NAMES,
      ),
    },
  },
  {
    files: [
      ...inLibrarySource('lib/ui/components/*/*.component.ts'),
      ...inLibrarySource('lib/ui/components/*/*-templates.directive.ts'),
      ...inLibrarySource('lib/ui/directives/*/*.directive.ts'),
      ...inLibrarySource('lib/defaults/kawai-defaults.ts'),
      ...inLibrarySource('lib/theme/tokens.ts'),
    ],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
        PUBLIC_NAMES,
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
    files: inLibrarySource('lib/ui/shared/strings/strings-en.ts'),
    rules: {
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
        ...PLAIN_TOP_LEVEL_VALUES,
      ),
    },
  },
  {
    files: inLibrarySource('lib/ui/shared/strings/strings.constant.ts'),
    rules: {
      'no-restricted-syntax': restricted(
        TYPE_ARGUMENTS,
        COMPONENT_METADATA,
        LIBRARY_ONLY,
        DEV_MODE_CONSOLE,
        STRINGS_CONSTANT_EXPORTS,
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
      // `<kawai-spinner />`, never an empty pair of tags (angular-templates.md).
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
  // Repo scripts (`npm run lint` runs `eslint scripts` after `ng lint`). Node modules, but the
  // functions passed to Playwright's `page.evaluate` run in the browser, so both sets of globals.
  {
    files: ['scripts/**/*.mjs'],
    extends: [eslint.configs.recommended],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    plugins: { 'import-x': importX },
    rules: {
      ...CODE_STYLE_RULES,
      // Parameters starting with `_` are deliberately unused, as in the `.ts` files.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Story files and .storybook/main.ts.
  ...storybook.configs['flat/recommended'],
]);
