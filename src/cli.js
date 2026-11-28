import { argv } from "node:process";
import { getRecords, writeToFile } from "./utils.js";
import cleaner, { headers as customerHeaders } from "./cleaner.js";
import productCleaner, { headers as productHeaders } from "./products.js";
import odooCleaner, { headers as odooHeaders } from "./odoo.js";

const args = argv;

// Each schema knows the columns it expects and how to clean them
const schemas = {
    customers: { headers: customerHeaders, cleaner: cleaner },
    products: { headers: productHeaders, cleaner: productCleaner },
    "odoo-orders": { headers: odooHeaders, cleaner: odooCleaner }
};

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
    // Optional schema (customers by default)
    const typePos = args.indexOf("--type");
    if (typePos !== -1 && ((args.length <= typePos + 1) || (args[typePos + 1].slice(0, 2) == "--"))) throw new Error ("--type value is empty");
    const type = (typePos === -1) ? "customers" : args[typePos + 1];
    if (!Object.hasOwn(schemas, type)) throw new Error(`Unknown --type '${type}' (expected ${Object.keys(schemas).map((name) => `'${name}'`).join(", ")})`);
    const schema = schemas[type];
    
    // Read input file
    console.log("Reading input file...");
    const rawData = await getRecords(inputPath);

    // Extract headers and error if none
    const headers = rawData.splice(0, 1)[0];
    if(!headers) throw new Error("File is empty!");
    if(JSON.stringify(headers) !== JSON.stringify(schema.headers)) throw new Error(`Headers don't match the expected format! (expected '${schema.headers}', got '${headers}' )`)
       
    // Filter data
    console.log("Cleaning...");
    const {clean, rejected, statistics} = schema.cleaner(rawData);
        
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