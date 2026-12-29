// Learning paths. A step is a YouTube video, a lab (js/labs.js), a quiz (js/questions.js)
// or a written lesson (js/lessons.js).
// Do not rename a path's id, and add new steps at the end: people's progress uses them.
const video = (id, title) => ({ kind: 'video', id, title });
const lab = (id) => ({ kind: 'lab', id });
const quiz = (id) => ({ kind: 'quiz', id });
const read = (id) => ({ kind: 'read', id });

export const PATHS = [
  {
    id: 'kali', color: '#45b5ff', title: 'Kali Linux from zero', about: 'Install Kali, move around the terminal and learn how permissions work.',
    steps: [
      video('lT7WMBollSs', 'How to install Kali Linux in Windows'), video('PEsMufE94RY', 'Kali Linux basics, part 1'), lab('hidden-file'), quiz('kali-1'),
      video('g3TdCRx7AwU', 'Kali Linux basics, part 2'), lab('make-it-run'), video('d1_BSSgior8', 'Kali Linux basics, part 3'), lab('catch-the-attacker'),
      video('9hnGRis0nfM', 'How to get root access'), lab('borrowed-power'), quiz('kali-2'),
    ],
  },
  {
    id: 'hacking', color: '#ff6257', title: 'Ethical hacking first steps', about: 'Scan a server, crack a weak password and break a careless website, all legally.',
    steps: [
      video('0q7-wEjG_dE', 'Roadmap to become a hacker'), video('TCsgbHrkrF4', 'Five stages of pen testing'), quiz('hacking-1'), video('GaQ00U6etc8', 'Nmap scan'), lab('scan-the-server'),
      lab('forgotten-page'), video('q2rWFkpEad0', 'Password cracking with John the Ripper'), lab('weak-password'), lab('break-the-login'),
      video('XATEiu6IEbs', 'Web pentesting and XSS introduction'), lab('run-your-script'), quiz('hacking-2'),
    ],
  },
  {
    id: 'safety', color: '#2fe6b0', title: 'Stay safe online', about: 'Spot scams, protect your phone and choose better passwords. Good for the whole family.',
    steps: [
      video('n6EYdx1LH8Y', 'What are phishing attacks'), lab('spot-the-phish'), video('k8aHnfUrSVQ', 'What is social engineering'), video('7qA_dQcGlCI', 'Strong password tricks'), quiz('safety-1'),
      video('LMIOcO964hA', 'How to protect your mobile'), video('W6lVgKBdkTY', 'What is a malware attack'), lab('read-the-traffic'), lab('where-was-it-taken'), quiz('safety-2'),
    ],
  },
  {
    id: 'languages', color: '#8b7bff', title: 'Trending languages for the next 5 years',
    about: 'Ten programming languages likely to stay in demand, each with the compiler or toolchain that runs it, and a first program you can type.',
    steps: [
      read('lang-python'), read('lang-javascript'), read('lang-typescript'), read('lang-rust'), read('lang-go'),
      read('lang-java'), read('lang-csharp'), read('lang-cpp'), read('lang-kotlin'), read('lang-swift'),
    ],
  },
  {
    id: 'python', color: '#ffd84a', title: 'Python for beginners', about: 'Write your first programs, then work with files and a small project.',
    steps: [
      video('88JWWsCmlsQ', 'Python basics, part 1'), quiz('python-1'), video('7f2J31tPv1o', 'Python basics, part 2'),
      video('HXWiB_ikblw', 'File operations in Python'), video('F5Mx7Bj9SNs', 'Make an OTP generator'), quiz('python-2'),
    ],
  },
];
