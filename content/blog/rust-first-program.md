---
title: Rust: fast like C, but it guards your memory
summary: Ownership, the one new idea in Rust, explained with small examples.
tags: programming,rust
series: Programming languages
part: 10
date: 2026-12-29
---
**Good for:** system tools, browsers, and programs where both speed and safety matter.

Many serious security bugs in C and C++ come from memory mistakes. Rust prevents most of them **before the program runs**.

## First program

```rust
fn main() {
    let name = "Kiran";
    let mut points = 10;
    points += 5;
    println!("{name} has {points} points");
}
```

```output
Kiran has 15 points
```

Variables cannot change unless you write `mut`.

## Ownership

Every value has **one owner**. When you hand it over, you can't use it any more:

```
let a = String::from("cookie");
let b = a;
println!("{a}");   // error: borrow of moved value: `a`
```

It is like giving a friend your only book. You can't read it now.

## Borrowing

Often you only want to lend it. Use `&`:

```rust
fn length(text: &String) -> usize {
    text.len()
}

fn main() {
    let word = String::from("cookie");
    println!("{} has {} letters", word, length(&word));
}
```

```output
cookie has 6 letters
```

Many readers may borrow a value at the same time, **or** one writer, but never both. This rule also stops many bugs in programs that do several things at once.

## No missing-value surprises

Rust has no `null`. Something that may be missing is an `Option`, and you must handle both cases:

```rust
fn main() {
    let scores = vec![40, 70];
    match scores.get(5) {
        Some(s) => println!("Score: {s}"),
        None => println!("No such score"),
    }
}
```

```output
No such score
```

## Start

```
cargo new hello
cd hello
cargo run
```

`cargo` creates projects, downloads libraries and runs tests.

## Is it a good first language?

It can be hard, because the compiler is strict. Learn Python or JavaScript first if you want quick results. When you do come to Rust, read its error messages slowly. They are unusually good and often tell you the fix.
