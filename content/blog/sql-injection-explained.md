---
title: SQL injection explained, with the fix
summary: See the mistake, the attack and the one-line repair in a small Python program.
tags: hacking,web,sql
series: Ethical hacking basics
part: 6
date: 2026-12-29
---
SQL injection happens when a program mixes what a user typed into a database command. The user's text stops being data and becomes part of the command.

## The mistake

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT, password TEXT)")
db.execute("INSERT INTO users VALUES ('admin', 'x7!kq')")

def login(name, password):
    query = f"SELECT name FROM users WHERE name = '{name}' AND password = '{password}'"
    return db.execute(query).fetchone()

print(login("admin", "wrong"))
print(login("admin' --", "wrong"))
```

```output
None
('admin',)
```

The second login worked with a wrong password.

## Why it worked

The database received this:

```
SELECT name FROM users WHERE name = 'admin' --' AND password = 'wrong'
```

The quote ended the name early. In SQL, `--` starts a comment, so the password check was ignored.

## The fix

Send the command and the values separately. This is called a **parameterised query** or prepared statement.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT)")
db.execute("INSERT INTO users VALUES ('admin')")

def find(name):
    return db.execute("SELECT name FROM users WHERE name = ?", (name,)).fetchone()

print(find("admin"))
print(find("admin' --"))
```

```output
('admin',)
None
```

Now the database looks for a person whose name really is `admin' --`, and there isn't one. Every popular language has this feature.

## Extra protection

- Give the app's database account only the rights it needs.
- Never show database errors to visitors. Write them to a log.
- Store passwords as slow, salted hashes, never as text.

Removing quotes from the input yourself is **not** a good fix. It is easy to miss a case, and it breaks names such as O'Brien.

## Try it

[Break the login](https://sunildennisb7.github.io/tech-cookie-circle/#/lab/break-the-login) in the Lab, then come back and explain the fix in your own words.
