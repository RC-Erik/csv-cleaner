import { parseMoney } from "./money.js";

// Rules for order exports imported into Odoo (external_order_id, date, partner, amount)
export const headers = ['external_order_id', 'date', 'partner', 'amount'];

// A function to check if a string is a valid date written as YYYY-MM-DD
// Dates are not guessed: 24/11/2026 could be day or month first, so it is rejected
function invalidDate(date) {
    const match = /^(\d{4})[-/](\d{2})[-/](\d{2})$/.exec(date);
    if (!match) return "not YYYY-MM-DD";

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    // Catches 2026-02-30 and other days that do not exist
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
        return "not a real date";
    }

    return;
}

// Cleaner code for the raw csv data
function odooCleaner(rawData) {
    const clean = [];
    const orderIds = new Set();
    const rejected = [];
    let duplicates = 0;
    let invalid = 0;
    let accepted = 0;

    rawData.forEach( row => {

        // Build order id, date, partner and amount from the columns in order
        const [ orderId, date, partner, amount ] = row.map((value) => value.trim());

        // Push invalid rows into the rejected data
        let rejectMessage = "";
        const dateCheck = invalidDate(date);
        // Order amounts can be negative: credits and refunds are normal in an order export
        const amountValue = parseMoney(amount, true);
        if (orderId === "") {
            rejectMessage += "Missing order id. ";
        }
        if (date === "") {
            rejectMessage += "Missing date. ";
        } else if (dateCheck) {
            rejectMessage += "Invalid date: " + dateCheck + ". ";
        }
        if (partner === "") {
            rejectMessage += "Missing partner. ";
        }
        if (amount === "") {
            rejectMessage += "Missing amount. ";
        } else if (amountValue === null) {
            rejectMessage += "Invalid amount. ";
        }
        if (rejectMessage !== "") {
            rejected.push([orderId, date, partner, amount, rejectMessage.trim()]);
            invalid++;
        }
        // Check for existing duplicates in the clean data and push to the array if not found
        else if (orderIds.has(orderId.toLowerCase())) {
            rejected.push([orderId, date, partner, amount, "Duplicate order ids."]);
            duplicates++;
        } else {
            orderIds.add(orderId.toLowerCase())
            // Dates and amounts are written in the format the import expects
            clean.push([orderId, date.replace(/\//g, "-"), partner, amountValue.toFixed(2)]);
            accepted++;
        }
    });
    return {clean, rejected, statistics:{invalid, accepted, duplicates}};
}

export default odooCleaner;
