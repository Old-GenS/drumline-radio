import { hasModifier, spacePlays } from './view';
import type { SpaceTarget } from './view';

// The Space key for both players. A click leaves the clicked button focused, and the browser would
// then give Space to that button; here it plays and pauses instead. Someone moving with Tab still
// presses the focused button with it.

function targetOf(target: EventTarget | null): SpaceTarget {
  if (!(target instanceof HTMLElement)) return 'page';
  if (target.closest('select, textarea, input:not([type="range"]), [contenteditable="true"]')) return 'field';
  return target.closest('button, [role="button"]') ? 'button' : 'page';
}

/** Makes Space call `toggle`, except while `blocked()` (an open dialog, the screensaver). */
export function onSpaceKey(toggle: () => void, blocked: () => boolean = () => false): void {
  // Focus counts as reached by keyboard until a click or tap, and again from the next Tab.
  let byKeyboard = true;
  let taken = false;
  document.addEventListener('pointerdown', () => { byKeyboard = false; }, true);
  // Captured, so it runs before a focused element's own Space handling.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') byKeyboard = true;
    if (event.key !== ' ') return;
    taken = !hasModifier(event) && !blocked() && spacePlays(targetOf(event.target), byKeyboard);
    if (!taken) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) toggle();
  }, true);
  // A button is pressed when Space comes up, so that half is held back too.
  document.addEventListener('keyup', (event) => {
    if (event.key !== ' ' || !taken) return;
    taken = false;
    event.preventDefault();
  }, true);
}
