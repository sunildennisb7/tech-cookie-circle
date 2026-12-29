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

const TRAFFIC = [
  '09:14:01 IP 192.168.1.20 > 10.10.10.5.80: GET /menu HTTP/1.1',
  '09:14:01 IP 10.10.10.5.80 > 192.168.1.20: HTTP/1.1 200 OK',
  '09:14:09 IP 192.168.1.33 > 10.10.10.9.443: TLS encrypted data',
  '09:14:22 IP 192.168.1.20 > 10.10.10.5.80: POST /login HTTP/1.1  user=meena&password=cookie-lover-9',
  '09:14:22 IP 10.10.10.5.80 > 192.168.1.20: HTTP/1.1 302 Found',
  '09:14:30 IP 192.168.1.33 > 10.10.10.9.443: TLS encrypted data',
].join('\n');

export const SERVER = {
  ip: '10.10.10.5',
  ports: [[22, 'ssh'], [80, 'http'], [31337, 'Elite']],
  talk: {
    22: 'SSH-2.0-OpenSSH_9.6',
    31337: '*** maintenance console ***\nThis port was supposed to be closed.\nTCC{every_open_port_is_a_door}',
  },
  // What the "view" page can reach: a real mistake that lets a visitor climb out of the folder.
  disk: {
    '/var/www/site/pages/menu.txt': 'Butter cookie 20\nChocolate cookie 30',
    '/etc/passwd': 'root:x:0:0:TCC{dot_dot_slash}:/root:/bin/bash\nwww-data:x:33:33::/var/www:/usr/sbin/nologin',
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

export const TRACKS = ['Linux basics', 'Recon and passwords', 'Web security', 'Safety and forensics'];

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
  {
    id: 'borrowed-power', track: 0, level: 'Medium', bench: 'terminal', answer: 'TCC{sudo_rules_matter}',
    title: 'Borrow some power',
    learn: 'The root user controls everything. The sudo command lets normal users run chosen commands as root, and a careless rule gives away too much.',
    task: 'You are a normal user. Find out what you may run as root, then read /root/flag.txt.',
    hint: 'sudo can list your own rules. Then put sudo in front of the command you are allowed to use.',
    command: 'sudo -l',
    defend: 'Allow only the exact commands people need, and never a command that can read or change any file.',
    files: { 'note.txt': file('The flag is in /root/flag.txt, but only root can read it.') },
    sudo: ['cat'],
    root: { 'flag.txt': file('TCC{sudo_rules_matter}') },
  },
  {
    id: 'someone-elses-bill', track: 2, level: 'Easy', bench: 'bill', answer: 'TCC{check_who_is_asking}',
    title: 'Someone else’s bill',
    learn: 'Many sites put a number in the address to choose what to show. If the site does not check who is asking, changing the number shows other people’s data.',
    task: 'You are looking at your own bill, number 104. Find the bill that belongs to the admin.',
    hint: 'Change only the number at the end of the address, and try the ones before yours.',
    command: 'https://cookie.shop/bill?id=101',
    defend: 'On every request, check on the server that this person is allowed to see this record.',
  },
  {
    id: 'read-the-source', track: 2, level: 'Easy', bench: 'source', answer: 'TCC{browsers_show_everything}',
    title: 'Read the page source',
    learn: 'Everything a page sends to your browser can be read, including its code. A password check written in the page is no check at all.',
    task: 'This login is checked inside the page. Read the page source, find the password and log in.',
    hint: 'Look for the line that compares what you typed with something.',
    command: 'c00kie-jar-77',
    defend: 'Check passwords only on the server, and never put secrets in code that visitors download.',
  },
  {
    id: 'climb-the-folders', track: 2, level: 'Medium', bench: 'terminal', answer: 'TCC{dot_dot_slash}',
    title: 'Climb the folders',
    learn: 'Two dots mean the folder above. If a site opens whatever file name it is given, those dots can lead out of its own folder. This is path traversal.',
    task: 'The page view?file=menu.txt opens files from one folder. Climb out of it and read /etc/passwd.',
    hint: 'Put ../ in front of the file name. Add more of them until you reach the top.',
    command: 'curl http://10.10.10.5/view?file=../../../../etc/passwd',
    defend: 'Never open a file name that came from a visitor. Choose from a fixed list instead.',
    files: { 'target.txt': file('Practice website: http://10.10.10.5/view?file=menu.txt') },
  },
  {
    id: 'ping-and-more', track: 2, level: 'Medium', bench: 'ping', answer: 'TCC{user_input_is_not_a_command}',
    title: 'Ping and a little more',
    learn: 'Some sites put your text into a system command. If they do not check it, you can add a second command of your own. This is command injection.',
    task: 'This tool pings an address for you. Make the server also show you its flag.txt.',
    hint: 'In a Linux shell, a semicolon ends one command and starts the next.',
    command: '127.0.0.1; cat flag.txt',
    defend: 'Do not build system commands from user text. Use a safe library, and accept only valid addresses.',
    files: { 'index.php': file('<?php system("ping -c 1 " . $_GET["host"]); ?>'), 'flag.txt': file('TCC{user_input_is_not_a_command}') },
  },
  {
    id: 'spot-the-phish', track: 3, level: 'Easy', bench: 'mail', answer: 'TCC{slow_down_and_check}',
    title: 'Spot the phish',
    learn: 'Phishing messages copy a company you trust and push you to act fast. Small details give them away.',
    task: 'Four parts of this email are warning signs. Select exactly those four.',
    hint: 'Look at who really sent it, how it greets you, the time pressure and where the button goes.',
    command: 'security@cookie-bank-login.com',
    defend: 'Do not use links in urgent messages. Open the official app or type the address yourself.',
  },
  {
    id: 'read-the-traffic', track: 3, level: 'Medium', bench: 'terminal', answer: 'cookie-lover-9',
    title: 'Read the traffic',
    learn: 'Data sent over plain HTTP can be read by anyone on the same network. HTTPS encrypts it on the way.',
    task: 'capture.pcap holds recorded network traffic. Find the password that someone sent. It is the answer.',
    hint: 'tcpdump can read a recording. Search its output for the word password.',
    command: 'tcpdump -r capture.pcap | grep password',
    defend: 'Use HTTPS everywhere, and do not sign in on sites whose address starts with http://.',
    files: {
      'capture.pcap': file('\uFFFD\uFFFD\uFFFD\uFFFD (binary data)', { kind: 'pcap capture file', packets: TRAFFIC }),
    },
  },
  {
    id: 'secret-in-a-photo', track: 3, level: 'Easy', bench: 'terminal', answer: 'TCC{pictures_can_carry_text}',
    title: 'A secret in a photo',
    learn: 'A file can carry more than it shows. Text hidden inside a photo does not change how the photo looks.',
    task: 'Someone hid a flag inside cookie.jpg. Pull the readable text out of the file.',
    hint: 'The strings command prints every readable piece of text in any file.',
    command: 'strings cookie.jpg',
    defend: 'Treat files from strangers with care, and check what your own files contain before you share them.',
    files: {
      'cookie.jpg': file('\uFFFD\uFFFD\uFFFDJFIF\uFFFD\uFFFD (binary data)', { kind: 'JPEG image data', strings: 'JFIF\nExif\n$3br\n%&\'()*456789\nCDEFGHIJSTUVWXYZ\nTCC{pictures_can_carry_text}\nIEND', exif: 'File Type      : JPEG\nImage Size     : 1200x800' }),
    },
  },
  {
    id: 'where-was-it-taken', track: 3, level: 'Easy', bench: 'terminal', answer: 'Golconda Fort',
    title: 'Where was it taken?',
    learn: 'Phones write extra details into photos: the time, the camera and sometimes the exact place. These details are called metadata.',
    task: 'Read the metadata of holiday.jpg. The name of the place is the answer.',
    hint: 'exiftool prints the metadata of a photo.',
    command: 'exiftool holiday.jpg',
    defend: 'Turn off location for your camera, or remove the metadata before you post a photo.',
    files: {
      'holiday.jpg': file('\uFFFD\uFFFD\uFFFDJFIF\uFFFD\uFFFD (binary data)', { kind: 'JPEG image data', strings: 'JFIF\nExif\nGolconda Fort', exif: 'File Type      : JPEG\nCamera Model   : Cookie Phone 7\nDate Taken     : 2026:11:14 17:42:09\nGPS Position   : 17 deg 23\' N, 78 deg 24\' E\nSub-location   : Golconda Fort' }),
    },
  },
  {
    id: 'git-never-forgets', track: 3, level: 'Medium', bench: 'terminal', answer: 'TCC{git_never_forgets}',
    title: 'Git never forgets',
    learn: 'Git keeps every old version of a project. A password that was deleted later is still there in the history.',
    task: 'A developer removed a secret key from config.txt. Find it in the project’s history.',
    hint: 'List the history first, then show the change that looks like a clean-up.',
    command: 'git log',
    defend: 'If a secret reaches Git, change it at once. Deleting the line is not enough.',
    files: { 'config.txt': file('shop = Cookie Bakery\nkey = (moved somewhere safe)') },
    git: [
      { id: 'c41d9ab', text: 'Update shop name', diff: '-shop = Bakery\n+shop = Cookie Bakery' },
      { id: '7be20f3', text: 'Oops, remove secret key', diff: '-key = TCC{git_never_forgets}\n+key = (moved somewhere safe)' },
      { id: '19aa6c0', text: 'First version', diff: '+shop = Bakery\n+key = TCC{git_never_forgets}' },
    ],
  },
];
