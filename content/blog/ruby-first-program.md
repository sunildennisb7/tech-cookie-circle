---
title: Ruby: code that reads like a sentence
summary: A friendly language for web apps, and the one Metasploit is written in.
tags: programming,ruby,web
series: Programming languages
part: 14
date: 2026-12-29
---
**Good for:** web apps with Ruby on Rails, scripts, and security tools. The Metasploit Framework is written mostly in Ruby.

## First program

```ruby
name = "Meena"
3.times { |i| puts "#{i + 1}. Hello #{name}" }
```

```output
1. Hello Meena
2. Hello Meena
3. Hello Meena
```

Even a number is an object with methods, so `3.times` works. The part in braces is a **block**, a piece of code you hand to a method.

## Working with lists

```ruby
prices = { "Butter" => 20, "Choco" => 35, "Oat" => 25 }

cheap = prices.select { |_, price| price < 30 }
puts cheap.keys.join(", ")
puts prices.values.sum
puts prices.max_by { |_, price| price }.first
```

```output
Butter, Oat
80
Choco
```

## A class

```ruby
class Account
  attr_reader :balance

  def initialize(owner)
    @owner = owner
    @balance = 0
  end

  def deposit(amount)
    raise ArgumentError, "Amount must be positive" unless amount.positive?
    @balance += amount
  end

  def to_s = "#{@owner} has #{@balance}"
end

account = Account.new("Asha")
account.deposit(500)
puts account
begin
  account.deposit(-5)
rescue ArgumentError => e
  puts "Refused: #{e.message}"
end
```

```output
Asha has 500
Refused: Amount must be positive
```

`@balance` belongs to one object. `attr_reader` lets others read it but not change it.

## Should you learn it?

Learn Ruby if you want to work with Rails, or to read and write Metasploit modules. If you only want one scripting language for security, Python has more learning material.

## Try it

Type `irb` in a terminal after you install Ruby. You can test one line at a time and see each result.
