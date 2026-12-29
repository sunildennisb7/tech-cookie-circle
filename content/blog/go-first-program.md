---
title: Go: small language, big servers
summary: Why cloud tools love Go, with a first taste of doing many things at once.
tags: programming,go,cloud
series: Programming languages
part: 9
date: 2026-12-29
---
**Good for:** web servers, command-line tools and cloud software. Docker and Kubernetes are written in Go.

Go has few features on purpose. You can learn most of the language in a weekend.

## First program

```go
package main

import "fmt"

func main() {
	langs := []string{"Go", "Python"}
	langs = append(langs, "Rust")
	for i, name := range langs {
		fmt.Println(i+1, name)
	}
}
```

```output
1 Go
2 Python
3 Rust
```

`:=` creates a variable and works out its type. An unused variable or import is an error, which keeps code tidy.

## Errors are normal values

```go
package main

import (
	"errors"
	"fmt"
)

func divide(a, b int) (int, error) {
	if b == 0 {
		return 0, errors.New("cannot divide by zero")
	}
	return a / b, nil
}

func main() {
	if _, err := divide(10, 0); err != nil {
		fmt.Println("Problem:", err)
	}
	n, _ := divide(10, 2)
	fmt.Println(n)
}
```

```output
Problem: cannot divide by zero
5
```

You see `if err != nil` everywhere in Go. It makes you think about failure at each step.

## Many things at once

Put `go` in front of a function call and it runs in the background as a **goroutine**. A **channel** carries the results back.

```go
package main

import "fmt"

func square(n int, out chan<- int) {
	out <- n * n
}

func main() {
	out := make(chan int)
	for i := 1; i <= 4; i++ {
		go square(i, out)
	}
	sum := 0
	for i := 1; i <= 4; i++ {
		sum += <-out
	}
	fmt.Println("Sum of squares:", sum)
}
```

```output
Sum of squares: 30
```

## Run and build

```
go run main.go
go build main.go
```

The second command makes one file that you can copy to a similar computer and run, without installing Go there.

## Do this next

Write a tool that takes a list of your own websites and checks whether each one answers. Use one goroutine for each site.
