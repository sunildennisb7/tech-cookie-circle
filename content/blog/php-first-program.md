---
title: PHP: the language behind much of the web
summary: WordPress runs on it. Learn the modern, safer way to write it.
tags: programming,php,web
series: Programming languages
part: 11
date: 2026-12-29
---
**Good for:** websites, WordPress, and simple hosting that is cheap and easy to find.

PHP runs on the server and sends finished HTML to the browser. Visitors never see the PHP code.

## First program

```php
<?php
$name = "Asha";
$marks = ["Maths" => 91, "Science" => 88];

echo "Results for $name\n";
foreach ($marks as $subject => $mark) {
    echo "$subject: $mark\n";
}
echo "Average: " . array_sum($marks) / count($marks) . "\n";
```

```output
Results for Asha
Maths: 91
Science: 88
Average: 89.5
```

Variables start with `$`, and a dot joins text.

## Functions with types

```php
<?php
declare(strict_types=1);

function price(int $boxes, float $each = 20.0): float {
    return $boxes * $each;
}
echo price(3), "\n";
```

```output
60
```

`strict_types` stops PHP from quietly turning text into numbers.

## Two habits that keep a site safe

**1. Escape what you show.** Otherwise visitors can add scripts to your page.

```php
<?php
$comment = '<script>alert(1)</script>';
echo htmlspecialchars($comment), "\n";
```

```output
&lt;script&gt;alert(1)&lt;/script&gt;
```

**2. Use prepared statements for the database.** Never join user text into SQL.

```
$q = $db->prepare('SELECT * FROM users WHERE email = ?');
$q->execute([$email]);
$user = $q->fetch();
```

For passwords, use the built-in pair:

```php
<?php
$hash = password_hash('tiger-lamp-river', PASSWORD_DEFAULT);
var_dump(password_verify('tiger-lamp-river', $hash));
```

```output
bool(true)
```

## Run it on your computer

```
php -S localhost:8000
```

This starts a small test server in the current folder. Don't use it for a real website.

## Do this next

Make a guest book: a form, a list of messages, and `htmlspecialchars` on every message you show.
