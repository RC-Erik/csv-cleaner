# CSV CLEANER
**A quick and dirty tool to clean up csv exports.**
* Formats messy data
* Gets rid of empty and duplicate rows
* Validates the data inside each field
* Generates a file with the cleaned up data, and an optional report with  rejected rows

## Usage
`node src/cli.js inputfile.csv --out outputfile.csv`

Add the `--rejected myreport.csv` option to generate a report with all invalid rows and the reason for their rejection

## THIS IS JUST A TEMPLATE
This code can be easily repurposed to suit any csv structure