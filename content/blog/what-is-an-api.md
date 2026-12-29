---
title: What is an API? Build and call one in Python
summary: Order food, get food, never enter the kitchen. Then try it in 20 lines.
tags: programming,web,python
series: Tech foundations
part: 3
date: 2026-12-29
---
An API is a set of requests that one program accepts from another. It is like a restaurant menu: you order from the list and you get a dish. You don't need to know how the kitchen works.

When a weather app shows the temperature, it probably asked a weather API.

## JSON, the common language

Most web APIs answer in JSON:

```
{ "name": "Butter cookie", "price": 20, "in_stock": true }
```

## The usual actions

- **GET** /cookies reads the list
- **POST** /cookies adds one
- **PUT** or **PATCH** /cookies/7 changes number 7
- **DELETE** /cookies/7 removes it

## A tiny API and a client

This program starts a small server, asks it a question and prints the answer. It uses only what comes with Python.

```python
import json, threading, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

class Menu(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({"name": "Butter cookie", "price": 20}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass  # keep the output clean

server = HTTPServer(("127.0.0.1", 0), Menu)
threading.Thread(target=server.serve_forever, daemon=True).start()

url = f"http://127.0.0.1:{server.server_port}/cookies/1"
with urllib.request.urlopen(url) as answer:
    cookie = json.load(answer)
print(cookie["name"], "costs", cookie["price"])
```

```output
Butter cookie costs 20
```

For real projects, use a framework such as FastAPI, Flask or Express.

## Four rules for a safe API

1. Check on **every** request who is asking and what they may see.
2. Check every value that arrives.
3. Limit how many requests one person can make.
4. Never put a secret API key in a web page or phone app. Anyone can read it there.

## Try next

Add a list with three cookies, and answer with a different one for `/cookies/1`, `/cookies/2` and `/cookies/3`. The path is in `self.path`.
