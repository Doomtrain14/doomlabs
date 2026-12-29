import versionData from './version.json';

export const SITE = {
  name: 'Doomlabs',
  domain: 'doomlabs.cc',
  url: 'https://doomlabs.cc',
  tagline: 'apps that mind their own business',
  description:
    'Doomlabs is a small independent studio making native iPhone and Android apps: Sanka for private location sharing with friends and family, and Piks for a photo library on your own server.',
  supportEmail: 'support@doomlabs.cc',
  githubProfile: 'https://github.com/Doomtrain14',
  mascotName: 'Kuro',
  version: versionData.version,
  nav: [
    { label: 'Sanka', href: '/sanka' },
    { label: 'Piks', href: '/piks' },
    { label: 'Changelog', href: '/changelog' },
    { label: 'About', href: '/about' },
    { label: 'Support', href: '/support' },
  ],
  legalLinks: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
    { label: 'Support', href: '/support' },
  ],
} as const;
