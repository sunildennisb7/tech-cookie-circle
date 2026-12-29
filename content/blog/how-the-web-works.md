---
title: What happens when you open a website?
summary: Follow one click from your browser to a server and back.
tags: web,networking,beginners
series: Tech foundations
part: 1
date: 2026-12-29
---
You type an address and press Enter. In less than a second, a lot happens.

## 1. The browser reads the address

```
https://shop.example.com/cookies?sort=price
```

- `https` says how to talk
- `shop.example.com` says which server
- `/cookies` says which page
- `?sort=price` sends extra information

## 2. DNS finds the server

The browser needs an IP address, so it asks DNS. The answer is remembered for a while to save time.

## 3. A secure connection starts

The browser connects to port 443. The server shows a **certificate**, and both sides agree on secret keys. From now on, nobody in between can read the content.

The padlock means the connection is private. It does **not** mean the site is honest. Scam sites use HTTPS too.

## 4. The browser sends a request

```
GET /cookies?sort=price HTTP/1.1
Host: shop.example.com
```

`GET` asks for something. `POST` sends something, such as a form.

## 5. The server answers

```
HTTP/1.1 200 OK
Content-Type: text/html
```

The number is the status code:

- **200** it worked
- **301** or **302** go to another address
- **403** you are not allowed
- **404** not found
- **500** the server had a problem

## 6. The browser builds the page

HTML gives the structure, CSS the look and JavaScript the behaviour. Each picture and script is another request.

## See it yourself

Press **F12** in your browser on a computer, open the **Network** tab and reload the page. Click any line to see the request and the response.

This one tab teaches developers and security testers more than any diagram. Spend ten minutes there today.
