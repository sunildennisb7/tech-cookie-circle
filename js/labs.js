// The lab exercises. Everything here is make-believe and runs in the visitor's own
// browser: no real server is ever contacted. Text is translated in translations.js.
const file = (text, more = {}) => ({ text, ...more });

// 60 log lines in which one address clearly fails the most.
function authLog() {
  const guesses = ['203.0.113.66', '198.51.100.7', '203.0.113.66', '192.0.2.44', '203.0.113.66'];
  const names = ['root', 'admin', 'test', 'oracle'];
  return Array.from({ length: 60 }, (_, i) => {
    const time = `03:${String(10 + Math.floor(i / 4)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`;
    return i % 6 === 5
      ? `Dec 28 ${time} web sshd: Accepted password for meena from 192.0.2.10 port ${40000 + i * 7}`
      : `Dec 28 ${time} web sshd: Failed password for ${names[i % 4]} from ${guesses[i % 5]} port ${40000 + i * 7}`;
  }).join('\n');
}

export const SERVER = {
  ip: '10.10.10.5',
  ports: [[22, 'ssh'], [80, 'http'], [31337, 'Elite']],
  talk: {
    22: 'SSH-2.0-OpenSSH_9.6',
    31337: '*** maintenance console ***\nThis port was supposed to be closed.\nTCC{every_open_port_is_a_door}',
  },
  pages: {
    '/': '<h1>Cookie Bakery</h1>\n<p>Fresh cookies every day.</p>',
    '/robots.txt': 'User-agent: *\nDisallow: /old-backup/',
    '/old-backup/': '<h1>Index of /old-backup/</h1>\n<a href="users.bak">users.bak</a>',
    '/old-backup/users.bak': '# old user list, please delete!\nadmin:TCC{robots_txt_tells_secrets}',
  },
};

// MD5 hashes that the pretend "john" can crack, if the word is in the list it is given.
export const CRACKED = { '05c6e8bf315391d303607ea841cbceb9': 'sunshine7' };

export const TRACKS = ['Linux basics', 'Recon and passwords', 'Web security'];

