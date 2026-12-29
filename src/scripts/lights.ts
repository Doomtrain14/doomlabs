import { play } from './sound';

/** Lights on, lights off, or whatever the device is set to. */
type Lights = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'doomlabs-theme';
const root = document.documentElement;
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

function saved(): Lights {
  try {
    return (localStorage.getItem(STORAGE_KEY) as Lights | null) ?? 'light';
  } catch {
    return 'light';
  }
}

function resolve(pref: Lights) {
  if (pref !== 'system') return pref;
  return deviceDark.matches ? 'dark' : 'light';
}

function apply(pref: Lights) {
  root.setAttribute('data-theme', resolve(pref));
  const select = document.querySelector<HTMLSelectElement>('#lightsSelect');
  if (select) select.value = pref;
  const ground = getComputedStyle(root).getPropertyValue('--ground').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground);
}

/** Save the choice and let it spread across the page from a point. */
function setLights(pref: Lights, x: number, y: number) {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {}

  const same = resolve(pref) === root.getAttribute('data-theme');
  if (same || calm.matches || !document.startViewTransition) {
    apply(pref);
    return;
  }

  root.style.setProperty('--pull-x', `${x}px`);
  root.style.setProperty('--pull-y', `${y}px`);
  root.classList.add('relighting');
  document.startViewTransition(() => apply(pref)).finished.finally(() => root.classList.remove('relighting'));
}

function toggleFrom(el: Element) {
  const box = el.getBoundingClientRect();
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  play('pull');
  setLights(next, box.left + box.width / 2, box.top + box.height * 0.8);
}

/** How far the tail has to be dragged before letting go flips the lights. */
const PULL = 26;

function startTail(tail: HTMLElement) {
  let from: number | null = null;
  let distance = 0;
  let pulled = false;

  const letGo = () => {
    from = null;
    distance = 0;
    tail.classList.remove('is-held');
    tail.style.setProperty('--pull', '0');
  };

  tail.addEventListener('pointerdown', (event) => {
    from = event.clientY;
    pulled = false;
    tail.setPointerCapture(event.pointerId);
    tail.classList.add('is-held');
  });

  tail.addEventListener('pointermove', (event) => {
    if (from === null) return;
    // Resists more the further it goes.
    distance = Math.max(0, event.clientY - from);
    tail.style.setProperty('--pull', (90 * (1 - Math.exp(-distance / 110))).toFixed(1));
  });

  tail.addEventListener('pointerup', () => {
    pulled = distance > PULL;
    letGo();
    if (pulled) toggleFrom(tail);
  });

  tail.addEventListener('pointercancel', letGo);

  // A pull has already been handled on pointerup; keyboard clicks have no detail.
  tail.addEventListener('click', (event) => {
    if (pulled && event.detail) return;
    toggleFrom(tail);
  });
}

export function startLights() {
  apply(saved());

  const tail = document.querySelector<HTMLElement>('#tailSwitch');
  if (tail) startTail(tail);

  const select = document.querySelector<HTMLSelectElement>('#lightsSelect');
  select?.addEventListener('change', () => {
    const box = select.getBoundingClientRect();
    setLights(select.value as Lights, box.left + box.width / 2, box.top + box.height / 2);
  });

  deviceDark.addEventListener('change', () => {
    if (saved() === 'system') apply('system');
  });
}
