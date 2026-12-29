---
title: 25 Linux commands that cover most of your day
summary: Grouped by what you want to do, with one line for each.
tags: linux,beginners,hacking
series: Linux skills
part: 1
date: 2026-12-29
---
You don't need hundreds of commands. These 25 do most of the work.

## Move around

- `pwd` shows where you are
- `ls -la` lists everything, including hidden files
- `cd folder` goes in, `cd ..` goes up, `cd` goes home

## Files and folders

- `mkdir notes` makes a folder
- `touch a.txt` makes an empty file
- `cp a.txt b.txt` copies
- `mv a.txt notes/` moves or renames
- `rm a.txt` deletes. There is no recycle bin.

## Read and search

- `cat a.txt` prints a file
- `less a.txt` lets you scroll. Press `q` to leave.
- `head` and `tail` show the start and the end. `tail -f` follows a growing log.
- `grep -i error app.log` finds lines with a word, ignoring capitals
- `find . -name "*.txt"` finds files by name
- `wc -l a.txt` counts lines

## System

- `whoami` shows your user name
- `df -h` shows free disk space
- `free -h` shows memory
- `ps aux` lists running programs
- `kill 1234` asks program number 1234 to stop
- `sudo command` runs it as administrator

## Network

- `ip addr` shows your addresses
- `ping example.com` tests a connection. Ctrl+C stops it.
- `curl https://example.com` fetches a page

## Get help

- `man ls` opens the manual

## Put them together

```bash
mkdir -p /tmp/demo && cd /tmp/demo
printf 'ok\nError disk\nok\nerror net\n' > app.log
grep -i error app.log | wc -l
```

```output
2
```

## Keys that save time

- **Tab** completes names
- **Up arrow** brings back earlier commands
- **Ctrl+R** searches them
- **Ctrl+C** stops the current command

> Before you run a command with `sudo` or `rm -r` that you found online, make sure you understand every part.

## Practise

The first three exercises in [the Lab](https://sunildennisb7.github.io/tech-cookie-circle/#/lab) use these commands in a safe terminal.
