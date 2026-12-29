---
title: Docker for beginners: "it works on my machine" solved
summary: Images, containers and a first Dockerfile, explained step by step.
tags: cloud,programming,linux
series: Tech foundations
part: 5
date: 2026-12-29
---
Your program works on your laptop and fails on the server. Usually the versions or settings differ. Docker packs the program together with what it needs, so it runs the same way in both places.

## Two words to know

- An **image** is the packed recipe. It does not change.
- A **container** is a running copy of an image. You can start many from one image.

A virtual machine carries a whole operating system. A container shares the host's kernel, so it is smaller and starts faster.

## Your first containers

```
docker run hello-world
docker run -it --rm python:3.13-slim python
```

The second command gives you a Python prompt without installing Python. `--rm` deletes the container when you leave.

## Pack your own program

Create `app.py`:

```python
print("Hello from a container")
```

```output
Hello from a container
```

Create a file named `Dockerfile` beside it:

```
FROM python:3.13-slim
WORKDIR /app
COPY app.py .
USER nobody
CMD ["python", "app.py"]
```

Build it and run it:

```
docker build -t my-app .
docker run --rm my-app
```

## Commands for every day

- `docker ps` shows running containers
- `docker logs NAME` shows their output
- `docker stop NAME` stops one
- `docker run -p 8080:80 nginx` connects port 8080 on your computer to port 80 in the container

## Data disappears

When a container is deleted, the files inside it go too. Keep important data in a **volume**, for example `-v mydata:/data`.

## Safety

- Use official or well-known images.
- Don't run as root inside the container. That is why the example has `USER nobody`.
- Never copy passwords into an image. Anyone who gets the image can read them.
