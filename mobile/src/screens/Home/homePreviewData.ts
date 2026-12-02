
export const homePreviewData = {
  featuredCategory: {
    slug: 'singers',
    title: 'Global Singers Ranking',
    totalVotes: 148920,
    description:
      'Community standings shaped by active votes from around the world.',
  },

  leaders: [
    { id: 'arijit-singh', name: 'Arijit Singh', votes: 48210, movement: 1 },
    { id: 'taylor-swift', name: 'Taylor Swift', votes: 46890, movement: -1 },
    { id: 'shreya-ghoshal', name: 'Shreya Ghoshal', votes: 24150, movement: 0 },
  ],

  categories: [
    { id: 'singers', name: 'Singers' },
    { id: 'actors', name: 'Actors' },
    { id: 'cricketers', name: 'Cricketers' },
    { id: 'footballers', name: 'Footballers' },
    { id: 'entrepreneurs', name: 'Entrepreneurs' },
    { id: 'creators', name: 'Content Creators' },
    { id: 'comedians', name: 'Comedians' },
    { id: 'anime-directors', name: 'Anime Directors' },
  ],

  trendingPeople: [
    { id: 'virat-kohli', name: 'Virat Kohli', category: 'Cricketers', votes: 98400, movement: 0 },
    { id: 'lionel-messi', name: 'Lionel Messi', category: 'Footballers', votes: 96100, movement: 0 },
    { id: 'ms-dhoni', name: 'MS Dhoni', category: 'Cricketers', votes: 74200, movement: 1 },
    { id: 'arijit-singh', name: 'Arijit Singh', category: 'Singers', votes: 48210, movement: 1 },
    { id: 'taylor-swift', name: 'Taylor Swift', category: 'Singers', votes: 46890, movement: -1 },
  ],

  proposals: [
    { id: 'prop-1', title: 'Diljit Dosanjh', supports: 88, threshold: 100 },
    { id: 'prop-2', title: 'Billie Eilish', supports: 99, threshold: 100 },
  ],
} as const;
