import test from "node:test";
import assert from "node:assert";
import productCleaner from "../src/products.js";

test('productCleaner rejects empty sku, name, price and stock', () => {
    const placeholder = productCleaner([
        ["SKU-1", "Camiseta", "12.50", "34", "Ropa"],
        ["", "Camiseta", "12.50", "34", "Ropa"],
        ["SKU-2", "", "12.50", "34", "Ropa"],
        ["SKU-3", "Gorra", "", "34", "Accesorios"],
        ["SKU-4", "Bufanda", "12.50", "", "Accesorios"],
        ["SKU-5", "Guantes", "9.99", "15", "Accesorios"]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["SKU-1", "Camiseta", "12.50", "34", "Ropa"],
                ["SKU-5", "Guantes", "9.99", "15", "Accesorios"]
            ],
            rejected: [
                ["", "Camiseta", "12.50", "34", "Ropa", "Missing sku."],
                ["SKU-2", "", "12.50", "34", "Ropa", "Missing name."],
                ["SKU-3", "Gorra", "", "34", "Accesorios", "Missing price."],
                ["SKU-4", "Bufanda", "12.50", "", "Accesorios", "Missing stock."]
            ],
            statistics: {
                accepted: 2,
                invalid: 4,
                duplicates: 0
            }
        }
    );
});

test('productCleaner reads prices written in different ways', () => {
    const placeholder = productCleaner([
        ["A", "Producto", "12.50", "1", ""],
        ["B", "Producto", "€39.90", "1", ""],
        ["C", "Producto", "1.299,00", "1", ""],
        ["D", "Producto", "1 299.00", "1", ""],
        ["E", "Producto", "29,95", "1", ""],
        ["F", "Producto", "1,299.00", "1", ""],
        ["G", "Producto", "abc", "1", ""],
        ["H", "Producto", "12.505", "1", ""],
        ["I", "Producto", "1.299", "1", ""],
        ["J", "Producto", "-5", "1", ""]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["A", "Producto", "12.50", "1", ""],
            ["B", "Producto", "39.90", "1", ""],
            ["C", "Producto", "1299.00", "1", ""],
            ["D", "Producto", "1299.00", "1", ""],
            ["E", "Producto", "29.95", "1", ""],
            ["F", "Producto", "1299.00", "1", ""]
        ]
    );
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["G", "Producto", "abc", "1", "", "Invalid price."],
            ["H", "Producto", "12.505", "1", "", "Invalid price."],
            ["I", "Producto", "1.299", "1", "", "Invalid price."],
            ["J", "Producto", "-5", "1", "", "Invalid price."]
        ]
    );
    assert.deepStrictEqual(
        placeholder.statistics,
        { accepted: 6, invalid: 4, duplicates: 0 }
    );
});

test('productCleaner rejects stock that is not a whole, non negative number', () => {
    const placeholder = productCleaner([
        ["A", "Producto", "10.00", "0", ""],
        ["B", "Producto", "10.00", "34", ""],
        ["C", "Producto", "10.00", "-2", ""],
        ["D", "Producto", "10.00", "8.5", ""],
        ["E", "Producto", "10.00", "abc", ""],
        ["F", "Producto", "10.00", "\u22122", ""]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["A", "Producto", "10.00", "0", ""],
            ["B", "Producto", "10.00", "34", ""]
        ]
    );
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["C", "Producto", "10.00", "-2", "", "Invalid stock."],
            ["D", "Producto", "10.00", "8.5", "", "Invalid stock."],
            ["E", "Producto", "10.00", "abc", "", "Invalid stock."],
            ["F", "Producto", "10.00", "\u22122", "", "Invalid stock."]
        ]
    );
    assert.deepStrictEqual(
        placeholder.statistics,
        { accepted: 2, invalid: 4, duplicates: 0 }
    );
});

test('productCleaner removes duplicate skus', () => {
    const placeholder = productCleaner([
        ["SKU-1", "Camiseta", "12.50", "34", "Ropa"],
        ["sku-1", "Camiseta repetida", "12.50", "34", "Ropa"],
        ["SKU-2", "Pantalón", "39.90", "12", "Ropa"],
        ["SKU-3", "Gorra", "15.00", "8", "Accesorios"],
        ["SKU-3", "Gorra", "15.00", "8", "Accesorios"]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["SKU-1", "Camiseta", "12.50", "34", "Ropa"],
                ["SKU-2", "Pantalón", "39.90", "12", "Ropa"],
                ["SKU-3", "Gorra", "15.00", "8", "Accesorios"]
            ],
            rejected: [
                ["sku-1", "Camiseta repetida", "12.50", "34", "Ropa", "Duplicate skus."],
                ["SKU-3", "Gorra", "15.00", "8", "Accesorios", "Duplicate skus."]
            ],
            statistics: {
                accepted: 3,
                invalid: 0,
                duplicates: 2
            }
        }
    );
});

test('productCleaner writes prices and stock in the import format', () => {
    const placeholder = productCleaner([
        ["  SKU-1  ", "  Camiseta  ", "29,95", " 007 ", "  Ropa  "],
        ["SKU-2", "Bufanda", "12", "0", ""]
    ]);
    assert.deepStrictEqual(
        placeholder.clean,
        [
            ["SKU-1", "Camiseta", "29.95", "7", "Ropa"],
            ["SKU-2", "Bufanda", "12.00", "0", ""]
        ]
    );
    assert.deepStrictEqual(
        placeholder.statistics,
        { accepted: 2, invalid: 0, duplicates: 0 }
    );
});

test('productCleaner reports every problem in a row', () => {
    const placeholder = productCleaner([
        ["", "", "abc", "8.5", ""]
    ]);
    assert.deepStrictEqual(
        placeholder.rejected,
        [
            ["", "", "abc", "8.5", "", "Missing sku. Missing name. Invalid price. Invalid stock."]
        ]
    );
});
