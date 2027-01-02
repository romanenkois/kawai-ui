# kawai-ui

Accessible, themable Angular components. Signals and CSS tokens.

- [Storybook](https://romanenkois.github.io/kawai-ui/): demos and API
- [npm README](projects/kawai-ui/README.md): full usage
- [Changelog](projects/kawai-ui/CHANGELOG.md)

## What it is

- **Angular 22+**, signal inputs, no NgModules
- **State where you want it**: components keep what the user changes; `[(value)]` or `[(expanded)]` binds it to yours
- **Form controls** work with Signal Forms, reactive forms and `ngModel`
- **Themed by CSS tokens**: light, dark or auto; restyle per app, subtree or instance
- **App-wide defaults** with `provideKawaiDefaults()`, overridable per route
- **WCAG AA**: axe-checked in tests and in every story

## Components

| Name                                                                                                       | What                                        |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| [Accordion](https://romanenkois.github.io/kawai-ui/?path=/docs/components-accordion--docs)                 | collapsible section                         |
| [Breadcrumbs](https://romanenkois.github.io/kawai-ui/?path=/docs/components-breadcrumbs--docs)             | path of links or buttons                    |
| [Button](https://romanenkois.github.io/kawai-ui/?path=/docs/components-button--docs)                       | button or button-styled link, with a status |
| [Checkbox](https://romanenkois.github.io/kawai-ui/?path=/docs/components-checkbox--docs)                   | on, off or some chosen, with hint and error |
| [Dropdown](https://romanenkois.github.io/kawai-ui/?path=/docs/components-dropdown--docs)                   | small window for any content, by a button   |
| [Info panel](https://romanenkois.github.io/kawai-ui/?path=/docs/components-info-panel--docs)               | fields, tables and buttons from data        |
| [Menu](https://romanenkois.github.io/kawai-ui/?path=/docs/components-menu--docs)                           | list of actions, by a button or right-click |
| [Multi-select](https://romanenkois.github.io/kawai-ui/?path=/docs/components-multi-select--docs)           | field that opens a list to choose several   |
| [Number stepper](https://romanenkois.github.io/kawai-ui/?path=/docs/components-number-stepper--docs)       | number field with − and +                   |
| [Progress bar](https://romanenkois.github.io/kawai-ui/?path=/docs/components-progress-bar--docs)           | known or unknown progress                   |
| [Range slider](https://romanenkois.github.io/kawai-ui/?path=/docs/components-range-slider--docs)           | picks a start and an end                    |
| [Segmented control](https://romanenkois.github.io/kawai-ui/?path=/docs/components-segmented-control--docs) | one of a few options                        |
| [Select](https://romanenkois.github.io/kawai-ui/?path=/docs/components-select--docs)                       | field that opens a list to choose from      |
| [Slider](https://romanenkois.github.io/kawai-ui/?path=/docs/components-slider--docs)                       | picks a number                              |
| [Spinner](https://romanenkois.github.io/kawai-ui/?path=/docs/components-spinner--docs)                     | loading indicator                           |
| [Switch](https://romanenkois.github.io/kawai-ui/?path=/docs/components-switch--docs)                       | on/off setting                              |
| [Text field](https://romanenkois.github.io/kawai-ui/?path=/docs/components-text-field--docs)               | one line, growing, password or text area    |
| [`kawaiLabel`](https://romanenkois.github.io/kawai-ui/?path=/docs/directives-label--docs)                  | one-line label with a full-text tooltip     |
| [`kawaiTooltip`](https://romanenkois.github.io/kawai-ui/?path=/docs/directives-tooltip--docs)              | tooltip on hover and keyboard focus         |

## Use

```bash
npm install kawai-ui
```

```jsonc
// angular.json → styles
["node_modules/kawai-ui/styles/kawai-theme.css", "src/styles.css"]
```

Set `kawai-theme="light|dark|auto"` on `<html>`, then:

```ts
import { KawaiSwitchComponent } from 'kawai-ui';
```

```html
<kawai-switch label="Notifications" [(value)]="notify" />
```

## Develop

```bash
npm install
npm start          # playground on the library source
npm run storybook  # Storybook on :6006
```

The playground (`projects/playground`) imports only `'kawai-ui'`. Its header badge shows what that is:

| Mode     | `kawai-ui` is          | Run                   |
| -------- | ---------------------- | --------------------- |
| `source` | the library source     | `npm start`           |
| `built`  | `dist/kawai-ui`        | `npm run start:built` |
| `packed` | the `npm pack` tarball | `npm run test:pack`   |

## Check

| Command                      | Checks                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run lint`               | ESLint, template a11y, component rules, `scripts/`                                                    |
| `npm test`                   | unit tests, axe in jsdom                                                                              |
| `npm run check:theme`        | tokens, contrast, stylesheet rules, registration                                                      |
| `npm run build`              | library build                                                                                         |
| `npm run test:bundle`        | each component's bundle size, after `npm run build`                                                   |
| `npm run build:playground`   | playground compiles                                                                                   |
| `npm run test:a11y`          | axe on every story, light and dark, real browser; key stories also right to left and in forced colors |
| `npm run test:styles`        | layout and token precedence, after `test:a11y`                                                        |
| `npm run test:screenshots`   | key stories against baseline PNGs, in Docker, after `test:a11y`                                       |
| `npm run test:storybook-dev` | `storybook dev` starts and renders a story of every component, with no console errors (not in CI)     |
| `npm run test:pack`          | the tarball installs into a clean app and builds (`-- --ssr`: and renders on the server)              |
| `npm run test:pack:floor`    | the same, on the lowest Angular the peer range allows                                                 |

`npm run imports` checks nothing: it writes a page (`dist/import-report.html`) about how the library's files import each other, compared with the last commit (`-- --ref <commit>` for another one).

Browser checks need `npx playwright install chromium-headless-shell` once. `test:screenshots`
runs in the Playwright Docker image, so its baselines match CI's: it needs Docker
(`KAWAI_DOCKER="sudo docker" npm run test:screenshots` where Docker needs sudo). After an intended look change, `npm run test:screenshots -- --update` rewrites them.
CI runs all but `test:pack` on every push to `dev` and `master` and every pull request; a release
runs `test:pack -- --ssr` too.

## Releasing

Work goes into `dev`; a release is one merge of `dev` into `master`, tagged `v<version>`, and CI publishes. Steps and setup: [RELEASING.md](RELEASING.md).

## License

[Apache-2.0](LICENSE.txt)
