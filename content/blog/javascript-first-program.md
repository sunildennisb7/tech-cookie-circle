---
title: JavaScript: make web pages do things
summary: The language inside every browser, with the parts beginners trip over.
tags: programming,javascript,web
series: Programming languages
part: 3
date: 2026-12-29
---
**Good for:** websites, web servers with Node.js, and many mobile and desktop apps.

Press **F12** in your browser and open **Console**. You can type JavaScript there right now. On other people's sites, never paste code you don't understand.

## The basics

```javascript
const name = "Ravi";     // cannot be given a new value
let score = 10;          // can change
score += 5;

if (score > 12) {
  console.log(`${name} wins with ${score}`);
}
```

```output
Ravi wins with 15
```

Use `const` by default and `let` when the value must change. Avoid the older `var`.

## Lists

```javascript
const prices = [20, 35, 50];
const withTax = prices.map((p) => p * 1.1);
const cheap = prices.filter((p) => p < 40);
const total = prices.reduce((sum, p) => sum + p, 0);
console.log(withTax.map((p) => p.toFixed(1)), cheap, total);
```

```output
[ '22.0', '38.5', '55.0' ] [ 20, 35 ] 105
```

## The surprise everyone meets

```javascript
console.log("5" + 5, "5" - 2);
console.log(5 == "5", 5 === "5");
```

```output
55 3
true false
```

`+` joins text, but `-` turns text into numbers. Use `===`, which does not convert anything.

## Waiting for things

Loading data takes time. `await` waits without freezing the page:

```javascript
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function bake() {
  console.log("Baking...");
  await wait(50);
  console.log("Cookies are ready");
}
bake();
```

```output
Baking...
Cookies are ready
```

## In a real page

```
<button id="like">Like</button>
<script>
  let likes = 0;
  const button = document.querySelector("#like");
  button.addEventListener("click", () => {
    likes += 1;
    button.textContent = `Likes: ${likes}`;
  });
</script>
```

Save this as `like.html`, open it and click. You have made an interactive page.

## Do this next

Add a second button that sets the number back to zero.
