---
title: Cross-site scripting (XSS): when a comment becomes code
summary: What XSS is, the three types, and how developers stop it.
tags: hacking,web,javascript
series: Ethical hacking basics
part: 7
date: 2026-12-29
---
Imagine a website shows your comment exactly as you typed it. What if your comment contains JavaScript? If the site is careless, every visitor's browser runs it.

## A careless page

```javascript
const comment = '<img src=x onerror="alert(1)">';
const page = `<p>${comment}</p>`;
console.log(page);
```

```output
<p><img src=x onerror="alert(1)"></p>
```

The browser cannot tell your code from the site's code. It tries to load the picture, fails, and runs the script. A real attacker would not show an alert. They might act as the visitor or show a fake login form.

## Three types

- **Stored:** the code is saved, for example in a comment, and runs for everyone who opens the page.
- **Reflected:** the code is in a link and comes straight back, for example on a search page.
- **DOM-based:** the page's own JavaScript puts unsafe text into the page, often with `innerHTML`.

## The fix: escape when you show it

Turn special characters into harmless text just before you put them in the page:

```javascript
const escape = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
console.log(escape('<b>hi</b>'));
```

```output
&#60;b&#62;hi&#60;/b&#62;
```

The visitor now sees the text `<b>hi</b>`, and nothing runs.

In practice, let your tools do it:

- In plain JavaScript, use `textContent`, not `innerHTML`.
- React, Vue and Angular escape text by default. Be careful with ways around that, such as `dangerouslySetInnerHTML`.
- Allow only `http` and `https` links, because `javascript:` links can run code too.

## A second layer

- A **Content Security Policy** header tells the browser which scripts may run.
- Cookies marked **HttpOnly** cannot be read by JavaScript.

Neither one replaces escaping. They limit the damage when someone forgets.

## Try it

Run your own code in a sealed practice page: [Run your script](https://sunildennisb7.github.io/tech-cookie-circle/#/lab/run-your-script).
