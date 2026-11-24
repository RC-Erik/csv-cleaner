# CSV Cleaner

A small Node.js command-line tool that turns a messy CSV export into an import-ready file, plus a report explaining every row it rejected.

Built for the common case where a spreadsheet or system export has inconsistent spacing, missing fields, malformed emails, and duplicate records, and the destination system refuses to import it.

## What it does

- Trims leading and trailing whitespace from every field.
- Rejects rows with a missing name or email.
- Rejects malformed email addresses.
- Removes duplicate emails, compared case-insensitively, keeping the first valid occurrence.
- Writes a clean file for import and an optional report listing rejected rows with a reason.
- Preserves quoted fields containing commas, quotes, and newlines.

## Example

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

Terminal summary:

```text
+ 7 Rejected (2 duplicates, 5 invalid)
+ 3 Saved
+ 10 total
```

## Usage

```bash
npm install
node src/cli.js examples/customers-messy.csv --out clean.csv --rejected rejected.csv
```

`--rejected` is optional; without it, rejected rows are only counted in the summary.

Run the tests:

```bash
npm test
```

## Validation rules

| Field | Rule |
| --- | --- |
| `name` | Must not be empty |
| `email` | Must not be empty, must contain no whitespace, exactly one `@`, a non-empty local part, and a domain with at least one dot and no empty labels |
| `company` | No validation; may be empty |
| Headers | Must be exactly `name,email,company` |

Email checks are structural only. The tool does not verify that an address exists or can receive mail.

## Errors

The program exits with status 1 and a message when:

- No input file is given.
- `--out` is missing or has no path.
- `--rejected` is passed without a path.
- The input file is empty.
- The headers do not match `name,email,company`.
- A row has the wrong number of columns.
- A file cannot be read or written.

## Adapting it to another export

The column set and rules live in `src/cli.js` (`expectedHeaders`) and `src/cleaner.js`. Any other CSV shape with the same structure (one row per record, fixed columns) can be supported by changing those two places and updating the tests.

## Limitations

- Assumes one fixed column layout per run.
- Does not merge conflicting records; it keeps the first valid one and reports the rest.
- Does not deduplicate on any field other than `email`.
- Intended for files that fit comfortably in memory.

## License

MIT
