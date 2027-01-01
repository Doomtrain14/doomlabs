import releasesData from './releases.json';

export interface ReleaseAsset {
  name: string;
  size: number;
  downloadUrl: string;
}

export interface LatestRelease {
  tag: string;
  name: string;
  publishedAt: string;
  url: string;
  assets: ReleaseAsset[];
}

export interface ReleaseEntry {
  id: string;
  /** `piks-ios` and `piks-android` are releases from before both apps moved into one repo. */
  key: 'sanka' | 'piks' | 'piks-ios' | 'piks-android';
  productId: 'sanka' | 'piks';
  label: string;
  platform: string;
  repo: string;
  tag: string;
  name: string;
  publishedAt: string;
  prerelease: boolean;
  url: string;
  compareUrl?: string | null;
  highlights: string[];
  assets: ReleaseAsset[];
}

export const RELEASES = releasesData as {
  fetchedAt: string;
  latest: Record<'sanka' | 'piks', LatestRelease>;
  entries: ReleaseEntry[];
};

export interface AppProduct {
  id: 'sanka' | 'piks';
  name: string;
  subtitle: string;
  tagline: string;
  summary: string;
  href: string;
  icon: string;
  accent: string;
  accentSoft: string;
  platforms: string[];
  stack: string[];
  status: string;
  highlights: string[];
  links: {
    testflight?: string;
    appStore?: string;
    playStore?: string;
    githubMain?: string;
    liveCloud?: string;
  };
  legal: {
    privacy: string;
    terms: string;
    support: string;
  };
}

export const APPS: AppProduct[] = [
  {
    id: 'sanka',
    name: 'Sanka',
    subtitle: '“Saan ka?” · Private Circle Location Sharing',
    tagline: 'Know where your circle is, privately.',
    summary:
      'Consent-based live maps, journey time-lapse replay, place alerts (Bubbles), and private group chat for friends and family—without handing your location to advertisers or server admins.',
    href: '/sanka',
    icon: '/apps/sanka/sanka-icon.svg',
    accent: '#f1403c',
    accentSoft: 'rgba(241, 64, 60, 0.14)',
    platforms: ['iOS', 'iPadOS', 'Android', 'Tablets'],
    stack: ['SwiftUI', 'Kotlin + Compose', 'MapLibre', 'Go + PostGIS'],
    status: 'iOS TestFlight & GitHub Releases',
    highlights: [
      '3D live maps with merging pins, moving speeds & off-screen radar arrows',
      'Native walk, run, drive & stop recognition with journey time-lapse replay',
      'Smart Bubbles geofences for arrival & departure alerts via APNs/FCM',
      'Strict zero-trust admin isolation, timed pause & per-group switches',
    ],
    links: {
      testflight: 'https://testflight.apple.com/join/2hNzeQCY',
      githubMain: 'https://github.com/Doomtrain14/sanka',
      liveCloud: 'https://api-sanka.doomtrain.org',
    },
    legal: {
      privacy: '/sanka/privacy',
      terms: '/sanka/terms',
      support: '/sanka/support',
    },
  },
  {
    id: 'piks',
    name: 'Piks',
    subtitle: 'Private. Fast. Simple. · Encrypted Photo & Video Library',
    tagline: 'Your memories, zero-knowledge encrypted.',
    summary:
      'Native iOS and Android clients for self-hosted Piks Server—delivering 60–120fps timelines, chunked PIKS1 AES-256-GCM encryption, instant streaming video, and reliable background backup.',
    href: '/piks',
    icon: '/apps/piks/piks-icon.svg',
    accent: '#448aff',
    accentSoft: 'rgba(68, 138, 255, 0.14)',
    platforms: ['iOS', 'Android', 'Self-Hosted Server', 'Web PWA'],
    stack: ['SwiftUI + CryptoKit', 'Kotlin + Compose', 'PIKS1 AES-256-GCM', 'ExoPlayer / AVPlayer'],
    status: 'Open Source · iOS IPA & Android APK',
    highlights: [
      '1:1 zero-knowledge PIKS1 AES-256-GCM chunked encryption with Argon2id KDF',
      '1-RTT coalesced Range streaming for encrypted HD video with read-ahead cache',
      'Background auto-backup, Storage Saver compression & Free Up Device Space',
      'Places map, On This Day memories, In-App Photo Editor & E2EE album sharing',
    ],
    links: {
      githubMain: 'https://github.com/Doomtrain14/Piks',
    },
    legal: {
      privacy: '/piks/privacy',
      terms: '/piks/terms',
      support: '/piks/support',
    },
  },
];

/** The newest file of one kind for an app. A release can carry the iPhone app, the Android app or both. */
export function latestDownload(productId: ReleaseEntry['productId'], extension: '.ipa' | '.apk') {
  for (const release of RELEASES.entries) {
    if (release.productId !== productId || release.prerelease) continue;
    const asset = release.assets.find((a) => a.name.endsWith(extension));
    if (asset) return { release, asset };
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}
