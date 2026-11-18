# CSV CLEANER
**A quick and dirty tool to clean up csv exports.**
* Formats messy data
* Gets rid of empty and duplicate rows
* Validates the data inside each field
* Generates a file with the cleaned up data, and an optional report with  rejected rows

## Usage
Install with `npm install`

Run the cli tool with `node src/cli.js inputfile.csv --out outputfile.csv`

Add the `--rejected myreport.csv` option to generate a report with all invalid rows and the reason for their rejection

## Validation
* `name` and `email` fields cannot be empty
* The `email` field cannot have duplicate values across rows
* A valid `email` is a string containing no whitespace characters, a single @, and at least one label on the domain (a dot `.` followed by a nonempty string)

**Rows that do not fulfill these conditions will be purged in the clean output.** If the --rejected option was included, they will appear in the report.

**In addition to these rules, all fields will be trimmed of trailing whitespaces.**

## THIS IS JUST A TEMPLATE
This code can be easily repurposed to suit any csv structure