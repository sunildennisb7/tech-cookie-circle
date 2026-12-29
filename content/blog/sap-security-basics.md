---
title: SAP security: where hacking meets business
summary: Roles, authorisations and segregation of duties in plain words.
tags: sap,hacking,security
series: SAP for beginners
part: 7
date: 2026-12-29
---
SAP systems hold salaries, bank details and prices. This makes them a target, and it makes SAP security an interesting job for people who like both business and security.

## Who may do what

Access is built in layers:

1. An **authorisation object** protects an action, for example "change purchase orders in this company".
2. A **role** groups the permissions for a job, for example "Buyer, Hyderabad". Roles are made in `PFCG`.
3. A **user** receives roles. Users are managed in `SU01`.

When someone says "I have no authorisation", `SU53` shows the last check that failed.

## Segregation of duties

One person must not control a whole risky process. Imagine someone who can **create a supplier** and also **pay suppliers**. They could invent a company and send it money.

So these tasks go to different people. If a small team can't separate them, a manager reviews the activity. **SAP GRC** helps to find such conflicts.

## Common weaknesses

- **Too much access.** The profile `SAP_ALL` allows almost everything. Nobody needs it for daily work.
- **Old roles.** People change jobs and keep the access from the last three.
- **Default accounts.** Users such as `SAP*` and `DDIC` need new, strong passwords and careful control.
- **Missing security notes.** SAP publishes fixes on the second Tuesday of each month. They must be installed.
- **Custom programs without checks.** Developers must add their own authorisation checks.

## A check in ABAP

```
AUTHORITY-CHECK OBJECT 'S_TCODE'
  ID 'TCD' FIELD 'VA01'.
IF sy-subrc <> 0.
  MESSAGE 'You are not allowed to do this' TYPE 'E'.
ENDIF.
```

The statement does not stop anyone by itself. If the developer forgets the `IF`, everybody gets in.

## For testers

Test SAP only with clear written permission, and use a copy, not the live system. A crashed ERP can stop a factory.

## Skills to build

- One business process, such as procure to pay
- Roles and authorisations
- Basic ABAP, enough to read a program
- Talking to auditors in plain language
