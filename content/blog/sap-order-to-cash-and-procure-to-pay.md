---
title: Two SAP processes everyone should know
summary: Procure to pay and order to cash, step by step with the usual codes.
tags: sap,business
series: SAP for beginners
part: 3
date: 2026-12-29
---
Interviewers often ask for these two. Learn them as stories, and the steps are easy to remember.

## Procure to pay: buying something

The cookie factory needs flour.

1. **Purchase requisition** (`ME51N`): the store asks for 500 kg. This is an internal wish.
2. **Purchase order** (`ME21N`): Purchasing chooses a supplier and sends an official order.
3. **Goods receipt** (`MIGO`): the flour arrives and stock goes up.
4. **Invoice verification** (`MIRO`): the supplier's bill is entered.
5. **Payment** (`F110`): the payment run pays the supplier.

At step 4, SAP can compare three things: what we **ordered**, what we **received** and what we are **billed**. This is the **three-way match**. If the supplier bills 600 kg but delivered 500, the invoice can be blocked.

## Order to cash: selling something

A shop orders 100 boxes of cookies.

1. **Sales order** (`VA01`): what the customer wants, the price and the date
2. **Delivery** (`VL01N`): picking and packing
3. **Goods issue:** the boxes leave, and stock goes down
4. **Billing** (`VF01`): the invoice is made and passed to accounting
5. **Incoming payment** (`F-28`): the customer pays, and the open amount is cleared

## Where the modules meet

- Buying is in **MM**, selling is in **SD**
- Goods movements and invoices create entries in **FI**

This is the real strength of an ERP. The store worker who records a goods receipt also creates an accounting document, perhaps without knowing it.

## About the codes

These are the classic codes. In S/4HANA, users often open a **Fiori app** instead, and companies can change screens and steps. Learn the process first and the codes second.

## Explain it back

Close this page and tell both stories out loud, in your own words. Include what happens to **stock** and to **money** at each step. If you can do that, you know more than many candidates who memorised a list of codes.
