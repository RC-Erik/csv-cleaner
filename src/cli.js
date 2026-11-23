import fs, { createReadStream, write } from "node:fs";
import { argv } from "node:process";
import { pipeline } from "node:stream/promises";

import { parse } from "csv-parse";
import { stringify } from "csv-stringify";

import cleaner from "./cleaner.js";

const args = argv;
const expectedHeaders = ['name', 'email', 'company'];

async function getRecords(path) {
    let rows = [];
    const parser = parse({
        trim:true,
        skip_empty_lines:true,
        columns:false,
    });

    await pipeline(
        createReadStream(path),
        parser,
        async (source) =>  { for await (const row of source) rows.push(row) }
    )
    return rows;
}

async function writeToFile(path, data, headers) {
    await pipeline(
        stringify(
            data,
            {
                header: true,
                columns: headers
            }
        ),
        fs.createWriteStream(path)
    );
}

try {
    // FILE PATHS
    // Input file
    if(args.length < 3) throw new Error("Input file must be specified");
    const inputPath = args[2];
    // Output path
    const outPos = args.indexOf("--out");
    if(outPos === -1 || args.length <= outPos + 1 || args[outPos + 1].slice(0, 2) == "--") throw new Error("--out must be specified");
    const outputPath = args[outPos + 1];
    // Optional report path
    const rejectedPos = args.indexOf("--rejected");
    if  (rejectedPos !== -1 && ((args.length <= rejectedPos + 1) || (args[rejectedPos + 1].slice(0, 2) == "--"))) throw new Error ("--rejected path is empty");
    const rejectedPath = (rejectedPos === -1) ? "" : args[args.indexOf("--rejected")+1];
    
    // Read input file
    console.log("Reading input file...");;
    const rawData = await getRecords(inputPath);

    // Extract headers and error if none
    const headers = rawData.splice(0, 1)[0];
    if(!headers) throw new Error("File is empty!");
    if(JSON.stringify(headers) !== JSON.stringify(expectedHeaders)) throw new Error("Headers don't match the expected format!")
       
    // Filter data
    console.log("Cleaning...");
    const {clean, rejected, statistics} = cleaner(rawData);
        
    // Write to output file
    console.log("Writing clean data to output file...");
    await writeToFile(outputPath, clean, headers);

    // Report initial success
    console.log(`\nFinished writing to output file\n\n`
        + `+ ${statistics.invalid + statistics.duplicates} Rejected (${statistics.duplicates} duplicates, ${statistics.invalid} invalid)\n`
        + `+ ${statistics.accepted} Saved\n`
        + `+ ${statistics.invalid + statistics.duplicates + statistics.accepted} total\n`
    );

    // Write rejected rows to report if specified
    if (rejectedPath !== "") {
        console.log("Writing rejected data to report file...");
        const rejectedHeaders = headers.concat(["reason"]);
        await writeToFile(rejectedPath, rejected, rejectedHeaders);
        console.log(`\nReport written at '${rejectedPath}'!\n`);
    }
} catch (err) {
    console.error(err.message);
    process.exitCode = 1;
}