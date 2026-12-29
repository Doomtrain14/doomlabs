import versionData from './version.json';

export const SITE = {
  name: 'Doomlabs',
  domain: 'doomlabs.cc',
  url: 'https://doomlabs.cc',
  tagline: 'Privacy-first native software for iOS & Android.',
  description:
    'Doomlabs is an independent mobile studio crafting fast, zero-trust iOS and Android apps — including Sanka private circle location sharing and Piks encrypted photo & video library.',
  supportEmail: 'support@doomlabs.cc',
  githubProfile: 'https://github.com/Doomtrain14',
  mascotName: 'Kuro',
  version: versionData.version,
  nav: [
    { label: 'Apps', href: '/#apps' },
    { label: 'Sanka', href: '/sanka' },
    { label: 'Piks', href: '/piks' },
    { label: 'Changelog', href: '/changelog' },
    { label: 'About', href: '/about' },
  ],
  legalLinks: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
    { label: 'Support', href: '/support' },
  ],
} as const;
