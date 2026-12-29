---
title: SQL: ask a database anything
summary: SELECT, WHERE, JOIN and GROUP BY on a small shop you can copy.
tags: programming,sql,data
series: Programming languages
part: 12
date: 2026-12-29
---
**Good for:** almost every job in tech. Apps, reports, SAP and data science all sit on databases.

A database keeps data in **tables**. Rows are records and columns are details. You can run these examples in SQLite, which is free and needs no server.

## Make two tables

```sql
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER);

INSERT INTO customers VALUES (1, 'Asha', 'Hyderabad'), (2, 'Ravi', 'Vijayawada'), (3, 'Meena', 'Hyderabad');
INSERT INTO orders VALUES (1, 1, 250), (2, 1, 100), (3, 2, 400);
```

```output
```

## Choose rows and columns

```sql
SELECT name FROM customers WHERE city = 'Hyderabad' ORDER BY name;
```

```output
Asha
Meena
```

## Connect two tables

`orders` stores only the customer's number. A **JOIN** brings the name:

```sql
SELECT customers.name, orders.amount
FROM orders
JOIN customers ON customers.id = orders.customer_id
ORDER BY orders.amount DESC;
```

```output
Ravi|400
Asha|250
Asha|100
```

## Add things up

```sql
SELECT customers.name, COUNT(orders.id), COALESCE(SUM(orders.amount), 0)
FROM customers
LEFT JOIN orders ON orders.customer_id = customers.id
GROUP BY customers.id
ORDER BY customers.id;
```

```output
Asha|2|350
Ravi|1|400
Meena|0|0
```

A plain JOIN would hide Meena, because Meena has no orders. **LEFT JOIN** keeps everyone.

## The mistake that ruins a day

```
UPDATE customers SET city = 'Guntur';
```

There is no `WHERE`, so **every** customer changes. Before you run an UPDATE or DELETE, run a SELECT with the same WHERE and check the rows.

## Security

If a program builds SQL from what users type, attackers can change the command. Read *SQL injection explained* for the attack and the fix.

## Do this next

Write a query that shows the total amount for each city.
