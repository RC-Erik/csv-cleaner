# CSV Cleaner

A small Node.js command-line tool that turns a messy CSV export into an import-ready file, plus a report explaining every row it rejected.

Built for the common case where a spreadsheet or system export has inconsistent spacing, missing fields, malformed values, and duplicate records, and the destination system refuses to import it.

Ships with three schemas: **customer lists** (default), **product catalogs** (`--type products`), and **Odoo order exports** (`--type odoo-orders`).

## What it does

- Trims leading and trailing whitespace from every field.
- Rejects rows with a missing or invalid required field.
- Removes duplicates on a key field, compared case-insensitively, keeping the first valid occurrence.
- Writes a clean file for import and an optional report listing rejected rows with a reason.
- Preserves quoted fields containing commas, quotes, and newlines.
- Normalizes prices and stock counts into the format an import expects.

## Customer lists (default)

Input — `examples/customers-messy.csv`:

```csv
name,email,company
  Ana Pérez  ,  Ana@Example.com ,"Acme, S.L."
Luis Gómez,luis@example.com,Globex
,bad@example.com,Initech
Marta Ruiz,marta@example.com,
Luis Gómez,luis@example.com,Globex
ANA PÉREZ,ana@example.com,Duplicate Corp
Pedro,pedro@@example.com,Umbrella
Sofía,sofia at example.com,Hooli
Diego,Diego@Mail.,Vandelay
Empty Row,,Stark
```

Clean output — `examples/customers-clean.csv`:

```csv
name,email,company
Ana Pérez,Ana@Example.com,"Acme, S.L."
Luis Gómez,luis@example.com,Globex
Marta Ruiz,marta@example.com,
```

Rejected report — `examples/customers-rejected.csv`:

```csv
name,email,company,reason
,bad@example.com,Initech,Missing name.
Luis Gómez,luis@example.com,Globex,Duplicate emails.
ANA PÉREZ,ana@example.com,Duplicate Corp,Duplicate emails.
Pedro,pedro@@example.com,Umbrella,Invalid email: multiple @s.
Sofía,sofia at example.com,Hooli,Invalid email: missing @.
Diego,Diego@Mail.,Vandelay,Invalid email: empty labels.
Empty Row,,Stark,Missing email.
```

## Product catalogs (`--type products`)

Input — `examples/products-messy.csv`:

```csv
sku,name,price,stock,category
  SKU-001  ,  Camiseta básica  ,12.50,34,Ropa
SKU-002,Pantalón vaquero,€39.90,12,Ropa
SKU-003,Zapatillas running,"1.299,00",7,Calzado
sku-001,Camiseta básica (repetida),12.50,34,Ropa
SKU-004,,19.99,5,Accesorios
SKU-005,Gorra,abc,10,Accesorios
SKU-006,Bufanda,15,−2,Accesorios
SKU-007,"Calcetín, pack de 3",8.95,120,
SKU-008,Chaqueta impermeable,"1 299.00",3,Abrigo
SKU-009,Botas de montaña,89.9,0,Calzado
,Guantes,9.99,15,Accesorios
SKU-010,Mochila 20L,45.00,8,Accesorios
SKU-011,Cinturón de cuero,25.00,8.5,Accesorios
SKU-012,Sudadera con capucha,"29,95",21,Ropa
SKU-013,Gafas de sol,55.00,4,Accesorios
SKU-014,Reloj deportivo,120.00,,
```

Clean output — `examples/products-clean.csv`:

```csv
sku,name,price,stock,category
SKU-001,Camiseta básica,12.50,34,Ropa
SKU-002,Pantalón vaquero,39.90,12,Ropa
SKU-003,Zapatillas running,1299.00,7,Calzado
SKU-007,"Calcetín, pack de 3",8.95,120,
SKU-008,Chaqueta impermeable,1299.00,3,Abrigo
SKU-009,Botas de montaña,89.90,0,Calzado
SKU-010,Mochila 20L,45.00,8,Accesorios
SKU-012,Sudadera con capucha,29.95,21,Ropa
SKU-013,Gafas de sol,55.00,4,Accesorios
```

Rejected report — `examples/products-rejected.csv`:

```csv
sku,name,price,stock,category,reason
sku-001,Camiseta básica (repetida),12.50,34,Ropa,Duplicate skus.
SKU-004,,19.99,5,Accesorios,Missing name.
SKU-005,Gorra,abc,10,Accesorios,Invalid price.
SKU-006,Bufanda,15,−2,Accesorios,Invalid stock.
,Guantes,9.99,15,Accesorios,Missing sku.
SKU-011,Cinturón de cuero,25.00,8.5,Accesorios,Invalid stock.
SKU-014,Reloj deportivo,120.00,,,Missing stock.
```

Terminal summary for that file:

```text
+ 7 Rejected (1 duplicates, 6 invalid)
+ 9 Saved
+ 16 total
```

## Odoo order exports (`--type odoo-orders`)

Input — `examples/odoo-orders-messy.csv`:

```csv
external_order_id,date,partner,amount
  SO-1001  ,2026-11-02,  Distribuciones Pérez  ,"1.299,00"
so-1001,2026-11-03,Distribuciones Pérez,1299.00
SO-1002,2026/11/04,Talleres Ruiz,€250.50
SO-1003,2026-02-30,Comercial Andes,120.00
SO-1004,24/11/2026,Muebles Soler,99.95
SO-1005,2026-11-05,,450.00
SO-1006,2026-11-06,Ferretería Luna,abc
SO-1007,2026-11-07,Óptica Mar,-35.00
SO-1008,2026-11-08,Panadería Gil,
SO-1009,2026-12-01,Bazar Norte,"89,95"
```

