---
title: Python: from first line to a useful program
summary: Variables, conditions, loops and functions in one small password checker.
tags: programming,python,beginners
series: Programming languages
part: 2
date: 2026-12-29
---
**Good for:** automation, security tools, data, AI and web servers.

## The basics

```python
name = "Asha"
age = 20

if age >= 18:
    print(f"{name} can join")
else:
    print(f"{name} must wait")

for number in range(1, 4):
    print(number * number)
```

```output
Asha can join
1
4
9
```

Python uses **indentation** to show what belongs together. Use four spaces, and don't mix tabs and spaces.

## Lists and dictionaries

```python
languages = ["Python", "Java"]
languages.append("Go")
print(len(languages), languages[0])

marks = {"Asha": 91, "Ravi": 84}
for person, mark in marks.items():
    print(person, mark)
```

```output
3 Python
Asha 91
Ravi 84
```

Counting starts at 0, so `languages[0]` is the first item.

## A useful program

```python
COMMON = {"password", "123456789012", "qwertyuiop"}

def check(password):
    problems = []
    if len(password) < 12:
        problems.append("use at least 12 characters")
    if password.lower() in COMMON:
        problems.append("this one is too common")
    return problems

for test in ["password", "tiger-lamp-river-moon"]:
    problems = check(test)
    print(test, "->", ", ".join(problems) or "looks fine")
```

```output
password -> use at least 12 characters, this one is too common
tiger-lamp-river-moon -> looks fine
```

## Read errors from the bottom

The last line of an error says what went wrong. The line above it shows where. `NameError` usually means a spelling mistake, and `IndentationError` means the spaces are wrong.

## Do this next

1. Make the checker ask for a password with `input()`.
2. Add a rule: warn when the password contains the word `cookie`.
3. Follow the **Python for beginners** path in [Learn](https://sunildennisb7.github.io/tech-cookie-circle/#/learn/python).
