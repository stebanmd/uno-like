export function preselect(button: HTMLButtonElement | null): void {
  const hasKeyboard = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isExampleFrame = new URLSearchParams(location.search).has('example');
  if (hasKeyboard && !isExampleFrame) button?.focus();
}
