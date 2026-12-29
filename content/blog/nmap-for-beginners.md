---
title: Nmap for beginners: the options you will really use
summary: Nmap has more than a hundred options. These few cover most of your work.
tags: hacking,nmap,networking
series: Ethical hacking basics
part: 4
date: 2026-12-29
---
Nmap finds devices and shows which services they run. Scan only systems you own or have written permission to test. The Nmap project also lets you make a few test scans of `scanme.nmap.org`.

## Start simple

```
nmap 192.168.1.10
```

This checks the 1,000 most common TCP ports.

## The options worth learning

- `-sn` finds live devices without scanning ports: `nmap -sn 192.168.1.0/24`
- `-p 22,80,443` checks only these ports
- `-p-` checks all 65,535 ports, which takes longer
- `-sV` asks each service for its name and version
- `-O` guesses the operating system, and needs `sudo`
- `-sC` runs a set of default check scripts
- `-oN result.txt` saves the result to a file

A common combination:

```
sudo nmap -sV -sC -oN scan.txt 192.168.1.10
```

## Reading the result

```
PORT     STATE    SERVICE VERSION
22/tcp   open     ssh     OpenSSH 9.6
80/tcp   open     http    nginx 1.24.0
3306/tcp filtered mysql
```

- **open:** a program is answering here
- **closed:** the computer answers, but nothing is listening on this port
- **filtered:** no useful answer, usually because of a firewall

## What to do next

An open port is not a weakness by itself. For each one, ask:

1. Should this be reachable from here at all?
2. Is this version old, with known problems?
3. Does it still use a default or weak password?

## Common mistakes

- **Scanning only the default ports.** Services are often moved to unusual ones.
- **Forgetting UDP.** `-sU` scans it. It is slow, so choose a few ports.
- **Trusting the version completely.** Some systems fix a flaw without changing the version number they show.

## If you defend systems

Scan your own network every month and compare it with the last result. A new open port that nobody can explain is worth investigating.
