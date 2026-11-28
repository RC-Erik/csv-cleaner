import test from "node:test";
import assert from "node:assert";
import odooCleaner from "../src/odoo.js";

test('odooCleaner rejects empty order id, date, partner and amount', () => {
    const placeholder = odooCleaner([
        ["SO-1", "2026-11-02", "Pérez", "100.00"],
        ["", "2026-11-02", "Pérez", "100.00"],
        ["SO-2", "", "Pérez", "100.00"],
        ["SO-3", "2026-11-02", "", "100.00"],
        ["SO-4", "2026-11-02", "Pérez", ""]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["SO-1", "2026-11-02", "Pérez", "100.00"]
            ],
            rejected: [
                ["", "2026-11-02", "Pérez", "100.00", "Missing order id."],
                ["SO-2", "", "Pérez", "100.00", "Missing date."],
                ["SO-3", "2026-11-02", "", "100.00", "Missing partner."],
                ["SO-4", "2026-11-02", "Pérez", "", "Missing amount."]
            ],
            statistics: {
                accepted: 1,
                invalid: 4,
                duplicates: 0
            }
        }
    );
});

test('odooCleaner only accepts dates written as YYYY-MM-DD', () => {
    const placeholder = odooCleaner([
        ["SO-1", "2026-11-02", "Pérez", "100.00"],
        ["SO-2", "2026/11/04", "Pérez", "100.00"],
        ["SO-3", "2026-02-30", "Pérez", "100.00"],
        ["SO-4", "24/11/2026", "Pérez", "100.00"],
        ["SO-5", "2026-13-01", "Pérez", "100.00"],
        ["SO-6", "2026-1-2", "Pérez", "100.00"],
        ["SO-7", "20261102", "Pérez", "100.00"]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["SO-1", "2026-11-02", "Pérez", "100.00"],
            ["SO-2", "2026-11-04", "Pérez", "100.00"]
        ]
    );
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["SO-3", "2026-02-30", "Pérez", "100.00", "Invalid date: not a real date."],
            ["SO-4", "24/11/2026", "Pérez", "100.00", "Invalid date: not YYYY-MM-DD."],
            ["SO-5", "2026-13-01", "Pérez", "100.00", "Invalid date: not a real date."],
            ["SO-6", "2026-1-2", "Pérez", "100.00", "Invalid date: not YYYY-MM-DD."],
            ["SO-7", "20261102", "Pérez", "100.00", "Invalid date: not YYYY-MM-DD."]
        ]
    );
    assert.deepStrictEqual(
        placeholder.statistics,
        { accepted: 2, invalid: 5, duplicates: 0 }
    );
});

test('odooCleaner reads amounts, including negative ones', () => {
    const placeholder = odooCleaner([
        ["SO-1", "2026-11-02", "Pérez", "1.299,00"],
        ["SO-2", "2026-11-02", "Pérez", "€250.50"],
        ["SO-3", "2026-11-02", "Pérez", "89,95"],
        ["SO-4", "2026-11-02", "Pérez", "-35.00"],
        ["SO-5", "2026-11-02", "Pérez", "\u221235,00"],
        ["SO-6", "2026-11-02", "Pérez", "abc"]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["SO-1", "2026-11-02", "Pérez", "1299.00"],
            ["SO-2", "2026-11-02", "Pérez", "250.50"],
            ["SO-3", "2026-11-02", "Pérez", "89.95"],
            ["SO-4", "2026-11-02", "Pérez", "-35.00"],
            ["SO-5", "2026-11-02", "Pérez", "-35.00"]
        ]
    );
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["SO-6", "2026-11-02", "Pérez", "abc", "Invalid amount."]
        ]
    );
    assert.deepStrictEqual(
        placeholder.statistics,
        { accepted: 5, invalid: 1, duplicates: 0 }
    );
});

test('odooCleaner removes duplicate order ids', () => {
    const placeholder = odooCleaner([
        ["SO-1", "2026-11-02", "Pérez", "100.00"],
        ["so-1", "2026-11-03", "Pérez", "100.00"],
        ["SO-2", "2026-11-02", "Ruiz", "200.00"],
        ["SO-2", "2026-11-02", "Ruiz", "200.00"]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["SO-1", "2026-11-02", "Pérez", "100.00"],
                ["SO-2", "2026-11-02", "Ruiz", "200.00"]
            ],
            rejected: [
                ["so-1", "2026-11-03", "Pérez", "100.00", "Duplicate order ids."],
                ["SO-2", "2026-11-02", "Ruiz", "200.00", "Duplicate order ids."]
            ],
            statistics: {
                accepted: 2,
                invalid: 0,
                duplicates: 2
            }
        }
    );
});

test('odooCleaner writes dates and amounts in the import format', () => {
    const placeholder = odooCleaner([
        ["  SO-1  ", "2026/11/04", "  Distribuciones Pérez  ", "1 299.00"]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["SO-1", "2026-11-04", "Distribuciones Pérez", "1299.00"]
        ]
    );
});

test('odooCleaner reports every problem in a row', () => {
    const placeholder = odooCleaner([
        ["", "24/11/2026", "", "abc"]
    ]);
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["", "24/11/2026", "", "abc", "Missing order id. Invalid date: not YYYY-MM-DD. Missing partner. Invalid amount."]
        ]
    );
});
