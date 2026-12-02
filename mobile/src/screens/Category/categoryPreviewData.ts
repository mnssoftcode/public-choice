
export type CategoryPersonPreview = {
  id: string;
  name: string;
  votes: number;
  movement: number;
  categories: string[];
};

export const categoryPeoplePreview: CategoryPersonPreview[] = [
  {
    id: 'arijit-singh',
    name: 'Arijit Singh',
    votes: 48210,
    movement: 1,
    categories: ['singers'],
  },
  {
    id: 'taylor-swift',
    name: 'Taylor Swift',
    votes: 46890,
    movement: -1,
    categories: ['singers', 'entrepreneurs'],
  },
  {
    id: 'shreya-ghoshal',
    name: 'Shreya Ghoshal',
    votes: 24150,
    movement: 0,
    categories: ['singers'],
  },
  {
    id: 'the-weeknd',
    name: 'The Weeknd',
    votes: 16420,
    movement: 2,
    categories: ['singers'],
  },
  {
    id: 'ed-sheeran',
    name: 'Ed Sheeran',
    votes: 13250,
    movement: -1,
    categories: ['singers'],
  },
  {
    id: 'virat-kohli',
    name: 'Virat Kohli',
    votes: 98400,
    movement: 0,
    categories: ['cricketers'],
  },
  {
    id: 'ms-dhoni',
    name: 'MS Dhoni',
    votes: 74200,
    movement: 1,
    categories: ['cricketers'],
  },
  {
    id: 'lionel-messi',
    name: 'Lionel Messi',
    votes: 96100,
    movement: 0,
    categories: ['footballers'],
  },
  {
    id: 'cristiano-ronaldo',
    name: 'Cristiano Ronaldo',
    votes: 91500,
    movement: 0,
    categories: ['footballers', 'entrepreneurs'],
  },
  {
    id: 'shah-rukh-khan',
    name: 'Shah Rukh Khan',
    votes: 68900,
    movement: 1,
    categories: ['actors', 'entrepreneurs'],
  },
  {
    id: 'leonardo-dicaprio',
    name: 'Leonardo DiCaprio',
    votes: 52300,
    movement: -1,
    categories: ['actors'],
  },
  {
    id: 'elon-musk',
    name: 'Elon Musk',
    votes: 49200,
    movement: 0,
    categories: ['entrepreneurs'],
  },
  {
    id: 'mrbeast',
    name: 'MrBeast',
    votes: 64100,
    movement: 1,
    categories: ['creators', 'entrepreneurs'],
  },
];

export const categoryVotePreview = {
  cricketers: {
    personId: 'virat-kohli',
    lockedDaysRemaining: 4,
    votedAtLabel: 'Nov 28, 2026',
  },
} as const;