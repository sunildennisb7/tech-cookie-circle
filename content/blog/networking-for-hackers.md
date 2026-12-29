---
title: Networking you need before you hack anything
summary: IP addresses, ports, DNS and TCP, explained with everyday examples.
tags: hacking,networking,beginners
series: Ethical hacking basics
part: 3
date: 2026-12-29
---
Almost every attack travels over a network. If you understand how computers talk, the tools start to make sense.

## IP address: the building

An IP address identifies a device on a network, like a street address.

- **Private addresses** work only inside your home or office. They start with `10.`, `192.168.` or `172.16.` up to `172.31.`
- **Public addresses** can be reached over the internet.
- `127.0.0.1` always means *this computer*.

## Port: the door

One computer runs many services, and each one listens on a numbered port from 0 to 65535. These are worth memorising:

- **22** SSH, remote terminal
- **25** SMTP, sending mail
- **53** DNS, names to addresses
- **80** HTTP, websites without encryption
- **443** HTTPS, websites with encryption
- **445** SMB, Windows file sharing
- **3306** MySQL database
- **3389** RDP, Windows remote desktop

These are only the usual numbers. An owner can run any service on any port.

## DNS: the phone book

People remember names and computers need numbers. DNS turns `example.com` into an IP address. You can ask it yourself:

```
nslookup example.com
```

## TCP and UDP

**TCP** checks that everything arrives, in order. It starts with a three-step handshake:

1. Your computer sends **SYN**: "Can we talk?"
2. The server replies **SYN-ACK**: "Yes, can you hear me?"
3. Your computer sends **ACK**: "Yes."

**UDP** just sends, without checking. It suits video calls and DNS, where speed matters more.

Port scanners use this handshake. If a port answers with SYN-ACK, it is open. If it answers with RST, it is closed. If nothing comes back, a firewall is probably dropping the message.

## Practise on your own computer

```
ip addr
ss -tln
```

On Linux, the first command shows your addresses. The second lists the TCP ports your computer is listening on. For each one, ask: do I know what this is, and do I need it?
