// Add or rename topics here. An id may use only small letters and dashes,
// and must not be changed once people have posted in it.
export const TOPICS = [
  { id: 'ethical-hacking', name: 'Ethical hacking', color: '#ff6257' },
  { id: 'kali-linux', name: 'Kali Linux', color: '#45b5ff' },
  { id: 'python', name: 'Python', color: '#ffd84a' },
  { id: 'cyber-safety', name: 'Cyber safety', color: '#2fe6b0' },
  { id: 'coding', name: 'Coding basics', color: '#b493ff' },
  { id: 'careers', name: 'Careers', color: '#ff6fc8' },
];

export const TYPES = [
  { id: 'question', name: 'Question', plural: 'Questions', hint: 'Ask for help with something you are learning' },
  { id: 'resource', name: 'Resource', plural: 'Resources', hint: 'Share a video, article or tip that helped you' },
  { id: 'progress', name: 'Progress', plural: 'Progress', hint: 'Say what you learned or finished today' },
  { id: 'poll', name: 'Poll', plural: 'Polls', hint: 'Ask everyone to choose between a few options' },
];

export const REPORT_REASONS = ['Not about learning', 'Spam or selling', 'Rude or harassing', 'Illegal or unsafe hacking', 'Shares private information'];

export const RULES = [
  'Keep every post about learning.',
  'Practise hacking only on systems you own or have written permission to test.',
  'Be kind. Everyone starts as a beginner.',
  'Never post phone numbers, passwords or other private details.',
  'No spam or selling.',
];
