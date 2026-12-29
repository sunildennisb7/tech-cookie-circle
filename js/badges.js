// Badges, in the order they are shown. `earned` gets the person's progress.
import { streak } from './streak.js';
import { LABS } from './labs.js';

export const BADGES = [
  { id: 'first-post', name: 'First post', how: 'Publish your first post', color: '#45b5ff', earned: (s) => s.made.includes('post') },
  { id: 'first-lab', name: 'First lab solved', how: 'Solve one lab', color: '#2fe6b0', earned: (s, labs) => labs >= 1 },
  { id: 'lab-10', name: 'Lab expert', how: 'Solve 10 labs', color: '#b493ff', earned: (s, labs) => labs >= 10 },
  { id: 'lab-all', name: 'Lab master', how: 'Solve every lab', color: '#c9ff3b', earned: (s, labs) => labs >= LABS.length },
  { id: 'streak-3', name: '3-day streak', how: 'Finish the daily challenge 3 days in a row', color: '#ffd84a', earned: (s) => streak(s.days) >= 3 },
  { id: 'streak-7', name: '7-day streak', how: 'Finish the daily challenge 7 days in a row', color: '#ff9d42', earned: (s) => streak(s.days) >= 7 },
  { id: 'streak-30', name: '30-day streak', how: 'Finish the daily challenge 30 days in a row', color: '#ff6257', earned: (s) => streak(s.days) >= 30 },
  { id: 'path', name: 'Path finished', how: 'Finish a learning path', color: '#c9ff3b', earned: (s) => Object.keys(s.paths).length >= 1 },
  { id: 'helper', name: 'First best answer', how: 'Get one reply marked as the best answer', color: '#ff6fc8', earned: (s) => s.best.length >= 1 },
  { id: 'helper-10', name: 'Problem solver', how: 'Get 10 replies marked as the best answer', color: '#ff5ccd', earned: (s) => s.best.length >= 10 },
  { id: 'popular', name: 'Popular post', how: 'Get 10 points on one post', color: '#ffd84a', earned: (s) => s.made.includes('popular') },
];
