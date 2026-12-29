import { play } from './sound';

/** Things Kuro does if you find them. None of them run when reduced motion is on. */
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Pokes in quick succession before he gives in and purrs. */
const PETS = 5;
const PET_GAP = 900;
const IDLE = 25_000;

function squash(kuro: Element) {
  kuro.classList.remove('is-booped');
  kuro.getBoundingClientRect();
  kuro.classList.add('is-booped');
  setTimeout(() => kuro.classList.remove('is-booped'), 620);
}

/** Anything you can poke squashes when you poke it, and purrs if you keep going. */
function startPetting() {
  let petted: SVGElement | null = null;
  let count = 0;
  let last = 0;

  document.addEventListener('click', (event) => {
    const kuro = (event.target as Element).closest('[data-boop]')?.querySelector<SVGElement>('.kuro');
    if (!kuro) return;
    squash(kuro);

    const now = performance.now();
    count = kuro === petted && now - last < PET_GAP ? count + 1 : 1;
    petted = kuro;
    last = now;

    if (count < PETS || calm.matches || kuro.classList.contains('is-purring')) {
      play('boop');
      return;
    }

    count = 0;
    play('purr');
    const mood = kuro.dataset.mood;
    kuro.dataset.mood = 'happy';
    kuro.classList.add('is-purring');
    setTimeout(() => {
      kuro.classList.remove('is-purring');
      if (kuro.dataset.mood === 'happy') kuro.dataset.mood = mood;
    }, 2700);
  });
}

/** Type his name and he walks past. */
function startCalling() {
  let typed = '';
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    if ((event.target as Element).closest('input, select, textarea')) return;
    typed = (typed + event.key.toLowerCase()).slice(-4);
    if (typed !== 'kuro' || calm.matches || document.querySelector('.stroll')) return;

    const original = document.querySelector<SVGElement>('.brand-kuro');
    if (!original) return;
    const stroll = document.createElement('div');
    stroll.className = 'stroll';
    stroll.setAttribute('aria-hidden', 'true');
    const walker = original.cloneNode(true) as SVGElement;
    walker.classList.remove('brand-kuro');
    walker.dataset.mood = 'happy';
    stroll.append(walker);
    stroll.addEventListener('animationend', (end) => {
      if (end.target === stroll) stroll.remove();
    });
    document.body.append(stroll);
    play('pop');
  });
}

/** Leave him alone in the dark and only the eyes stay. */
function startHiding() {
  const root = document.documentElement;
  let timer = 0;
  const wake = () => {
    root.classList.remove('is-idle');
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!calm.matches) root.classList.add('is-idle');
    }, IDLE);
  };
  for (const name of ['pointermove', 'pointerdown', 'keydown', 'scroll']) {
    window.addEventListener(name, wake, { passive: true });
  }
  wake();
}

export function startEggs() {
  startPetting();
  startCalling();
  startHiding();
}
