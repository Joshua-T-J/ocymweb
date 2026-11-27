export interface NavLink {
  readonly label: string;
  readonly path: string;
  readonly exact: boolean;
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Home', path: '/', exact: true },
  { label: 'News', path: '/news', exact: false },
  { label: 'Gallery', path: '/gallery', exact: false },
  { label: 'Videos', path: '/videos', exact: false },
  { label: 'History', path: '/history', exact: false },
  { label: 'Contact', path: '/contact', exact: false },
];
