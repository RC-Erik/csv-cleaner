import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cliPath = fileURLToPath(new URL("../src/cli.js", import.meta.url));

function runCli(args) {
    return spawnSync(process.execPath, [cliPath, ...args], { encoding: "utf8" });
}

function tempDir(t) {
    const dir = mkdtempSync(join(tmpdir(), "csv-cleaner-cli-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
}

function inputFile(t, content, name = "input.csv") {
    const path = join(tempDir(t), name);
    writeFileSync(path, content);
    return path;
}

test("writes clean data and a rejected report for a valid file", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /\+ 0 Rejected \(0 duplicates, 0 invalid\)/);
    assert.match(result.stdout, /\+ 1 Saved/);
    assert.match(result.stdout, /\+ 1 total/);
    assert.match(result.stdout, /Report written at/);
    assert.equal(readFileSync(clean, "utf8"), "name,email,company\nAlice,a@example.com,Acme\n");
    assert.equal(readFileSync(rejected, "utf8"), "name,email,company,reason\n");
});

test("prints the summary and writes the clean file without --rejected", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /\+ 1 Saved/);
    assert.doesNotMatch(result.stdout, /Report written at/);
    assert.equal(readFileSync(clean, "utf8"), "name,email,company\nAlice,a@example.com,Acme\n");
    assert.equal(existsSync(rejected), false);
});

test("reports duplicates and invalid rows with reasons and correct totals", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, [
        "name,email,company",
        "Alice,A@example.com,Acme",
        "Other,a@example.com,Other",
        ",,None"
    ].join("\n"));
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.match(result.stdout, /\+ 2 Rejected \(1 duplicates, 1 invalid\)/);
    assert.match(result.stdout, /\+ 1 Saved/);
    assert.match(result.stdout, /\+ 3 total/);
    assert.equal(readFileSync(clean, "utf8"), "name,email,company\nAlice,A@example.com,Acme\n");
    assert.equal(
        readFileSync(rejected, "utf8"),
        "name,email,company,reason\n"
        + "Other,a@example.com,Other,Duplicate emails.\n"
        + ",,None,Missing name. Missing email.\n"
    );
});

test("trims quoted fields and preserves embedded commas and quotes", (t) => {
    const dir = tempDir(t);
    const input = inputFile(
        t,
        'name,email,company\n"  Doe, Jane  ","  Jane@mail.example.com  ","  The ""Good Work"" Company, Ltd.  "\n'
    );
    const clean = join(dir, "clean.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 0);
    assert.equal(
        readFileSync(clean, "utf8"),
        'name,email,company\n"Doe, Jane",Jane@mail.example.com,"The ""Good Work"" Company, Ltd."\n'
    );
});

test("rejects emails containing internal whitespace", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\nAlice,a\tb@example.com,Acme\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.equal(readFileSync(clean, "utf8"), "name,email,company\n");
    assert.equal(
        readFileSync(rejected, "utf8"),
        "name,email,company,reason\n"
        + "Alice,a\tb@example.com,Acme,Invalid email: mail has whitespaces.\n"
    );
});

test("writes header-only outputs for a header-only input", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.match(result.stdout, /\+ 0 Rejected \(0 duplicates, 0 invalid\)/);
    assert.match(result.stdout, /\+ 0 Saved/);
    assert.match(result.stdout, /\+ 0 total/);
    assert.equal(readFileSync(clean, "utf8"), "name,email,company\n");
    assert.equal(readFileSync(rejected, "utf8"), "name,email,company,reason\n");
});

test("fails without writing output when headers do not match", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "email,name,company\na@example.com,Alice,Acme\n");
    const clean = join(dir, "clean.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 1);
    assert.match(
        result.stderr,
        /Headers don't match the expected format! \(expected 'name,email,company', got 'email,name,company' \)/
    );
    assert.equal(existsSync(clean), false);
});

test("fails with a clear error for an empty input file", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "");
    const clean = join(dir, "clean.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /File is empty!/);
    assert.equal(existsSync(clean), false);
});

test("fails when the input file does not exist", (t) => {
    const dir = tempDir(t);
    const input = join(dir, "missing.csv");
    const clean = join(dir, "clean.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /ENOENT/);
    assert.equal(existsSync(clean), false);
});

test("fails when the output directory does not exist", (t) => {
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");
    const clean = join(tempDir(t), "missing", "clean.csv");

    const result = runCli([input, "--out", clean]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /ENOENT/);
    assert.equal(existsSync(clean), false);
});

test("fails when --out has no path", (t) => {
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");

    const result = runCli([input, "--out"]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /--out must be specified/);
});

test("fails when --rejected has no path", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");
    const clean = join(dir, "clean.csv");

    const result = runCli([input, "--out", clean, "--rejected"]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /--rejected path is empty/);
    assert.equal(existsSync(clean), false);
});

test("fails when no input file is given", () => {
    const result = runCli([]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /Input file must be specified/);
});
test("cleans a product catalog with --type products", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "sku,name,price,stock,category\nSKU-1, Camiseta ,\"29,95\", 7 ,Ropa\nsku-1,Camiseta repetida,29.95,7,Ropa\nSKU-2,Gorra,abc,8,Accesorios\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--type", "products", "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /\+ 2 Rejected \(1 duplicates, 1 invalid\)/);
    assert.match(result.stdout, /\+ 1 Saved/);
    assert.equal(
        readFileSync(clean, "utf8"),
        "sku,name,price,stock,category\nSKU-1,Camiseta,29.95,7,Ropa\n"
    );
    assert.equal(
        readFileSync(rejected, "utf8"),
        "sku,name,price,stock,category,reason\nsku-1,Camiseta repetida,29.95,7,Ropa,Duplicate skus.\nSKU-2,Gorra,abc,8,Accesorios,Invalid price.\n"
    );
});

test("fails when --type has no value", (t) => {
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");

    const result = runCli([input, "--type", "--out", "clean.csv"]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /--type value is empty/);
});

test("fails with a clear error for an unknown --type", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "name,email,company\nAlice,a@example.com,Acme\n");

    const result = runCli([input, "--type", "invoices", "--out", join(dir, "clean.csv")]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown --type 'invoices'/);
});

test("still expects the customer columns by default", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "sku,name,price,stock,category\nSKU-1,Camiseta,12.50,7,Ropa\n");

    const result = runCli([input, "--out", join(dir, "clean.csv")]);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /Headers don't match the expected format/);
});

test("cleans an Odoo order export with --type odoo-orders", (t) => {
    const dir = tempDir(t);
    const input = inputFile(t, "external_order_id,date,partner,amount\n SO-1 ,2026/11/04, Distribuciones Pérez ,\"1.299,00\"\nso-1,2026-11-05,Pérez,10.00\nSO-2,24/11/2026,Pérez,10.00\n");
    const clean = join(dir, "clean.csv");
    const rejected = join(dir, "rejected.csv");

    const result = runCli([input, "--type", "odoo-orders", "--out", clean, "--rejected", rejected]);

    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /\+ 2 Rejected \(1 duplicates, 1 invalid\)/);
    assert.match(result.stdout, /\+ 1 Saved/);
    assert.equal(
        readFileSync(clean, "utf8"),
        "external_order_id,date,partner,amount\nSO-1,2026-11-04,Distribuciones Pérez,1299.00\n"
    );
    assert.equal(
        readFileSync(rejected, "utf8"),
        "external_order_id,date,partner,amount,reason\nso-1,2026-11-05,Pérez,10.00,Duplicate order ids.\nSO-2,24/11/2026,Pérez,10.00,Invalid date: not YYYY-MM-DD.\n"
    );
});
