// Rules for product catalog exports (sku, name, price, stock, category)
export const headers = ['sku', 'name', 'price', 'stock', 'category'];

// Turns a price written in any of the usual ways into a number
// Accepted: 12.50, €39.90, 1.299,00, 1 299.00, 29,95
// Returns null when the value cannot be read as money
function parsePrice(price) {
    let text = price.replace(/[€$£¥]/g, "").replace(/\s/g, "");
    if (text === "") return null;

    const hasComma = text.includes(",");
    const hasDot = text.includes(".");

    if (hasComma && hasDot) {
        // Whichever separator comes last is the decimal one: 1.299,00 or 1,299.00
        if (text.lastIndexOf(",") > text.lastIndexOf(".")) text = text.replace(/\./g, "").replace(",", ".");
        else text = text.replace(/,/g, "");
    } else if (hasComma) {
        // A comma followed by one or two digits is a decimal comma, otherwise it separates thousands
        text = /,\d{1,2}$/.test(text) ? text.replace(",", ".") : text.replace(/,/g, "");
    } else if (hasDot) {
        // Several dots can only be thousands separators; a single dot stays decimal
        // so '1.299' (ambiguous: 1299 or 1.299) is rejected instead of guessed
        if (text.split(".").length > 2) text = text.replace(/\./g, "");
    }

    // Money has at most two decimals
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
    return Number(text);
}

// Stock is a whole number of units, never negative
// Returns null when the value is not a valid stock count
function parseStock(stock) {
    if (!/^\d+$/.test(stock)) return null;
    const value = Number(stock);
    return Number.isSafeInteger(value) ? value : null;
}

// Cleaner code for the raw csv data
function productCleaner(rawData) {
    const clean = [];
    const skus = new Set();
    const rejected = [];
    let duplicates = 0;
    let invalid = 0;
    let accepted = 0;

    rawData.forEach( row => {

        // Build sku, name, price, stock and category from the columns in order
        const [ sku, name, price, stock, category ] = row.map((value) => value.trim());

        // Push invalid rows into the rejected data
        let rejectMessage = "";
        const priceValue = parsePrice(price);
        const stockValue = parseStock(stock);
        if (sku === "") {
            rejectMessage += "Missing sku. ";
        }
        if (name === "") {
            rejectMessage += "Missing name. ";
        }
        if (price === "") {
            rejectMessage += "Missing price. ";
        } else if (priceValue === null) {
            rejectMessage += "Invalid price. ";
        }
        if (stock === "") {
            rejectMessage += "Missing stock. ";
        } else if (stockValue === null) {
            rejectMessage += "Invalid stock. ";
        }
        if (rejectMessage !== "") {
            rejected.push([sku, name, price, stock, category, rejectMessage.trim()]);
            invalid++;
        }
        // Check for existing duplicates in the clean data and push to the array if not found
        else if (skus.has(sku.toLowerCase())) {
            rejected.push([sku, name, price, stock, category, "Duplicate skus."]);
            duplicates++;
        } else {
            skus.add(sku.toLowerCase())
            // Prices and stock are written in the format the import expects
            clean.push([sku, name, priceValue.toFixed(2), String(stockValue), category]);
            accepted++;
        }
    });
    return {clean, rejected, statistics:{invalid, accepted, duplicates}};
}

export default productCleaner;
