// Reads an amount written in any of the usual ways and returns a number
// Accepted: 12.50, €39.90, 1.299,00, 1 299.00, 29,95
// Negative amounts are only read when allowNegative is set
// Returns null when the value cannot be read as money
export function parseMoney(amount, allowNegative = false) {
    let text = amount.replace(/[€$£¥]/g, "").replace(/\s/g, "");
    let sign = 1;

    // A minus in front is only part of the amount when the schema allows it
    if (/^[-\u2212]/.test(text)) {
        if (!allowNegative) return null;
        sign = -1;
        text = text.slice(1);
    }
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
    return sign * Number(text);
}