export const LABS = [
  {
    id: 'hidden-file', track: 0, level: 'Easy', bench: 'terminal', answer: 'TCC{hidden_is_not_secret}',
    title: 'Find the hidden file',
    learn: 'On Linux, any file whose name starts with a dot is hidden from a normal listing. Settings and forgotten secrets often sit there.',
    task: 'Look around this home folder, find the hidden file and read the flag inside it.',
    hint: 'Ask the list command to show all files, then read the one that looks interesting.',
    command: 'ls -a',
    defend: 'Hiding a file is not protection. Set strict permissions and never leave passwords in plain text.',
    files: {
      'welcome.txt': file('Welcome to the lab.\nThere is more here than you can see.'),
      photos: { 'cat.txt': file(' /\\_/\\\n( o.o )\n > ^ <') },
      '.flag.txt': file('TCC{hidden_is_not_secret}'),
    },
  },
  {
    id: 'make-it-run', track: 0, level: 'Easy', bench: 'terminal', answer: 'TCC{student_can_execute}',
    title: 'Make it run',
    learn: 'Every Linux file has read, write and execute permissions. A script without the execute permission will not start.',
    task: 'Give unlock.sh permission to run, then run it to get the flag.',
    hint: 'Look at the permissions first. The letter x means a file can be executed.',
    command: 'chmod +x unlock.sh',
    defend: 'Give each file only the permissions it needs, and check what a script does before you run it.',
    files: { 'unlock.sh': file('#!/bin/bash\necho "TCC{$(whoami)_can_execute}"', { run: 'TCC{student_can_execute}' }) },
  },
  {
    id: 'catch-the-attacker', track: 0, level: 'Medium', bench: 'terminal', answer: '203.0.113.66',
    title: 'Catch the attacker',
    learn: 'Servers write every login attempt to a log. Many failures from one address usually mean someone is guessing passwords.',
    task: 'Read auth.log and find the IP address with the most failed logins. That address is the answer.',
    hint: 'Keep only the failed lines, cut out the address column, then count the repeats.',
    command: "grep Failed auth.log | cut -d' ' -f11 | sort | uniq -c",
    defend: 'Block addresses after repeated failures, and use SSH keys instead of passwords.',
    files: { 'auth.log': file(authLog()) },
  },
  {
    id: 'scan-the-server', track: 1, level: 'Easy', bench: 'terminal', answer: 'TCC{every_open_port_is_a_door}',
    title: 'Scan the server',
    learn: 'A port is a door into a computer. A port scan shows which doors are open and which program answers behind each one.',
    task: 'Scan the practice server 10.10.10.5, spot the unusual port and connect to it.',
    hint: 'After the scan, use nc with the address and the strange port number.',
    command: 'nmap 10.10.10.5',
    defend: 'Close every port you do not need and check your own servers with regular scans.',
    files: { 'target.txt': file('Practice server: 10.10.10.5\nYou have permission to test this machine.') },
  },
  {
    id: 'forgotten-page', track: 1, level: 'Easy', bench: 'terminal', answer: 'TCC{robots_txt_tells_secrets}',
    title: 'The forgotten page',
    learn: 'Websites use robots.txt to tell search engines what to skip. That same list can show an attacker where the interesting pages are.',
    task: 'Read robots.txt on 10.10.10.5 and follow it until you find the flag.',
    hint: 'Use curl to open each address you discover, one step at a time.',
    command: 'curl http://10.10.10.5/robots.txt',
    defend: 'Never rely on a secret address. Delete old backups and put private pages behind a login.',
    files: { 'target.txt': file('Practice website: http://10.10.10.5/') },
  },
  {
    id: 'weak-password', track: 1, level: 'Medium', bench: 'terminal', answer: 'sunshine7',
    title: 'Crack a weak password',
    learn: 'Sites store passwords as hashes. A hash cannot be reversed, but common passwords can be hashed one by one until one matches.',
    task: 'Crack the hash in hash.txt with the word list words.txt. The password is the answer.',
    hint: 'John the Ripper takes a word list and a file of hashes.',
    command: 'john --wordlist=words.txt hash.txt',
    defend: 'Use long, unique passwords. Sites should store them with a slow, salted method such as bcrypt.',
    files: {
      'hash.txt': file('05c6e8bf315391d303607ea841cbceb9'),
      'words.txt': file('123456\npassword\nqwerty\niloveyou\ncricket\ndragon\nsunshine7\nletmein\nhyderabad\nmonkey'),
    },
  },
  {
    id: 'decode', track: 1, level: 'Medium', bench: 'terminal', answer: 'TCC{encoding_is_not_encryption}',
    title: 'Decode the message',
    learn: 'Encoding only changes how data looks. Unlike encryption it needs no key, so anyone can undo it.',
    task: 'message.txt was shifted by 13 letters and then turned into Base64. Undo both steps.',
    hint: 'Undo the last step first. Send the result of one command into the next with the | sign.',
    command: "cat message.txt | base64 -d | tr 'A-Za-z' 'N-ZA-Mn-za-m'",
    defend: 'Use real encryption for secrets. Base64 and letter shifts protect nothing.',
    files: { 'message.txt': file('R1BQe3JhcGJxdmF0X3ZmX2FiZ19yYXBlbGNndmJhfQ==') },
  },
  {
    id: 'break-the-login', track: 2, level: 'Easy', bench: 'login', answer: 'TCC{never_paste_text_into_sql}',
    title: 'Break the login',
    learn: 'If a site pastes your text straight into a database query, your text can change what the query means. This is SQL injection.',
    task: 'Log in as admin without knowing the password. Watch how the query changes as you type.',
    hint: 'A single quote closes the text early. Two dashes make the database ignore everything after them.',
    command: "admin' --",
    defend: 'Use prepared statements, so that user text is never treated as part of the query.',
  },
  {
    id: 'change-the-cookie', track: 2, level: 'Easy', bench: 'cookie', answer: 'TCC{cookies_can_be_edited}',
    title: 'Change the cookie',
    learn: 'A cookie is stored in your browser, so you can edit it. A site must never trust it to decide who you are.',
    task: 'This site keeps your role in a cookie. Change it to open the admin panel.',
    hint: 'The value says guest. Which role would the site owner have?',
    command: 'admin',
    defend: 'Keep roles on the server and give the browser only a random session ID.',
  },
  {
    id: 'run-your-script', track: 2, level: 'Medium', bench: 'search', answer: 'TCC{escape_what_users_type}',
    title: 'Run your own script',
    learn: 'When a page shows your text without cleaning it, the browser may run it as code. This is cross-site scripting, or XSS.',
    task: 'This search page repeats whatever you type. Make it run alert(1).',
    hint: 'Try HTML tags. An image that fails to load can run code through onerror.',
    command: '<img src=x onerror=alert(1)>',
    defend: 'Escape user text before showing it, and add a Content Security Policy.',
  },
];
