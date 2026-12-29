---
title: AI and machine learning: a clear first look
summary: What the words mean, how a model learns, and a tiny one you can read.
tags: ai,python,beginners
series: Tech foundations
part: 6
date: 2026-12-29
---
## Three words people mix up

- **Artificial intelligence (AI)** is the whole field: computers doing tasks that seem to need intelligence.
- **Machine learning (ML)** is a part of AI. The computer finds rules from examples.
- **Deep learning** is a part of ML that uses large neural networks. Chatbots and image tools are built on it.

## Normal programs and learning programs

In a normal program, you write the rule. In machine learning, you give examples and the computer works out the rule.

## A model you can read

A cookie shop charges a fixed delivery fee plus a price per box. We only know some past bills. Can the program find the rule?

```python
boxes = [1, 2, 3, 4]
bills = [70, 90, 110, 130]

price, fee = 0.0, 0.0
for step in range(5000):
    for x, y in zip(boxes, bills):
        error = (price * x + fee) - y
        price -= 0.01 * error * x   # move a little towards less error
        fee -= 0.01 * error

print("Price per box:", round(price))
print("Delivery fee:", round(fee))
print("Bill for 10 boxes:", round(price * 10 + fee))
```

```output
Price per box: 20
Delivery fee: 50
Bill for 10 boxes: 250
```

It started knowing nothing. It guessed, measured its error and adjusted, thousands of times. Large models follow the same idea with billions of numbers instead of two.

## Where it goes wrong

- **Bad data gives bad answers.** A model repeats the mistakes and prejudices in its examples.
- **Overfitting:** it memorises the examples and fails on new ones. That is why we test with data it has never seen.
- **Confident mistakes:** chatbots can state false things smoothly. Check important facts.

## A learning order

1. Python
2. Working with data, using pandas
3. Averages, probability and simple graphs
4. scikit-learn for classic models
5. Neural networks, using PyTorch

Don't paste passwords, customer data or company code into public AI tools unless your organisation allows it.
