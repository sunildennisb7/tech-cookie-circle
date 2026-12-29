---
title: SSH the right way: keys, not passwords
summary: Log in to servers safely, and close the doors attackers try first.
tags: linux,networking,security
series: Linux skills
part: 3
date: 2026-12-29
---
SSH gives you a terminal on another computer through an encrypted connection. Any server on the internet receives automatic password guesses, often within hours. Keys make those guesses useless.

## How keys work

You create a pair:

- the **private key** stays on your computer and is never shared
- the **public key** goes on the server

The server checks that you hold the private key, but the key itself is never sent.

## 1. Create a key

```
ssh-keygen -t ed25519
```

Accept the suggested file name and choose a passphrase. It protects the key if your laptop is stolen.

## 2. Put the public key on the server

```
ssh-copy-id asha@203.0.113.10
```

## 3. Log in

```
ssh asha@203.0.113.10
```

The first time, SSH shows the server's fingerprint. Compare it with the one your provider shows. If SSH later warns that the host key has **changed**, stop and find out why.

## 4. Turn passwords off

First open a **second** terminal and check that key login works. Keep the first one open, so you can't lock yourself out. Then set these lines in `/etc/ssh/sshd_config`:

```
PasswordAuthentication no
PermitRootLogin no
```

Check the file, then reload:

```
sudo sshd -t
sudo systemctl reload ssh
```

On some systems the service is called `sshd`. Files in `/etc/ssh/sshd_config.d/` can override these lines, so look there too.

## 5. Make it comfortable

In `~/.ssh/config` on your own computer:

```
Host shop
  HostName 203.0.113.10
  User asha
```

Now `ssh shop` is enough, and copying a file is `scp notes.txt shop:`.

## More protection

- Allow port 22 only from your own address, if you can.
- Keep the server updated.
- Remove the keys of people who have left.
- Tools such as fail2ban block addresses that keep failing.

Changing the port reduces noise in the logs. It is not real protection by itself.
