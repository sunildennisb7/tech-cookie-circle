---
title: Your first ABAP program
summary: Variables, conditions, loops and a small selection screen.
tags: sap,abap,programming
series: SAP for beginners
part: 4
date: 2026-12-29
---
ABAP is the language used to extend SAP. It looks different from Python or Java, but the ideas are the same.

## Hello

```
REPORT z_hello.

WRITE 'Hello from ABAP'.
```

- Every statement ends with a **full stop**.
- Your own programs start with **Z** or **Y**. Other names belong to SAP.
- In the classic editor (`SE38`), activate the program with Ctrl+F3 and run it with F8.

## Variables and conditions

```
REPORT z_marks.

DATA(mark) = 72.

IF mark >= 50.
  WRITE: / 'Passed with', mark.
ELSE.
  WRITE: / 'Try again'.
ENDIF.
```

`DATA(mark) = 72` creates the variable and works out its type. In older code you will see it in two steps:

```
DATA lv_mark TYPE i.
lv_mark = 72.
```

The `/` in `WRITE` starts a new line.

## A loop

```
DO 3 TIMES.
  WRITE: / 'Round', sy-index.
ENDDO.
```

`sy-index` is a system field that counts the rounds. Another one, `sy-subrc`, tells you whether the last statement worked. **0 means success.** You will use it all the time.

## Ask the user for input

```
REPORT z_price.

PARAMETERS p_boxes TYPE i DEFAULT 1.

START-OF-SELECTION.
  DATA(total) = p_boxes * 20.
  WRITE: / 'Total price:', total.
```

SAP builds the input screen for you.

## Where can you practise?

- SAP offers trial systems for learners, including ABAP in the cloud. The offers change, so look at the SAP Developer Center.
- `learning.sap.com` has free courses from SAP.
- Modern ABAP work is done in **ABAP Development Tools**, which runs in Eclipse.

## Do this next

Change the last program so that orders of 10 boxes or more get a discount of 10 percent. Use `IF`, and think about what should happen when someone enters 0.
