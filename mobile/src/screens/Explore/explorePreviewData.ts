
export type ExploreCategory = {
  id: string;
  name: string;
  description: string;
  totalVotes: number;
  participants: number;
  communityCreated: boolean;
  tag?: string;
};

export const explorePreviewData: ExploreCategory[] = [
  {
    id: 'singers',
    name: 'Singers',
    description:
      'Global vocalists, recording artists, and touring icons ranked by community votes.',
    totalVotes: 148920,
    participants: 42,
    communityCreated: false,
    tag: 'Most Active',
  },
  {
    id: 'actors',
    name: 'Actors',
    description:
      'Cinema and television performers across Hollywood, Bollywood, Korean, and world cinema.',
    totalVotes: 132450,
    participants: 38,
    communityCreated: false,
    tag: 'Popular',
  },
  {
    id: 'cricketers',
    name: 'Cricketers',
    description:
      'International cricket legends and modern match-winners across Test, ODI, and T20 formats.',
    totalVotes: 194310,
    participants: 30,
    communityCreated: false,
    tag: 'Most Votes',
  },
  {
    id: 'footballers',
    name: 'Footballers',
    description:
      'World football icons, Ballon d’Or winners, and club captains.',
    totalVotes: 187600,
    participants: 35,
    communityCreated: false,
    tag: 'Global',
  },
  {
    id: 'entrepreneurs',
    name: 'Entrepreneurs',
    description:
      'Founders, technologists, and industrial builders shaping global commerce.',
    totalVotes: 88420,
    participants: 24,
    communityCreated: false,
  },
  {
    id: 'creators',
    name: 'Content Creators',
    description:
      'Independent digital filmmakers, streamers, and internet entertainers.',
    totalVotes: 112890,
    participants: 29,
    communityCreated: false,
    tag: 'Rising',
  },
  {
    id: 'comedians',
    name: 'Comedians',
    description:
      'Stand-up headliners, satirists, and global comedy icons.',
    totalVotes: 54120,
    participants: 19,
    communityCreated: false,
  },
  {
    id: 'anime-directors',
    name: 'Anime Directors',
    description:
      'A community-created board celebrating visionary Japanese animation directors.',
    totalVotes: 31940,
    participants: 14,
    communityCreated: true,
    tag: 'Community Made',
  },
];
