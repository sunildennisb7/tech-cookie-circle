---
title: How passwords are stored, cracked and protected
summary: Hashing, salts and why length beats clever symbols, with code you can run.
tags: hacking,passwords
series: Ethical hacking basics
part: 5
date: 2026-12-29
---
A good website does not know your password. It stores a **hash**, the result of a one-way calculation.

## Hashing in Python

```python
import hashlib

for word in ["cookie", "Cookie"]:
    print(word, hashlib.sha256(word.encode()).hexdigest()[:16])
```

```output
cookie d7e83e28a04b537e
Cookie 45823eaac0c829b6
```

One changed letter gives a completely different result, and you cannot calculate backwards from the hash to the word.

## So how do attackers crack them?

They guess. A program takes a list of likely passwords, hashes each one and compares:

```python
import hashlib

stolen = hashlib.md5(b"sunshine").hexdigest()
for guess in ["123456", "password", "sunshine", "dragon"]:
    if hashlib.md5(guess.encode()).hexdigest() == stolen:
        print("Found:", guess)
```

```output
Found: sunshine
```

Tools such as John the Ripper do this very quickly, and can add endings like `123` or `@2026` by themselves.

## Two defences every developer needs

**A salt** is random text added to each password before hashing. Two people with the same password then get different hashes, and tables made in advance become useless.

**A slow hash** makes each guess expensive. MD5 and SHA-256 are built to be fast, which helps the attacker. Use Argon2id, scrypt or bcrypt for passwords. Python includes scrypt:

```python
import hashlib, os

salt = os.urandom(16)
key = hashlib.scrypt(b"tiger-lamp-river", salt=salt, n=2**14, r=8, p=1)
print(len(salt), len(key))
```

```output
16 64
```

## What you should do as a user

- **Choose length.** Four or five random words beat `P@ssw0rd1`.
- **Use a different password on every site.** When one site leaks, attackers try the same login elsewhere.
- **Let a password manager remember them.**
- **Turn on two-step verification,** starting with your email. Your email can reset everything else.

## Try it

Crack a weak hash yourself in [the Lab](https://sunildennisb7.github.io/tech-cookie-circle/#/lab/weak-password).
