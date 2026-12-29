---
title: Java: classes and objects without the confusion
summary: A bank account in 25 lines shows most of what beginners need.
tags: programming,java
series: Programming languages
part: 6
date: 2026-12-29
---
**Good for:** large company systems, Android's older code, and server programs.

## The smallest program

```java
public class Main {
    public static void main(String[] args) {
        String name = "Meena";
        int year = 2026;
        System.out.println("Hello " + name + ", it is " + year);
    }
}
```

```output
Hello Meena, it is 2026
```

Save it as `Main.java`. The file name must match the public class. Then run `java Main.java`.

Java wants a type for every value: `int` for whole numbers, `double` for decimals, `boolean` for true or false, and `String` for text.

## Class and object

A **class** is a plan. An **object** is a thing built from that plan.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Account> accounts = new ArrayList<>();
        accounts.add(new Account("Asha"));
        accounts.add(new Account("Ravi"));
        accounts.get(0).deposit(500);
        for (Account a : accounts) {
            System.out.println(a.summary());
        }
    }
}

class Account {
    private final String owner;
    private int balance = 0;

    Account(String owner) {
        this.owner = owner;
    }

    void deposit(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be positive");
        balance += amount;
    }

    String summary() {
        return owner + " has " + balance;
    }
}
```

```output
Asha has 500
Ravi has 0
```

Keep the class with `main` first when you run a file directly with `java Main.java`.

`balance` is **private**, so other code cannot change it directly. It must use `deposit`, which refuses bad amounts. This idea is called **encapsulation**.

## Compare text correctly

Use `a.equals(b)` for text. `a == b` asks whether both are the very same object, which is a different question and a famous beginner bug.

## Do this next

Add a `withdraw` method that refuses to go below zero. Then try to break it.
