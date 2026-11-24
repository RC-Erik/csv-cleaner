import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { getRecords, writeToFile } from "../src/utils.js";

function tempDir(t) {
    const dir = mkdtempSync(join(tmpdir(), "csv-cleaner-utils-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
}

function inputFile(t, content) {
    const path = join(tempDir(t), "input.csv");
    writeFileSync(path, content);
    return path;
}

test("getRecords returns the header followed by data rows in order", async (t) => {
    const path = inputFile(t, [
        "name,email,company",
        "Alice,a@example.com,Acme",
        "Bruno,b@example.com,Beta",
        ""
    ].join("\n"));

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ["Alice", "a@example.com", "Acme"],
        ["Bruno", "b@example.com", "Beta"]
    ]);
});

test("getRecords skips blank lines between records", async (t) => {
    const path = inputFile(t, "name,email,company\n\nAlice,a@example.com,Acme\n\n");

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ["Alice", "a@example.com", "Acme"]
    ]);
});

test("getRecords preserves commas, quotes, and newlines inside quoted fields", async (t) => {
    const path = inputFile(t, [
        "name,email,company",
        '"Doe, Jane",jane@example.com,"The ""Good Work"" Company"',
        'Alice,a@example.com,"Line one',
        'Line two"'
    ].join("\n"));

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ["Doe, Jane", "jane@example.com", 'The "Good Work" Company'],
        ["Alice", "a@example.com", "Line one\nLine two"]
    ]);
});

test("getRecords leaves whitespace inside quoted fields for the cleaner to trim", async (t) => {
    const path = inputFile(
        t,
        'name,email,company\n"  Alice  ","  a@example.com  ","  Acme  "\n'
    );

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ["  Alice  ", "  a@example.com  ", "  Acme  "]
    ]);
});

test("getRecords handles CRLF line endings and a UTF-8 BOM", async (t) => {
    const path = inputFile(
        t,
        "\uFEFFname,email,company\r\nAlice,a@example.com,Acme\r\n"
    );

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ["Alice", "a@example.com", "Acme"]
    ]);
});

test("getRecords returns no rows for an empty file", async (t) => {
    const path = inputFile(t, "");

    assert.deepStrictEqual(await getRecords(path), []);
});

test("getRecords returns only the header for a header-only file", async (t) => {
    const path = inputFile(t, "name,email,company\n");

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"]
    ]);
});

test("getRecords rejects when the input file does not exist", async (t) => {
    const path = join(tempDir(t), "missing.csv");

    await assert.rejects(
        () => getRecords(path),
        { code: "ENOENT" }
    );
});

test("getRecords rejects when a row has the wrong number of columns", async (t) => {
    const path = inputFile(t, "name,email,company\nAlice,a@example.com\n");

    await assert.rejects(
        () => getRecords(path),
        { code: "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH" }
    );
});

test("writeToFile writes the header even when there are no records", async (t) => {
    const path = join(tempDir(t), "clean.csv");

    await writeToFile(path, [], ["name", "email", "company", "reason"]);

    assert.equal(readFileSync(path, "utf8"), "name,email,company,reason\n");
});

test("writeToFile quotes fields containing commas, quotes, and newlines", async (t) => {
    const path = join(tempDir(t), "clean.csv");

    await writeToFile(
        path,
        [
            ["Doe, Jane", "jane@example.com", 'The "Good Work" Company'],
            ["Alice", "alice@example.com", "Line one\nLine two"]
        ],
        ["name", "email", "company"]
    );

    assert.equal(
        readFileSync(path, "utf8"),
        "name,email,company\n"
        + '"Doe, Jane",jane@example.com,"The ""Good Work"" Company"\n'
        + 'Alice,alice@example.com,"Line one\nLine two"\n'
    );
});

test("writeToFile output can be read back by getRecords", async (t) => {
    const path = join(tempDir(t), "round-trip.csv");
    const records = [
        ["Doe, Jane", "jane@example.com", 'The "Good Work" Company'],
        ["Alice", "alice@example.com", "Line one\nLine two"]
    ];

    await writeToFile(path, records, ["name", "email", "company"]);

    assert.deepStrictEqual(await getRecords(path), [
        ["name", "email", "company"],
        ...records
    ]);
});

test("writeToFile rejects when the destination directory does not exist", async (t) => {
    const path = join(tempDir(t), "missing", "clean.csv");

    await assert.rejects(
        () => writeToFile(path, [], ["name", "email", "company"]),
        { code: "ENOENT" }
    );
});