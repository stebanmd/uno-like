export interface Tap {
  step: number;
  at: number;
  label: string;
  hover?: boolean;
}

const PRESSED_MS = 300;

function press({ label, hover }: Tap) {
  const element = document.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  if (!element) return;
  if (hover) {
    element.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    return;
  }
  element.dataset.pressed = '';
  setTimeout(() => delete element.dataset.pressed, PRESSED_MS);
  element.click();
}

export function scheduleTaps(taps: Tap[], step: number): () => void {
  const timers = taps.filter(tap => tap.step === step).map(tap => setTimeout(() => press(tap), tap.at));
  return () => timers.forEach(clearTimeout);
}
