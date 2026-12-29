// Quiz questions, also used for the daily challenge. The first option is the right one;
// the app shuffles them. Text in `backticks` is shown as code and is not translated.
export const QUESTIONS = [
  {
    id: 'q1', quiz: 'kali-1', q: 'Which command shows the folder you are in?',
    options: ['`pwd`', '`ls`', '`cd`', '`whoami`'],
    why: '`pwd` is short for print working directory.',
  },
  {
    id: 'q2', quiz: 'kali-1', q: 'Which command also lists hidden files?',
    options: ['`ls -a`', '`ls`', '`cat -a`', '`cd ..`'],
    why: 'Names that start with a dot stay hidden until you add `-a`.',
  },
  {
    id: 'q3', quiz: 'kali-1', q: 'What does `cd ..` do?',
    options: ['It goes up one folder', 'It deletes a folder', 'It opens a file'],
    why: 'Two dots always mean the folder above.',
  },
  {
    id: 'q4', quiz: 'kali-1', q: 'Which command shows the text inside a file?',
    options: ['`cat`', '`cd`', '`mkdir`', '`pwd`'],
    why: '`cat notes.txt` prints the whole file on the screen.',
  },
  {
    id: 'q5', quiz: 'kali-2', q: 'What gives a script permission to run?',
    options: ['`chmod +x`', '`chmod -x`', '`cat`', '`ls -l`'],
    why: 'The `x` stands for execute.',
  },
  {
    id: 'q6', quiz: 'kali-2', q: 'Which user has full control of a Linux system?',
    options: ['`root`', '`guest`', '`student`', '`www-data`'],
    why: 'Use `root` only when you need it, because its mistakes affect everything.',
  },
  {
    id: 'q7', quiz: 'kali-2', q: 'Which command searches for a word inside a file?',
    options: ['`grep`', '`ls`', '`mv`', '`echo`'],
    why: '`grep Failed auth.log` shows only the lines with that word.',
  },
  {
    id: 'q8', quiz: 'kali-2', q: 'What does the `|` sign do?',
    options: ['It sends one result into the next command', 'It deletes the result', 'It starts a comment'],
    why: 'Pipes let small commands work together.',
  },
  {
    id: 'q9', quiz: 'hacking-1', q: 'What must you have before you test a system?',
    options: ['Written permission', 'A fast computer', 'A new phone'],
    why: 'Without permission, the same work is a crime.',
  },
  {
    id: 'q10', quiz: 'hacking-1', q: 'Which step comes first in a penetration test?',
    options: ['Collecting information', 'Writing the report', 'Repairing the server'],
    why: 'You need to know the target before you can test it.',
  },
  {
    id: 'q11', quiz: 'hacking-1', q: 'Which tool scans for open ports?',
    options: ['`nmap`', '`john`', '`grep`', '`nano`'],
    why: '`nmap` shows which ports are open and what answers there.',
  },
  {
    id: 'q12', quiz: 'hacking-1', q: 'Which port does HTTPS normally use?',
    options: ['443', '80', '22', '21'],
    why: 'Port 80 is plain HTTP, 22 is SSH and 21 is FTP.',
  },
  {
    id: 'q13', quiz: 'hacking-2', q: 'Which tool tries to crack password hashes?',
    options: ['`john`', '`nmap`', '`curl`', '`whatweb`'],
    why: '`john` is short for John the Ripper.',
  },
  {
    id: 'q14', quiz: 'hacking-2', q: 'Which text is a classic test for SQL injection?',
    options: ['`\' OR 1=1 --`', '`ls -la`', '`ping 8.8.8.8`'],
    why: 'The quote closes the text, and `1=1` is always true.',
  },
  {
    id: 'q15', quiz: 'hacking-2', q: 'What stops SQL injection best?',
    options: ['Prepared statements', 'A longer web address', 'Bigger buttons'],
    why: 'They keep user text separate from the query.',
  },
  {
    id: 'q16', quiz: 'hacking-2', q: 'In an XSS attack, which kind of code runs in the visitor’s browser?',
    options: ['`JavaScript`', '`SQL`', '`Bash`'],
    why: 'That is why sites must escape text before showing it.',
  },
  {
    id: 'q17', quiz: 'safety-1', q: 'A message says your bank account closes today. What should you do?',
    options: ['Open the official app yourself', 'Tap the link quickly', 'Reply with your password'],
    why: 'Hurry is the attacker’s favourite tool.',
  },
  {
    id: 'q18', quiz: 'safety-1', q: 'Who may you share an OTP with?',
    options: ['Nobody', 'Bank staff', 'A close friend'],
    why: 'Real bank staff never ask for an OTP.',
  },
  {
    id: 'q19', quiz: 'safety-1', q: 'Which password is the strongest?',
    options: ['`tiger-lamp-river-92-moon`', '`Password@123`', '`Hyderabad1`', '`qwerty12345`'],
    why: 'Length matters most, and random words are easy to remember.',
  },
  {
    id: 'q20', quiz: 'safety-1', q: 'Which address really belongs to `google.com`?',
    options: ['`accounts.google.com`', '`google.com.login.in`', '`g00gle.com`', '`google-login.com`'],
    why: 'Read the name just before the first single slash, from right to left.',
  },
  {
    id: 'q21', quiz: 'safety-2', q: 'Where should you install phone apps from?',
    options: ['The official app store', 'A link in a message', 'Any website'],
    why: 'Apps from links are a common way to spread malware.',
  },
  {
    id: 'q22', quiz: 'safety-2', q: 'What does two-step verification add?',
    options: ['A second check after the password', 'A shorter password', 'A faster login'],
    why: 'A stolen password alone is then not enough.',
  },
  {
    id: 'q23', quiz: 'safety-2', q: 'Your files are locked and someone asks for money. What is this called?',
    options: ['`Ransomware`', '`Cookie`', '`Firewall`'],
    why: 'Keep a backup that is not connected to your computer.',
  },
  {
    id: 'q24', quiz: 'safety-2', q: 'Which number reports online money fraud in India?',
    options: ['1930', '139', '1098'],
    why: 'Call as soon as you can. Fast reports give the best chance of stopping the payment.',
  },
  {
    id: 'q25', quiz: 'python-1', q: 'What does `print(2 + 3)` show?',
    options: ['5', '23', '`2 + 3`'],
    why: 'Without quotes, Python does the sum first.',
  },
  {
    id: 'q26', quiz: 'python-1', q: 'Which word starts a function in Python?',
    options: ['`def`', '`func`', '`let`', '`make`'],
    why: 'For example: `def greet(name):`',
  },
  {
    id: 'q27', quiz: 'python-1', q: 'What type is `[1, 2, 3]`?',
    options: ['`list`', '`str`', '`int`', '`dict`'],
    why: 'Square brackets make a list.',
  },
  {
    id: 'q28', quiz: 'python-1', q: 'How many times does `for i in range(3)` repeat?',
    options: ['3', '2', '4'],
    why: 'It counts 0, 1 and 2.',
  },
  {
    id: 'q29', quiz: 'python-2', q: 'Which line reads a file?',
    options: ['`open("a.txt").read()`', '`read("a.txt")`', '`file.a.txt`'],
    why: 'You open a file first, then read it.',
  },
  {
    id: 'q30', quiz: 'python-2', q: 'What does `len("cookie")` give?',
    options: ['6', '5', '7'],
    why: '`len` counts the characters.',
  },
  {
    id: 'q31', quiz: 'python-2', q: 'What does `"5" + "5"` give?',
    options: ['`"55"`', '`10`', '`25`'],
    why: 'Quotes make text, and `+` joins text.',
  },
  {
    id: 'q32', quiz: 'python-2', q: 'Which word handles an error after `try`?',
    options: ['`except`', '`stop`', '`avoid`', '`error`'],
    why: 'Your program can then continue instead of stopping.',
  },
];
