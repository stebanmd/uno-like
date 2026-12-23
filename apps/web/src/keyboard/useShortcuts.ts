import { useEffect } from 'react';
import { loadKeysHidden, saveKeysHidden } from '../connection/identity';

const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
const LETTERS = ['Z', 'X', 'C', 'V', 'M', 'H'];

function centre(element: Element): [number, number] {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x + width / 2, y + height / 2];
}

function moveFocus(root: ParentNode, [dx, dy]: [number, number]): boolean {
  const active = document.activeElement as HTMLElement;
  const group =
    root.querySelector<HTMLElement>('[data-arrows="cross"]') ??
    active.closest<HTMLElement>('[data-arrows]') ??
    (root instanceof HTMLElement && root.dataset.arrows !== undefined ? root : root.querySelector<HTMLElement>('[data-arrows]'));
  const items = [...(group?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])];
  if (!group || items.length === 0) return false;
  const cross = group.dataset.arrows === 'cross';
  if (!cross && !items.includes(active)) {
    items.at(dx + dy > 0 ? 0 : -1)!.focus();
    return true;
  }
  const [x, y] = centre(cross ? group : active);
  const ahead = items.flatMap(item => {
    const [itemX, itemY] = centre(item);
    const along = (itemX - x) * dx + (itemY - y) * dy;
    const aside = Math.abs((itemX - x) * dy) + Math.abs((itemY - y) * dx);
    return (cross || item !== active) && along > 1 ? [{ item, score: along + 3 * aside }] : [];
  });
  ahead.toSorted((a, b) => a.score - b.score)[0]?.item.focus();
  return true;
}

function press(root: ParentNode, shortcut: string): boolean {
  const button = root.querySelector<HTMLButtonElement>(`button[aria-keyshortcuts="${shortcut}"]:not(:disabled)`);
  if (button?.dispatchEvent(new CustomEvent('shortcut', { cancelable: true }))) button.click();
  return button !== null;
}

const showKeyLabels = (hidden: boolean) => document.documentElement.toggleAttribute('data-hide-keys', hidden);

function toggleKeyLabels(): void {
  const hidden = !loadKeysHidden();
  saveKeysHidden(hidden);
  showKeyLabels(hidden);
}

function heldAlone(e: KeyboardEvent): 'Shift' | 'Control' | null {
  if (e.repeat || e.metaKey || e.altKey) return null;
  if (e.key === 'Shift' && !e.ctrlKey) return 'Shift';
  if (e.key === 'Control' && !e.shiftKey) return 'Control';
  return null;
}

const openModal = () => document.querySelector<HTMLElement>('dialog[open], [aria-modal="true"]') ?? document;

export function useShortcuts(): void {
  useEffect(() => {
    showKeyLabels(loadKeysHidden());
    let alone: ReturnType<typeof heldAlone> = null;
    const isTyping = (e: KeyboardEvent) => (e.target as Element).matches('input:not([type="radio"]), textarea');
    const onKeyDown = (e: KeyboardEvent) => {
      alone = heldAlone(e);
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      const arrow = ARROWS[e.key];
      const letter = e.key.toUpperCase();
      if (arrow) {
        if (e.shiftKey || (e.target as Element).matches('input, [role="tab"]')) return;
        if (moveFocus(openModal(), arrow)) e.preventDefault();
      } else if (e.repeat) return;
      else if (LETTERS.includes(letter)) press(openModal(), letter);
      else if (e.key === 'Escape' && !document.querySelector('[data-pickable="true"]')) {
        if (press(openModal(), 'Escape')) e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === alone && !isTyping(e)) {
        if (alone === 'Shift') press(openModal(), 'Shift');
        else toggleKeyLabels();
      }
      alone = null;
    };
    const disarm = () => (alone = null);
    addEventListener('keydown', onKeyDown, true);
    addEventListener('keyup', onKeyUp, true);
    addEventListener('pointerdown', disarm, true);
    addEventListener('blur', disarm);
    return () => {
      removeEventListener('keydown', onKeyDown, true);
      removeEventListener('keyup', onKeyUp, true);
      removeEventListener('pointerdown', disarm, true);
      removeEventListener('blur', disarm);
    };
  }, []);
}
