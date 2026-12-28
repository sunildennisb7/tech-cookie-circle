// Add or rename topics here. An id may use only small letters and dashes,
// and must not be changed once people have posted in it.
export const TOPICS = [
  { id: 'ethical-hacking', name: 'Ethical hacking', color: '#ff5a4f' },
  { id: 'kali-linux', name: 'Kali Linux', color: '#4c9bff' },
  { id: 'python', name: 'Python', color: '#ffe14d' },
  { id: 'cyber-safety', name: 'Cyber safety', color: '#2ee6a0' },
  { id: 'coding', name: 'Coding basics', color: '#b07cff' },
  { id: 'careers', name: 'Careers', color: '#ff6fb1' },
];

export const TYPES = [
  { id: 'question', name: 'Question', plural: 'Questions', hint: 'Ask for help with something you are learning' },
  { id: 'resource', name: 'Resource', plural: 'Resources', hint: 'Share a video, article or tip that helped you' },
  { id: 'progress', name: 'Progress', plural: 'Progress', hint: 'Say what you learned or finished today' },
];

export const REPORT_REASONS = ['Not about learning', 'Spam or selling', 'Rude or harassing', 'Illegal or unsafe hacking', 'Shares private information'];

export const RULES = [
  'Keep every post about learning.',
  'Practise hacking only on systems you own or have written permission to test.',
  'Be kind. Everyone starts as a beginner.',
  'Never post phone numbers, passwords or other private details.',
  'No spam or selling.',
];
