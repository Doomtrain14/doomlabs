/**
 * Everything on the site that can look at you.
 *
 * Any element with [data-gaze] gets --lx / --ly (-1 to 1) pointing at the
 * cursor. lookAway() removes the pointer listener outright, so when Kuro says
 * nobody is watching, nobody is.
 */
interface Watcher {
  el: SVGElement | HTMLElement;
  x: number;
  y: number;
  tx: number;
  ty: number;
  visible: boolean;
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const watchers: Watcher[] = [];
let away = false;
let frame = 0;
let lastPointer = 0;

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

function aim(clientX: number, clientY: number) {
  for (const w of watchers) {
    if (!w.visible) continue;
    const box = w.el.getBoundingClientRect();
    const reach = Math.max(box.width, 260);
    w.tx = clamp((clientX - (box.left + box.width / 2)) / reach);
    w.ty = clamp((clientY - (box.top + box.height * 0.6)) / reach);
  }
  run();
}

function onPointer(event: PointerEvent) {
  lastPointer = performance.now();
  aim(event.clientX, event.clientY);
}

function run() {
  if (!frame) frame = requestAnimationFrame(step);
}

function step() {
  frame = 0;
  let moving = false;
  const ease = calm.matches ? 1 : 0.16;
  for (const w of watchers) {
    w.x += (w.tx - w.x) * ease;
    w.y += (w.ty - w.y) * ease;
    if (Math.abs(w.tx - w.x) + Math.abs(w.ty - w.y) > 0.004) moving = true;
    w.el.style.setProperty('--lx', w.x.toFixed(3));
    w.el.style.setProperty('--ly', w.y.toFixed(3));
  }
  if (moving) run();
}

function pulse(el: Element, name: string, ms: number) {
  el.classList.add(name);
  setTimeout(() => el.classList.remove(name), ms);
}

/** Blink, twitch an ear, and glance around when there is no pointer to follow. */
function fidget() {
  if (!calm.matches && !document.hidden) {
    const idle = !away && performance.now() - lastPointer > 5000;
    for (const w of watchers) {
      if (!w.visible) continue;
      pulse(w.el, 'is-blinking', 130);
      if (Math.random() < 0.35) pulse(w.el, 'is-twitching', 260);
      if (idle) {
        w.tx = Math.random() * 1.6 - 0.8;
        w.ty = Math.random() * 0.9 - 0.3;
      }
    }
    if (idle) run();
  }
  setTimeout(fidget, 2200 + Math.random() * 3200);
}

function listen() {
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
}

export function lookAway(next: boolean) {
  away = next;
  document.documentElement.toggleAttribute('data-unwatched', next);
  if (next) {
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('pointerdown', onPointer);
    for (const w of watchers) {
      w.tx = 0;
      w.ty = 0;
    }
    run();
  } else {
    listen();
  }
}

export function startGaze() {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const w = watchers.find((item) => item.el === entry.target);
      if (!w) continue;
      w.visible = entry.isIntersecting;
      entry.target.classList.toggle('is-seen', entry.isIntersecting);
    }
  });

  document.querySelectorAll<SVGElement | HTMLElement>('[data-gaze]').forEach((el) => {
    watchers.push({ el, x: 0, y: 0, tx: 0, ty: 0, visible: false });
    seen.observe(el);
  });

  if (!watchers.length) return;
  listen();
  setTimeout(fidget, 2600);
}
