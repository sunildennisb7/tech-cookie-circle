---
title: ABAP internal tables and Open SQL
summary: Read data from the database once, then work with it in memory.
tags: sap,abap,programming,sql
series: SAP for beginners
part: 5
date: 2026-12-29
---
Most ABAP programs do three things: read data, change it and show it. An **internal table** holds the data in memory in the middle step.

## Make one

```
TYPES: BEGIN OF ty_cookie,
         name  TYPE string,
         price TYPE i,
       END OF ty_cookie.

DATA cookies TYPE STANDARD TABLE OF ty_cookie WITH EMPTY KEY.

cookies = VALUE #( ( name = 'Butter' price = 20 )
                   ( name = 'Choco'  price = 35 ) ).
```

## Loop over it

```
LOOP AT cookies INTO DATA(cookie).
  WRITE: / cookie-name, cookie-price.
ENDLOOP.
```

ABAP uses a **hyphen** to reach a field, where many languages use a dot.

## Find one row

```
READ TABLE cookies INTO DATA(found) WITH KEY name = 'Choco'.
IF sy-subrc = 0.
  WRITE: / 'Price:', found-price.
ENDIF.
```

Always check `sy-subrc`. If nothing was found, `found` does not hold what you want.

## Read from the database

`MARA` is the classic table of materials.

```
SELECT matnr, mtart
  FROM mara
  WHERE mtart = 'FERT'
  INTO TABLE @DATA(materials)
  UP TO 100 ROWS.
```

- `matnr` is the material number and `mtart` its type. `FERT` means finished product.
- The `@` marks a variable from your program.

## The mistake that makes systems slow

```
LOOP AT orders INTO DATA(order).
  SELECT SINGLE name1 FROM kna1
    WHERE kunnr = @order-kunnr
    INTO @DATA(name).
ENDLOOP.
```

With 10,000 orders, this asks the database 10,000 times. Read everything in **one** SELECT with a JOIN instead:

```
SELECT o~vbeln, c~name1
  FROM vbak AS o
  INNER JOIN kna1 AS c ON c~kunnr = o~kunnr
  INTO TABLE @DATA(result)
  UP TO 100 ROWS.
```

ABAP writes `~` between the table and the column.

## Three rules

1. Select only the columns and rows you need.
2. Never put a SELECT inside a LOOP.
3. In S/4HANA, prefer SAP's released **CDS views** over reading its tables directly. Tables can change, released views are kept stable.
