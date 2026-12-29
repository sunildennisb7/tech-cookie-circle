---
title: Big O explained: why some code gets slow
summary: The interview topic that is really about counting steps.
tags: programming,python,interview
series: Programming skills
part: 1
date: 2026-12-29
---
A program that is quick with 10 items can take hours with 10 million. **Big O** describes how the work grows as the data grows.

## Count the steps

```python
def find_slow(items, wanted):
    steps = 0
    for item in items:
        steps += 1
        if item == wanted:
            break
    return steps

def find_fast(items, wanted):   # the list must be sorted
    low, high, steps = 0, len(items) - 1, 0
    while low <= high:
        steps += 1
        middle = (low + high) // 2
        if items[middle] == wanted:
            break
        if items[middle] < wanted:
            low = middle + 1
        else:
            high = middle - 1
    return steps

numbers = list(range(1_000_000))
print(find_slow(numbers, 999_999))
print(find_fast(numbers, 999_999))
```

```output
1000000
20
```

The second one is **binary search**. It throws away half the list at each step, like opening a dictionary in the middle.

## The common ones, fastest first

- **O(1)** the same work for any size: looking up a dictionary key, on average
- **O(log n)** one more step each time the data doubles: binary search
- **O(n)** one step for each item: reading a whole list
- **O(n log n)** good sorting methods
- **O(n²)** a loop inside a loop: comparing everything with everything

With 1,000 items, O(n²) means about a million steps.

## An easy win

Checking `x in some_list` reads the list each time. Checking `x in some_set` goes almost straight to the answer.

```python
def has_duplicate(items):
    seen = set()
    for item in items:
        if item in seen:
            return True
        seen.add(item)
    return False

print(has_duplicate([3, 8, 5, 8]))
```

```output
True
```

This turns an O(n²) job into O(n).

## Don't overdo it

For small data, simple code is better than clever code. Measure first, then improve the part that is really slow.

## In an interview

1. Say the simple solution first, with its Big O.
2. Ask what work is repeated.
3. See whether a set, a dictionary or sorting removes it.
