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
if(args.indexOf("--out") === -1 || args.length <= args.indexOf("--out")+1 || args[args.indexOf("--out")+1].slice(0, 2) == "--") throw new Error("--out must be specified");
const outputPath = args[args.indexOf('--out')+1];
const rejectedPath = ((args.indexOf("--rejected") === -1 || args.length <= args.indexOf("--rejected")+1 || args[args.indexOf("--rejected")+1].slice(0, 2) == "--") ? "" : args[args.indexOf("--rejected")+1]);

// Strings to write in output files
let cleanData = "name,email,company\n";
let rejectedData = "name,email,company,rejected\n";

// Read input file
const rawData = [];
fs.createReadStream(inputPath)
.on('error', (err) => {
    console.log(err)
})
.pipe(parse(
    {
        trim:true,
        skip_empty_lines:true,
        columns:false,
    }
))
.on("data", (data) => {
    rawData.push(data);
})
.on("end", () => {
    // Extract headers and error if none
    const headers = rawData.splice(0, 1)[0];
    if(!headers) throw new Error("File is empty!");

    // Filter data
    const {clean, rejected, statistics} = cleaner(rawData);

    // BWrite data to output file
    stringify(
        clean,
        {
            header: true,
            columns: headers
        }
    )
    .pipe(fs.createWriteStream(outputPath))
    .on('error', (err) => { console.log(err) })
    .on('finish', () => {
        // Check if a path was specified for the report of rejected rows, build data and write to file if so
        if(rejectedPath !== "") {
            const rejectedHeaders = headers.concat(["reason"]);
            stringify(
                rejected,
                {
                    header: true,
                    columns: rejectedHeaders
                }
            )
            .pipe(fs.createWriteStream(rejectedPath))
            .on('error', (err) => { console.log(err) })
            .on('finish', () => {
                // Short statistics summary
                console.log(`\nCleanup finished!\n\n`
                    + `+ Rejected: ${statistics.invalid}\n`
                    + `+ Saved: ${statistics.accepted}\n`
                    + `+ Total: ${statistics.invalid + statistics.accepted}\n`
                    + (rejectedPath !==  "" ? `\nA report containing rejected rows can be found at '${rejectedPath}'\n` : "")
                );
            })
        }
    })
})
.on("error", (err) => {
    console.log(err);
})