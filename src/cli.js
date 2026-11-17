import fs from "node:fs";
import cleaner from "./cleaner.js";
import { argv } from "node:process";

const args = argv;

// File paths
const inputPath = args[2];
const outputPath = args[args.indexOf('--out')+1];
const rejectedPath = (args.indexOf("--rejected") === -1 ? "" : args[args.indexOf("--rejected")+1]);

// Strings to write in output files
let cleanData = "name,email,company\n";
let rejectedData = "name,email,company,rejected\n";

try {

    // Read input file
    await fs.readFile(inputPath, (err, data) => {
        if(err) throw err;
        const [clean, rejected, statistics] = cleaner(data.toString());
        
        // Build data for clean output and write to file
        clean.forEach(record => {
            cleanData += `${record[0]},${record[1]},${record[2]}\n`;
        });
        fs.writeFile(outputPath, cleanData, 'utf8', (err) => {
            if(err) console.log(err);
        });
        
        // Check if a path was specified for the report of rejected rows, build data and write to file if so
        if(rejectedPath !== "") {
            rejected.forEach(record => {
                rejectedData += `${record[0]},${record[1]},${record[2]},${record[3]}\n`;
            });
            fs.writeFile(rejectedPath, rejectedData, 'utf8', (err) => {
                if(err) console.log(err);
            });
        }

        // Short statistics summary
        console.log(`\nCleanup finished!\n\n`
            + `+ Empty rows: ${statistics.empty}\n`
            + `+ Duplicates: ${statistics.duplicate}\n`
            + `+ Rejected: ${statistics.rejected}\n`
            + `+ Saved: ${statistics.accepted}\n`
            + `+ Total: ${statistics.total}\n`
            + (rejectedPath !==  "" ? `\nA report containing rejected rows can be found at '${rejectedPath}'\n` : "")
        );
    });
    
} catch(err) {
    console.log(err);
}
