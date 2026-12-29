---
title: Python modati paatham, Tinglish lo
summary: Variables, if, loop, function. Oka chinna program tho nerchukundam.
tags: tinglish,python,programming
series: Tinglish lessons
part: 2
date: 2026-12-29
---
Python chala easy ga chadavochu, anduke beginners ki manchi language.

## Variable

Variable ante oka peru unna dabba. Andulo value pedatam.

```python
peru = "Asha"
vayasu = 20
print(peru, vayasu)
```

```output
Asha 20
```

Text ki quotes kaavali, number ki avasaram ledu.

## If: decision teesukovadam

```python
marks = 72
if marks >= 50:
    print("Pass")
else:
    print("Malli try cheyandi")
```

```output
Pass
```

`if` kinda line ki **naalugu spaces** ivvali. Spaces lekapothe Python error istundi.

## Loop: malli malli cheyadam

```python
for number in range(1, 4):
    print("Round", number)
```

```output
Round 1
Round 2
Round 3
```

`range(1, 4)` ante 1, 2, 3. Chivari number 4 raadu, gurtu pettukondi.

## Function: pani ki oka peru

```python
def bill(boxes, price=20):
    return boxes * price

print(bill(3))
print(bill(2, 50))
```

```output
60
100
```

Oka saari raasi, enni saarlaina vaadochu.

## Error vaste bhayapadakandi

Error lo **chivari line** mundu chadavandi. Akkade problem enti ani untundi:

- `NameError`: peru spelling tappu
- `IndentationError`: spaces tappu
- `TypeError`: text ni number tho kaluputunnaru

## Homework

1. Mee peru ni 5 saarlu print cheyandi.
2. Oka number even aa, odd aa cheppe function raayandi. Hint: `number % 2`.
3. Mee code ni Community lo post cheyandi, andaram choosi help chestam.

Videos tho kooda nerchukovali ante [Learn](https://sunildennisb7.github.io/tech-cookie-circle/#/learn/python) lo Python path start cheyandi.
