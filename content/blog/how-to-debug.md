---
title: How to debug: a calm method that works
summary: Stop changing things at random. Six steps find most bugs.
tags: programming,beginners
series: Programming skills
part: 2
date: 2026-12-29
---
Good programmers don't write perfect code. They find mistakes faster, because they follow a method.

## 1. Make it happen again

Find the exact steps that cause the bug. A bug you can repeat is half solved.

## 2. Read the error, all of it

```
Traceback (most recent call last):
  File "shop.py", line 8, in <module>
    print(total(["20", 30]))
  File "shop.py", line 4, in total
    result += price
TypeError: unsupported operand type(s) for +=: 'int' and 'str'
```

The last line says **what**: a number and a text cannot be added. The line above says **where**. The mistake itself may be earlier: here, someone put `"20"` in quotes on line 8.

## 3. Write down what you expected and what you got

"It doesn't work" has no answer. "I expected 50 and got an error on line 4" does.

## 4. Cut the problem in half

Check the value halfway through the program. If it is right there, the bug is later. If it is wrong, the bug is earlier. Repeat.

```python
def average(numbers):
    total = sum(numbers)
    print("DEBUG", total, len(numbers))
    return total / len(numbers)

print(average([10, 20, 30]))
```

```output
DEBUG 60 3
20.0
```

A debugger does this without extra prints. In Python, write `breakpoint()` on the line where you want to stop.

## 5. Change one thing at a time

If you change three things and it works, you don't know why. If it doesn't help, undo it before you try the next idea.

## 6. Stop it from coming back

Write a small test for the bug you just fixed:

```python
def average(numbers):
    return sum(numbers) / len(numbers) if numbers else 0

assert average([10, 20, 30]) == 20
assert average([]) == 0
print("All good")
```

```output
All good
```

## When you are stuck

- Explain the code line by line, out loud. Many people talk to a toy duck. It works.
- Take a walk.
- Ask for help with four things: what you want, what happens, the full error, and what you tried.

You can ask in our [Community](https://sunildennisb7.github.io/tech-cookie-circle/#/). Put the code between triple backticks so it is easy to read.
