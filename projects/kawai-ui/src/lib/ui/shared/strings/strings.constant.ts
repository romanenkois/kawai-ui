// `KAWAI_STRINGS_EN` is built in `strings-en.ts`, next to its parts, and only re-exported here.
// Built here from imported parts, webpack 5.112's lazy barrels would never resolve those imports
// in a dev build where nothing imports the pack (Storybook), and the file would throw.
export { KAWAI_STRINGS_EN } from './strings-en';