Clean output — `examples/odoo-orders-clean.csv`:

```csv
external_order_id,date,partner,amount
SO-1001,2026-11-02,Distribuciones Pérez,1299.00
SO-1002,2026-11-04,Talleres Ruiz,250.50
SO-1007,2026-11-07,Óptica Mar,-35.00
SO-1009,2026-12-01,Bazar Norte,89.95
```

Rejected report — `examples/odoo-orders-rejected.csv`:

```csv
external_order_id,date,partner,amount,reason
so-1001,2026-11-03,Distribuciones Pérez,1299.00,Duplicate order ids.
SO-1003,2026-02-30,Comercial Andes,120.00,Invalid date: not a real date.
SO-1004,24/11/2026,Muebles Soler,99.95,Invalid date: not YYYY-MM-DD.
SO-1005,2026-11-05,,450.00,Missing partner.
SO-1006,2026-11-06,Ferretería Luna,abc,Invalid amount.
SO-1008,2026-11-08,Panadería Gil,,Missing amount.
```

Terminal summary for that file:

```text
+ 6 Rejected (1 duplicates, 5 invalid)
+ 4 Saved
+ 10 total
```

This is the schema for the failure that breaks Odoo imports most often: the same external order ID appearing twice, so the import creates a duplicate order. Every rejected row carries the reason, and duplicates are reported with the row as it was written.

## Usage

```bash
npm install

# customer lists
node src/cli.js examples/customers-messy.csv --out clean.csv --rejected rejected.csv

# product catalogs
node src/cli.js examples/products-messy.csv --type products --out clean.csv --rejected rejected.csv

# Odoo order exports
node src/cli.js examples/odoo-orders-messy.csv --type odoo-orders --out clean.csv --rejected rejected.csv
```

`--rejected` is optional; without it, rejected rows are only counted in the summary. `--type` defaults to `customers`.

Run the tests:

```bash
npm test
```

## Validation rules

### Customers

| Field | Rule |
| --- | --- |
| `name` | Must not be empty |
| `email` | Must not be empty, must contain no whitespace, exactly one `@`, a non-empty local part, and a domain with at least one dot and no empty labels |
| `company` | No validation; may be empty |
| Headers | Must be exactly `name,email,company` |

### Products

| Field | Rule |
| --- | --- |
| `sku` | Must not be empty, and must be unique (compared case-insensitively) |
| `name` | Must not be empty |
| `price` | Must be readable as money; written out with two decimals |
| `stock` | Must be a whole number of units, zero or more |
| `category` | No validation; may be empty |
| Headers | Must be exactly `sku,name,price,stock,category` |

Prices may be written as `12.50`, `€39.90`, `1.299,00`, `1,299.00`, `1 299.00`, or `29,95`. How they are read:

- Currency symbols and spaces are ignored.
- With both separators, the last one is the decimal separator: `1.299,00` and `1,299.00` both become `1299.00`.
- A comma followed by one or two digits is a decimal comma: `29,95` becomes `29.95`.
- Several dots are thousands separators.
- A single dot with three digits (`1.299`) is **rejected as ambiguous** rather than guessed, and appears in the report.
- More than two decimals is rejected.

### Odoo orders

| Field | Rule |
| --- | --- |
| `external_order_id` | Must not be empty, and must be unique (compared case-insensitively) |
| `date` | Must be `YYYY-MM-DD` or `YYYY/MM/DD`, and must be a real calendar date |
| `partner` | Must not be empty |
| `amount` | Must be readable as money; may be negative for credits and refunds |
| Headers | Must be exactly `external_order_id,date,partner,amount` |

Dates are never guessed. `24/11/2026` could be day-first or month-first, so it is rejected with `Invalid date: not YYYY-MM-DD` instead of being silently read as the wrong day. `2026/11/04` is accepted and written out as `2026-11-04`.

Amounts use the same reader as product prices, with one difference: a leading minus is accepted, so `-35.00` and `−35,00` both become `-35.00`.

## Errors

The program exits with status 1 and a message when:

- No input file is given.
- `--out` is missing or has no path.
- `--rejected` is passed without a path.
- `--type` is passed without a value, or names a schema that does not exist.
- The input file is empty.
- The headers do not match the schema.
- A row has the wrong number of columns.
- A file cannot be read or written.

## Adapting it to another export

Each schema is a module that exports its `headers` and a cleaner with the same shape:

```js
// src/products.js
export const headers = ['sku', 'name', 'price', 'stock', 'category'];
export default function productCleaner(rawData) { /* ... */ }
```

To support another layout, add a module next to `src/cleaner.js`, `src/products.js` and `src/odoo.js`, then register it in the `schemas` object at the top of `src/cli.js`. Every cleaner returns `{ clean, rejected, statistics }`, and rejected rows carry their reason in the last column. `src/money.js` holds the amount reader shared by the product and order schemas.

The wiring is quick. The rules are the work: which field identifies a record, what counts as a duplicate, which ambiguities must be rejected instead of guessed, and the tests that pin those decisions down. That part is written per client, against their real file.

## Limitations

- One schema per run; columns must match exactly.
- Does not merge conflicting records; it keeps the first valid one and reports the rest.
- Products are deduplicated on `sku`, customers on `email`, orders on `external_order_id`.
- Negative amounts are accepted only in the order schema; a negative price is rejected.
- Intended for files that fit comfortably in memory.

## License

MIT
