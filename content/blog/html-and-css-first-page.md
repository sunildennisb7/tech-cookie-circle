---
title: HTML and CSS: build your first web page today
summary: One file, no installation, and it already works on phones.
tags: programming,web,beginners
series: Programming languages
part: 4
date: 2026-12-29
---
HTML describes **what** is on the page. CSS describes **how it looks**. They are not programming languages in the strict sense, but every web developer needs them.

## A complete page

Save this as `index.html` and open it in your browser:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My first page</title>
  <style>
    body { max-width: 600px; margin: 40px auto; padding: 0 16px; font-family: system-ui; line-height: 1.6; }
    h1 { color: #4b22a8; }
    .card { padding: 16px; border: 1px solid #ccc; border-radius: 8px; }
  </style>
</head>
<body>
  <h1>Hello, I am Asha</h1>
  <div class="card">
    <p>I am learning <strong>ethical hacking</strong>.</p>
    <a href="https://www.python.org">What I study</a>
  </div>
</body>
</html>
```

## What the parts do

- `<head>` holds information about the page. The `viewport` line makes it fit phones.
- `<h1>` is the main heading. Use one per page, then `<h2>` and `<h3>` in order.
- `<p>` is a paragraph and `<a>` is a link.
- `class="card"` gives a name that CSS can use as `.card`.

## The box model

Every element is a box: **content**, then **padding** inside the border, then the **border**, then **margin** outside it. When spacing looks wrong, the cause is almost always here.

## Put things side by side

```
.row { display: flex; gap: 16px; flex-wrap: wrap; }
```

`flex-wrap` lets the items move to a new line on small screens.

## Make it work for everyone

- Give every picture an `alt` text that says what it shows.
- Make sure text stands out from its background.
- Use a real `<button>` for actions, so it works with a keyboard.

## Publish it free

Put the file in a public GitHub repository, open **Settings**, then **Pages**, and choose your branch. Your page gets a public address.
