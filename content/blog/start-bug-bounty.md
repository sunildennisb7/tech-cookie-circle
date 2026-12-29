---
title: Starting bug bounty without wasting six months
summary: What to learn first, how to choose a programme, and what to expect.
tags: hacking,career
series: Ethical hacking basics
part: 10
date: 2026-12-29
---
In a bug bounty programme, a company invites people to report security problems and may pay for valid ones. It is legal **only inside the rules the company publishes**.

## Be realistic

Many beginners find nothing for months. Payments are irregular, and two people often report the same bug, in which case usually only the first is paid. Treat it as practice that might pay, not as a salary.

## Learn these first

1. How HTTP works: requests, responses, cookies and status codes
2. Basic HTML and JavaScript
3. Burp Suite Community Edition or OWASP ZAP, to see and change requests
4. Three types of bug, properly: **broken access control**, **XSS** and **SQL injection**

PortSwigger's Web Security Academy teaches all of these for free.

## Read the scope like a contract

Before you touch anything, find:

- which domains and apps are included
- which are excluded
- banned methods, such as automated scanning or denial of service
- what to do if you see someone's personal data. Usually you stop and report at once.

If something is not in scope, do not test it.

## Choose a first target

- Pick **one** programme and stay with it for a few weeks.
- Prefer one with many features, such as accounts, teams, uploads and payments.
- Use the product like a normal customer first, and write down every feature.

## Why access control is a good start

Scanners are poor at finding it, because they do not know who should see what. Make two accounts of your own. Then check whether account A can open, change or delete something that belongs to account B.

## When you find something

- Stop as soon as you have proved it.
- Write clear steps and explain the real impact.
- Be polite and patient. Never threaten to publish it to get paid. That can be a crime.

Even a report that is not accepted teaches you how a company thinks about risk.
