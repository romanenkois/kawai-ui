/** The looks a variant can give the box itself, as their private properties end. */
export type FieldLook = 'backdrop-filter' | 'shadow' | 'border-gradient';

/**
 * Whether a resolved variant (`styling.style()`) gives the box this look in any state. The box
 * only: a component's other parts (a select's list) have their own. Library internal.
 */
export function setsLook(params: {
  style: Readonly<Record<string, string>>;
  component: string;
  look: FieldLook;
}): boolean {
  const { style, component, look } = params;

  const property = `--_kawai-${component}-variant-${look}`;
  return Object.entries(style).some(
    ([name, value]) => name.startsWith(property) && value !== 'none',
  );
}
