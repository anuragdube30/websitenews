export const BRAND = {
  name: 'TELLY SHINE ENTERTAINMENT',
  shortName: 'TELLY SHINE',
  tagline: 'Your Daily Dose of Entertainment.',
  colors: {
    primaryGold: '#D4A017',
    champagneGold: '#E8C66A',
    charcoal: '#202020',
    white: '#FFFFFF',
  },
  youtubeUrl: 'https://www.youtube.com/@TellyShineofficial456',
  instagramUrl: 'https://www.instagram.com/reel/DgEwYTao2bY/?jplx=MWljNm5hZ3E4Y3B3Nw==',
  facebookUrl: 'https://www.facebook.com/share/1DzvVUqAEb/',
  adWhatsAppUrl:
    'https://wa.me/918369020464?text=Hi%20Anurag!%20I%20visited%20your%20TELLY%20SHINE%20ENTERTAINMENT%20website%20and%20would%20like%20to%20discuss%20a%20website%20development%20project.%20Please%20share%20the%20details%20and%20pricing.',
} as const;

export interface NavItem {
  label: string;
  to: string;
  dropdown?: Array<{ label: string; to: string }>;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/' },
  {
    label: 'TV Serials',
    to: '/tv-serials',
    dropdown: [
      { label: 'All TV Serials', to: '/tv-serials' },
      { label: 'Star Plus Shows', to: '/star-plus-shows' },
      { label: 'Colors TV Shows', to: '/colors-tv-shows' },
      { label: 'Sony & Zee TV', to: '/sony-zee-tv' },
    ],
  },
  {
    label: 'Upcoming Episodes',
    to: '/upcoming-episodes',
    dropdown: [
      { label: 'Latest Previews', to: '/upcoming-episodes' },
      { label: 'Promo Breakdowns', to: '/search?q=promo' },
    ],
  },
  {
    label: 'Bollywood',
    to: '/bollywood',
    dropdown: [
      { label: 'Bollywood News', to: '/bollywood' },
      { label: 'Film Announcements', to: '/film-announcements' },
      { label: 'Events & Premieres', to: '/events-premieres' },
    ],
  },
  {
    label: 'Celebrity News',
    to: '/celebrity-news',
    dropdown: [
      { label: 'Star Updates', to: '/celebrity-news' },
      { label: 'Interviews', to: '/interviews' },
    ],
  },
  {
    label: 'Interviews',
    to: '/interviews',
    dropdown: [
      { label: 'Exclusive Chats', to: '/interviews' },
      { label: 'Video Interviews', to: '/exclusive-videos' },
    ],
  },
  {
    label: 'BTS',
    to: '/bts',
    dropdown: [
      { label: 'Behind The Scenes', to: '/bts' },
      { label: 'Set Visits', to: '/set-visits' },
      { label: 'Off-Screen Masti', to: '/off-screen-masti' },
    ],
  },
  {
    label: 'Exclusive Videos',
    to: '/exclusive-videos',
    dropdown: [
      { label: 'Latest Videos', to: '/exclusive-videos' },
      { label: 'Official YouTube Channel', to: BRAND.youtubeUrl },
    ],
  },
  {
    label: 'Trending',
    to: '/trending',
    dropdown: [
      { label: 'Trending Stories', to: '/trending' },
      { label: 'Most Read', to: '/search?sort=popular' },
    ],
  },
  { label: 'About Us', to: '/about-us' },
  { label: 'Contact Us', to: '/contact-us' },
];
