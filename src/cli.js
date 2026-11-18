import fs from "node:fs";
import { argv } from "node:process";

import { parse } from "csv-parse";
import { generate } from "csv-generate/stream";
import { stringify } from "csv-stringify";

import cleaner from "./cleaner.js";

const args = argv;
// File paths
if(args.length < 3) throw new Error("Input file must be specified");
const inputPath = args[2];
if(args.indexOf("--out") === -1 || args.length < args.indexOf("--out")+1) throw new Error("--output must be specified");
const outputPath = args[args.indexOf('--out')+1];
const rejectedPath = (args.indexOf("--rejected") === -1 ? "" : args[args.indexOf("--rejected")+1]);

// Strings to write in output files
let cleanData = "name,email,company\n";
let rejectedData = "name,email,company,rejected\n";

// Read input file
const rawData = [];
fs.createReadStream(inputPath)
.pipe(parse({trim:true, skip_emtpy_lines:true, columns:true}))
.on("data", (row) => {
    rawData.push(row);
})
.on("end", () => {
    if (rawData.length === 0) {
        console.log("Input file has no data!");
        return;
    }

    const {clean, rejected, statistics} = cleaner(rawData);
    const cleanHeaders = Object.keys(rawData[0]);
    
    // BWrite data to output file
    stringify(
        clean,
        {
            header: true,
            columns: cleanHeaders
        }
    )
    .pipe(fs.createWriteStream(outputPath));
    
    // Check if a path was specified for the report of rejected rows, build data and write to file if so
    if(rejectedPath !== "") {
        const rejectedHeaders = cleanHeaders.concat(["reason"]);
        stringify(
            rejected,
            {
                header: true,
                columns: rejectedHeaders
            }
        )
        .pipe(fs.createWriteStream(rejectedPath));
    }

    // Short statistics summary
    console.log(`\nCleanup finished!\n\n`
        + `+ Rejected: ${statistics.invalid}\n`
        + `+ Saved: ${statistics.accepted}\n`
        + `+ Total: ${statistics.invalid + statistics.accepted}\n`
        + (rejectedPath !==  "" ? `\nA report containing rejected rows can be found at '${rejectedPath}'\n` : "")
    );
})

await fs.readFile(inputPath, (err, data) => {
    if(err) throw err;
    
});