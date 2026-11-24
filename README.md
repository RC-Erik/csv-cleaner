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

## Formatting and validation
* **Rows that do not fulfill these conditions will be purged in the clean output.** If the --rejected option was included, they will appear in the report.
    - `name` and `email` fields cannot be empty
    - The `email` field cannot have duplicate values across rows
    - A valid `email` is a string containing no whitespace characters, a single @, and at least one label on the domain (a dot `.` followed by a nonempty string)
* **Column headers must match the format `[ name, email, company ]`**. Otherwise the program exits with an invalid headers format error
* **All fields will be trimmed of leading and trailing whitespaces**

## Errors

**The program will exit with an error in the following circumstances:**
* The input filepath is not specified
* The output filepath is not specified
* The `--rejected` flag is called but no path is provided
* The input file is empty
* The csv headers do not match the required format

Aditional errors may be caused by reading and/or writing files. Errors will be logged to `console.error()`

## THIS IS JUST A TEMPLATE
This code can be easily repurposed to suit any csv structure

---

`cli.test.js` and `utils.test.js` were generated with AI because I hate testing. All runner code was handcoded for fun.