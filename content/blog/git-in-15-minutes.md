---
title: Git in 15 minutes: the commands you will use every day
summary: Save versions of your work, go back when needed, and share it on GitHub.
tags: programming,git,beginners
series: Tech foundations
part: 2
date: 2026-12-29
---
Git remembers every version of your project that you save. GitHub is a website that stores Git projects so others can see or change them. They are two different things.

## Set your name once

```
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

This email becomes part of every saved version. GitHub can give you a private address if you don't want yours to be public.

## The daily cycle

```
git init
git status
git add notes.txt
git commit -m "Add my first notes"
git log --oneline
```

- `git add` chooses what goes into the next version.
- `git commit` saves that version with a message.
- `git status` tells you where you are. Use it whenever you are unsure.

Write messages that say what the change does: "Fix login for long names", not "changes".

## Branches

A branch lets you try something without touching the main version:

```
git switch -c new-menu
git switch main
git merge new-menu
```

## Share it

```
git remote add origin https://github.com/you/project.git
git push -u origin main
```

After that, `git push` sends your commits and `git pull` brings other people's.

## Undo safely

- Changed a file but not committed: `git restore notes.txt`. The change is lost, so be sure.
- Added a file by mistake: `git restore --staged notes.txt`
- Committed something wrong: `git revert HEAD` adds a new commit that reverses the last one

Be careful with `git reset --hard`, which throws away uncommitted work.

## Never commit secrets

Passwords and API keys stay in the history even after you delete the line. List secret files in `.gitignore` **before** the first commit. If a key does get out, change it immediately.

See why in the Lab: [Git never forgets](https://sunildennisb7.github.io/tech-cookie-circle/#/lab/git-never-forgets).
