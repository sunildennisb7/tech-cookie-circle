---
title: Build a safe hacking lab at home
summary: Two virtual machines, one private network and no risk to anyone else.
tags: hacking,linux,beginners
series: Ethical hacking basics
part: 8
date: 2026-12-29
---
A home lab lets you practise attacks legally, break things and start again. One ordinary computer is enough.

## What you need

- A computer with 8 GB of memory or more. 16 GB is comfortable.
- About 60 GB of free disk space
- Free virtual machine software, such as VirtualBox

## The plan

- **Attacker:** Kali Linux
- **Target:** a machine that is weak on purpose, such as Metasploitable 2, or the web app OWASP Juice Shop
- **Network:** a private one that only these machines can use

## Steps

1. Install VirtualBox from its official website.
2. Download Kali's ready-made VirtualBox image from `kali.org`, and check the file's SHA-256 value against the one on the website.
3. Add the target machine.
4. In the settings of **both** machines, open **Network** and choose **Host-only Adapter** or **Internal Network**.
5. Start both. Use `ip addr` on each to find its address.
6. From Kali, run `ping` with the target's address.

With an internal network, VirtualBox does not give out addresses unless you set that up, so host-only is easier for a first lab.

> Never put a deliberately weak machine on a **Bridged** network. Every device in your home could reach it, and so could an attacker who is already on your Wi-Fi.

## Take a snapshot first

Before you attack anything, take a snapshot of each machine. When something breaks, you can go back in a few seconds.

## Update Kali

Switch Kali to **NAT** for a moment so it can reach the internet, then:

```
sudo apt update
sudo apt full-upgrade -y
```

Change it back to host-only afterwards.

## Your first exercise

1. Scan the target with `nmap -sV`.
2. Choose one service and read about that exact version.
3. Write down what you tried, what happened and how the owner could fix it.

The third step turns practice into a skill that employers can see.
