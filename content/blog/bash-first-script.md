---
title: Bash: let the terminal do the boring work
summary: Turn commands you repeat into a script, and avoid the classic traps.
tags: programming,linux,bash
series: Programming languages
part: 13
date: 2026-12-29
---
**Good for:** Linux servers, automation and quick security checks.

Any command you type in a Linux terminal can go in a script.

## First script

```bash
#!/bin/bash
name="Ravi"
today_count=3

echo "Hello $name"
for i in $(seq 1 "$today_count"); do
  echo "Task $i"
done
```

```output
Hello Ravi
Task 1
Task 2
Task 3
```

There must be **no spaces** around `=`. Save it as `hello.sh`, then:

```
chmod +x hello.sh
./hello.sh
```

## Connect small tools

The pipe `|` sends one command's output to the next. Here we count failed logins for each address:

```bash
log="Failed 10.0.0.7
Accepted 10.0.0.2
Failed 10.0.0.7
Failed 10.0.0.9"

echo "$log" | grep Failed | awk '{print $2}' | sort | uniq -c | sort -rn | awk '{print $2, $1}'
```

```output
10.0.0.7 2
10.0.0.9 1
```

Real investigations of server logs look very much like this line.

## Make decisions

```bash
check() {
  if [[ -f "$1" ]]; then
    echo "$1 exists"
  else
    echo "$1 is missing"
  fi
}
check /etc/passwd
check /etc/cookies
```

```output
/etc/passwd exists
/etc/cookies is missing
```

`-f` tests for a file and `-d` for a folder.

## Three habits that save you

1. Start scripts with `set -euo pipefail`. The script then stops at most errors instead of carrying on.
2. Put quotes around variables: `"$file"`. Without them, a name with a space becomes two names.
3. Be very careful with `rm -rf "$folder/"`. If `folder` is empty, this points at the whole disk. Write `"${folder:?}/"`, which stops when the variable is empty.

The free tool **ShellCheck** finds most of these mistakes for you.

## Do this next

Write a script that copies your notes folder to a backup folder with today's date in its name. The date comes from `$(date +%F)`.
