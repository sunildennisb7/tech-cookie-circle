---
title: TypeScript: JavaScript that catches your mistakes
summary: Add types to JavaScript and find bugs before anyone runs the code.
tags: programming,typescript,web
series: Programming languages
part: 5
date: 2026-12-29
---
**Good for:** any JavaScript project that is growing, or that more than one person works on.

TypeScript is JavaScript plus **types**. You write TypeScript, it is checked, and the types are removed so it runs as normal JavaScript.

## Say what you expect

```typescript
function total(price: number, count: number): number {
  return price * count;
}
console.log(total(20, 3));
```

```output
60
```

If you write `total("20", 3)`, TypeScript refuses before the program runs:

```
Argument of type 'string' is not assignable to parameter of type 'number'.
```

## Describe your data

```typescript
interface Cookie {
  name: string;
  price: number;
  topping?: string; // the ? means it may be missing
}

const menu: Cookie[] = [
  { name: "Butter", price: 20 },
  { name: "Choco", price: 30, topping: "almond" },
];

for (const c of menu) {
  console.log(c.name, c.topping ?? "plain");
}
```

```output
Butter plain
Choco almond
```

Your editor can now suggest `name`, `price` and `topping` as you type.

## One of several choices

```typescript
type Size = "small" | "large";

function price(size: Size): number {
  return size === "small" ? 20 : 35;
}
console.log(price("large"));
```

```output
35
```

A spelling mistake such as `price("lrage")` is caught at once.

## Two things to remember

- Types are **not** checked while the program runs. Data from users or an API can still be wrong, so check it yourself.
- Avoid the type `any`. It turns the checking off.

## Start

```
npm install --save-dev typescript
npx tsc --init
npx tsc
```

Learn basic JavaScript first. TypeScript will then feel like a helpful friend and not a second language.
