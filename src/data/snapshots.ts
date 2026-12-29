/** Flat little photos used wherever the site needs a picture library. */
const ink = '#1e2030';
const milk = '#fff4f2';
const red = '#ef4a3c';
const amber = '#ffb627';
const green = '#2fb57c';
const blue = '#3f7cf4';
const blush = '#f8b4c2';

export const SNAPSHOTS = [
  {
    alt: 'Kuro asleep in the sun',
    art: `<rect width="100" height="100" fill="${amber}"/><circle cx="82" cy="16" r="25" fill="#ffd77a"/><path d="M0 74H100V100H0Z" fill="${red}"/>
   <path d="M22 60L20 38Q33 40 41 50Z" fill="${ink}"/><path d="M78 60L80 38Q67 40 59 50Z" fill="${ink}"/><ellipse cx="50" cy="70" rx="33" ry="25" fill="${milk}"/>
   <path d="M29 69Q35 75 41 69M59 69Q65 75 71 69" stroke="${ink}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M43 77Q46.500 81 50 77.500Q53.500 81 57 77" stroke="${ink}" stroke-width="2.600" stroke-linecap="round" fill="none"/>
   <ellipse cx="26" cy="77" rx="5" ry="3" fill="${blush}"/><ellipse cx="74" cy="77" rx="5" ry="3" fill="${blush}"/>`,
  },
  {
    alt: 'The sun going down over the sea',
    art: `<rect width="100" height="100" fill="${blush}"/><circle cx="50" cy="54" r="24" fill="${red}"/><path d="M0 56Q12 50 25 56T50 56T75 56T100 56V100H0Z" fill="${blue}"/><path d="M12 74Q20 69 28 74M58 84Q66 79 74 84" stroke="${milk}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  },
  {
    alt: 'A bowl of noodles with an egg',
    art: `<rect width="100" height="100" fill="${green}"/><circle cx="50" cy="50" r="36" fill="${ink}"/><circle cx="50" cy="50" r="28" fill="${amber}"/><path d="M28 48Q36 40 44 48T60 48T74 46M30 58Q38 50 46 58T62 58T72 57" stroke="${milk}" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="60" cy="38" r="9" fill="${milk}"/><circle cx="60" cy="38" r="4.500" fill="${red}"/>`,
  },
  {
    alt: 'A snowy mountain',
    art: `<rect width="100" height="100" fill="#a8c8ff"/><path d="M-10 100L42 24L94 100Z" fill="${ink}"/><path d="M42 24L56 45L46 52L40 45L31 50L27 46Z" fill="${milk}"/><path d="M44 100L78 54L118 100Z" fill="${green}"/>`,
  },
  {
    alt: 'A birthday cake with one candle',
    art: `<rect width="100" height="100" fill="${milk}"/><path d="M20 56H80V88H20Z" fill="${blush}"/><path d="M20 56H80V64Q72 74 65 64Q57 76 50 64Q42 76 35 64Q28 74 20 64Z" fill="${red}"/><path d="M47 34H53V56H47Z" fill="${blue}"/><path d="M50 16Q58 26 50 32Q42 26 50 16Z" fill="${amber}"/><path d="M10 88H90V93H10Z" fill="${ink}"/>`,
  },
  {
    alt: 'The moon over the rooftops',
    art: `<rect width="100" height="100" fill="${ink}"/><path d="M64 20A26 26 0 1 0 82 58A22 22 0 0 1 64 20Z" fill="${milk}"/><circle cx="24" cy="24" r="2.500" fill="${amber}"/><circle cx="34" cy="52" r="1.800" fill="${amber}"/><circle cx="16" cy="66" r="2.200" fill="${amber}"/><path d="M0 84H26V74H44V84H100V100H0Z" fill="${red}"/>`,
  },
  {
    alt: 'A red tulip',
    art: `<rect width="100" height="100" fill="${blue}"/><path d="M47 54H53V100H47Z" fill="${green}"/><path d="M50 92Q26 90 22 66Q44 68 50 92Z" fill="${green}"/><path d="M28 26Q38 30 40 38Q46 24 50 20Q54 24 60 38Q62 30 72 26Q76 60 50 60Q24 60 28 26Z" fill="${red}"/>`,
  },
  {
    alt: 'An orange fish',
    art: `<rect width="100" height="100" fill="#123a8c"/><ellipse cx="46" cy="50" rx="27" ry="18" fill="${amber}"/><path d="M66 50L88 34V66Z" fill="${amber}"/><path d="M42 33Q50 50 42 67" stroke="${milk}" stroke-width="5" fill="none"/><circle cx="31" cy="46" r="3.600" fill="${ink}"/><circle cx="16" cy="28" r="4" fill="#a8c8ff"/><circle cx="22" cy="16" r="2.500" fill="#a8c8ff"/>`,
  },
  {
    alt: 'A green and white umbrella',
    art: `<rect width="100" height="100" fill="#ffd77a"/><path d="M48 40H52V100H48Z" fill="${ink}"/><path d="M10 52Q14 16 50 14Q86 16 90 52Q80 44 70 52Q60 44 50 52Q40 44 30 52Q20 44 10 52Z" fill="${green}"/><path d="M50 14Q32 28 30 52Q40 44 50 52Q60 44 70 52Q68 28 50 14Z" fill="${milk}"/>`,
  },
];

const SCRAMBLE_SHADES = ['#2b55b8', '#6ba0ff', '#c9dcff'];

/** Small seeded generator, so every build draws the same static. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** One set of 12 by 12 blocks per snapshot, grouped into a path for each shade. */
export function scrambleAll() {
  const next = seeded(41);
  return SNAPSHOTS.map(() => {
    const paths = SCRAMBLE_SHADES.map(() => '');
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 12; x++) {
        const pick = Math.floor(next() * 4.6);
        if (pick < 3) paths[pick] += `M${x} ${y}h1v1h-1z`;
      }
    }
    return paths.map((d, i) => ({ d, fill: SCRAMBLE_SHADES[i] }));
  });
}
