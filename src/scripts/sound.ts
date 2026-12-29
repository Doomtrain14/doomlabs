/**
 * Small noises, off until someone turns them on in the footer.
 *
 * Everything is synthesised, so there are no audio files, and no AudioContext
 * exists until the switch is on and a sound is actually asked for.
 */
type Sound = 'boop' | 'pop' | 'pull' | 'lock' | 'unlock' | 'purr';

const STORAGE_KEY = 'doomlabs-sound';
let context: AudioContext | null = null;
let on = false;

function tone(from: number, to: number, seconds: number, { type = 'sine' as OscillatorType, volume = 0.12, delay = 0 } = {}) {
  if (!context) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

const sounds: Record<Sound, () => void> = {
  boop: () => tone(620, 240, 0.16),
  pop: () => {
    tone(420, 880, 0.09);
    tone(660, 1320, 0.14, { delay: 0.08 });
  },
  pull: () => {
    tone(1400, 700, 0.03, { type: 'square', volume: 0.04 });
    tone(900, 500, 0.04, { type: 'square', volume: 0.05, delay: 0.07 });
  },
  lock: () => [0, 1, 2, 3].forEach((i) => tone(700 - i * 130, 560 - i * 110, 0.05, { type: 'triangle', volume: 0.08, delay: i * 0.05 })),
  unlock: () => [0, 1, 2, 3].forEach((i) => tone(320 + i * 130, 420 + i * 150, 0.06, { type: 'triangle', volume: 0.08, delay: i * 0.05 })),
  purr: () => {
    for (let i = 0; i < 34; i++) tone(58, 44, 0.06, { type: 'sawtooth', volume: 0.05, delay: i * 0.075 });
  },
};

export function play(name: Sound) {
  if (!on) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  sounds[name]();
}

export function startSound() {
  const button = document.querySelector<HTMLButtonElement>('#soundSwitch');
  if (!button) return;

  try {
    on = localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {}

  const show = () => {
    button.setAttribute('aria-checked', String(on));
    button.textContent = on ? 'On' : 'Off';
  };
  show();

  button.addEventListener('click', () => {
    on = !on;
    try {
      localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
    } catch {}
    show();
    play('pop');
  });
}
