---
title: C: see how the computer really works
summary: Memory, pointers and the bug behind many famous attacks.
tags: programming,c,hacking
series: Programming languages
part: 7
date: 2026-12-29
---
**Good for:** operating systems, small devices, and understanding how programs are attacked.

## First program

```c
#include <stdio.h>

int main(void) {
    int cookies = 3;
    printf("I have %d cookies\n", cookies);
    return 0;
}
```

```output
I have 3 cookies
```

Build and run it with warnings turned on:

```
gcc -Wall -Wextra hello.c -o hello
./hello
```

## Pointers

A variable lives somewhere in memory. A **pointer** holds that address.

```c
#include <stdio.h>

void add_one(int *number) {
    *number = *number + 1;
}

int main(void) {
    int count = 5;
    add_one(&count);
    printf("%d\n", count);
    return 0;
}
```

```output
6
```

- `&count` means "the address of count"
- `*number` means "the value at this address"

Without the pointer, `add_one` would change only its own copy.

## The famous bug

C does not check the size of your arrays. This code is **dangerous**:

```
char name[8];
strcpy(name, input);
```

If `input` is longer than seven characters, C writes past the end of `name` and over other data. This is a **buffer overflow**, and attackers have used it for decades to take over programs.

A safer version limits the length:

```c
#include <stdio.h>

int main(void) {
    char name[8];
    snprintf(name, sizeof name, "%s", "Chocolate cookie");
    printf("%s\n", name);
    return 0;
}
```

```output
Chocola
```

`snprintf` stops at seven characters and adds the hidden zero that ends every C string.

## Memory you ask for, you must return

Use `malloc` to get memory and `free` to give it back, exactly once. While you learn, build with `-fsanitize=address`. It stops the program and shows you the line when you misuse memory.

## Do this next

Write a function that swaps two numbers using pointers. If you can explain why it needs pointers, you have understood the hardest part.
