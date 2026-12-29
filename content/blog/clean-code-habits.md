---
title: Seven habits that make your code easier to read
summary: Small changes, shown before and after.
tags: programming,python
series: Programming skills
part: 3
date: 2026-12-29
---
Code is read far more often than it is written, and the next reader is usually you.

## Before

```python
def f(l, x):
    r = []
    for i in l:
        if i[1] > x:
            r.append(i[0])
    return r

print(f([("Asha", 91), ("Ravi", 48)], 50))
```

```output
['Asha']
```

## After

```python
PASS_MARK = 50

def names_that_passed(results, pass_mark=PASS_MARK):
    return [name for name, mark in results if mark > pass_mark]

print(names_that_passed([("Asha", 91), ("Ravi", 48)]))
```

```output
['Asha']
```

It does the same thing, but you no longer need to guess what it does.

## The habits

1. **Use names that say what it is.** `days_left`, not `d`.
2. **Let one function do one job.** If you need "and" to describe it, split it.
3. **Give numbers a name.** `PASS_MARK` explains itself and changes in one place.
4. **Leave early.** Handle the bad case first and return, so the main work is not buried in ifs.
5. **Comment the why, not the what.** `x += 1  # add one` helps nobody. `# the bank counts from 1` does.
6. **Delete dead code.** Git remembers it for you.
7. **Let a tool do the formatting.** Black or Ruff for Python, Prettier for JavaScript.

## Leaving early, in practice

```python
def discount(member, total):
    if not member:
        return 0
    if total < 500:
        return 0
    return total // 10

print(discount(True, 900), discount(False, 900))
```

```output
90 0
```

## Don't go too far

- Three similar lines are often better than a complicated shared function.
- Don't rewrite working code just to make it pretty. Tidy the part you are already changing.

## A quick test

Show a function to a friend for 20 seconds. If they can tell you what it does, it is clean enough.
