---
title: C++: speed with modern comforts
summary: Vectors, classes and smart pointers, the way C++ is written today.
tags: programming,cpp
series: Programming languages
part: 8
date: 2026-12-29
---
**Good for:** games, browsers, trading systems, robotics and competitive programming.

C++ grew out of C and adds classes, safer containers and a large library. Many old tutorials teach an old style. Start with the modern one.

## Vectors, not raw arrays

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {40, 95, 70};
    scores.push_back(85);
    std::sort(scores.begin(), scores.end());
    for (int s : scores) {
        std::cout << s << " ";
    }
    std::cout << "\nBest: " << scores.back() << "\n";
}
```

```output
40 70 85 95 
Best: 95
```

A vector grows by itself and frees its own memory.

## Count words with a map

```cpp
#include <iostream>
#include <map>
#include <sstream>
#include <string>

int main() {
    std::istringstream text("red blue red green red");
    std::map<std::string, int> count;
    std::string word;
    while (text >> word) {
        count[word]++;
    }
    for (const auto& [name, n] : count) {
        std::cout << name << " " << n << "\n";
    }
}
```

```output
blue 1
green 1
red 3
```

`const auto&` means "work out the type, don't copy it, and don't let me change it".

## Memory that cleans up after itself

```cpp
#include <iostream>
#include <memory>

struct Robot {
    ~Robot() { std::cout << "Robot removed\n"; }
    void greet() const { std::cout << "Hello\n"; }
};

int main() {
    auto r = std::make_unique<Robot>();
    r->greet();
}
```

```output
Hello
Robot removed
```

`unique_ptr` deletes the object when it is no longer needed. In modern C++ you rarely write `new` or `delete` yourself.

## Build it

```
g++ -std=c++20 -Wall -Wextra main.cpp -o main
./main
```

## Watch out

`scores[10]` on a small vector is not checked, and the result is undefined. `scores.at(10)` reports an error instead. Use `at` while you are learning.
