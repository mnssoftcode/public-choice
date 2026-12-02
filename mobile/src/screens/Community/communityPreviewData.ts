
export type ProposalType = 'person' | 'category';

export type ProposalPreview = {
  id: string;
  type: ProposalType;
  title: string;
  subtitle: string;
  description: string;
  supports: number;
  threshold: number;
  supportedByUser: boolean;
  published: boolean;
};

export const communityPreviewData: ProposalPreview[] = [
  {
    id: 'prop-1',
    type: 'person',
    title: 'Diljit Dosanjh',
    subtitle: 'NOMINATED FOR SINGERS',
    description:
      'Punjabi singer-actor who headlined Coachella and sold out global arena tours.',
    supports: 88,
    threshold: 100,
    supportedByUser: false,
    published: false,
  },
  {
    id: 'prop-2',
    type: 'person',
    title: 'Billie Eilish',
    subtitle: 'NOMINATED FOR SINGERS',
    description:
      'Two-time Academy Award and nine-time Grammy-winning singer-songwriter.',
    supports: 99,
    threshold: 100,
    supportedByUser: false,
    published: false,
  },
  {
    id: 'prop-3',
    type: 'person',
    title: 'Neeraj Chopra',
    subtitle: 'NOMINATED FOR ATHLETES',
    description:
      'Olympic gold and silver medallist in men’s javelin throw.',
    supports: 74,
    threshold: 100,
    supportedByUser: false,
    published: false,
  },
  {
    id: 'prop-4',
    type: 'category',
    title: 'Formula 1 Drivers',
    subtitle: 'NEW RANKING CATEGORY',
    description:
      'A dedicated global board for Grand Prix winners and Formula 1 world champions.',
    supports: 468,
    threshold: 500,
    supportedByUser: false,
    published: false,
  },
  {
    id: 'prop-5',
    type: 'category',
    title: 'Esports Champions',
    subtitle: 'NEW RANKING CATEGORY',
    description:
      'Competitive gaming icons across Valorant, CS2, League of Legends, and Dota 2.',
    supports: 499,
    threshold: 500,
    supportedByUser: false,
    published: false,
  },
];
