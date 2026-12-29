---
title: Linux permissions: what does rwxr-xr-- mean?
summary: Read, write and execute for owner, group and others, with the numbers.
tags: linux,hacking
series: Linux skills
part: 2
date: 2026-12-29
---
Run `ls -l` and you see something like this:

```
-rwxr-xr-- 1 asha team 220 Dec 29 09:14 backup.sh
```

## Read it in four parts

- `-` is the type. `-` means file and `d` means folder.
- `rwx` is for the **owner**, asha
- `r-x` is for the **group**, team
- `r--` is for **everyone else**

The letters mean **r**ead, **w**rite and e**x**ecute. A dash means "not allowed".

So Asha can do everything, the team can read and run it, and others can only read it.

## The numbers

Read is 4, write is 2 and execute is 1. Add them up for each part:

- `rwx` = 4+2+1 = **7**
- `r-x` = 4+1 = **5**
- `r--` = **4**

So this file is `754`.

```bash
cd "$(mktemp -d)"
touch backup.sh
chmod 754 backup.sh
stat -c '%a %A' backup.sh
chmod o-r backup.sh
stat -c '%a %A' backup.sh
```

```output
754 -rwxr-xr--
750 -rwxr-x---
```

`o-r` means "others lose read". You can use `u` for the owner, `g` for the group and `o` for others, with `+` or `-`.

## Folders are different

- **r** lets you list the names
- **w** lets you add and delete files
- **x** lets you go inside

This surprises people: whether you can delete a file depends on the **folder**, not on the file.

## Good values

- Private keys, such as `~/.ssh/id_ed25519`: `600`. SSH refuses keys that others can read.
- Normal files: `644`
- Scripts and folders: `755`

## Why chmod 777 is a bad answer

Many forum posts say "just use 777". It lets **every user and program** on the computer change the file. If a web server can write to its own code, one small bug can become a full break-in.

Find out which user needs access, then use `chown` or a group.

## What testers look for

A tester with permission checks for files that everyone can write to, and for programs with the **setuid** bit, shown as `rws`. Those run with the owner's rights, often root's.

```
find / -perm -4000 -type f 2>/dev/null
```

Try the safe version in the Lab: **Make it run** and **Borrow some power**.
