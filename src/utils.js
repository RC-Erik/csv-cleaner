import fs, { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { parse } from "csv-parse";
import { stringify } from "csv-stringify";

export async function getRecords(path) {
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

export async function writeToFile(path, data, headers) {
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