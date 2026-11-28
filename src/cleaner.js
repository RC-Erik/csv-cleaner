// Rules for customer exports (name, email, company)
export const headers = ['name', 'email', 'company'];

// A function to check if a string is a valid email adress
// The function only checks if the string follows a given structure, not the actual validity of that email adress
function invalidEmail(email) {
    email = email.toLowerCase();
    if (email.indexOf('@') === -1) return "missing @";
    if (/\s/.test(email)) return "mail has whitespaces";

    const split = email.split('@');

    if (split.length > 2) return 'multiple @s';
    if (split[0] === "") return "local part is empty";
    if (split[1] === "") return "domain is empty";
    if (split[1].indexOf(".") === -1) return "missing domain label";
    
    const domain = split[1].split(".");
    if (domain.filter(label => label !== "").length !== domain.length) return "empty labels"

    return;
}

// Cleaner code for the raw csv data
function cleaner(rawData) {
    const clean = [];
    const mails = new Set();
    const rejected = [];
    let duplicates = 0;
    let invalid = 0;
    let accepted = 0;

    // Split raw string into rows, then discard first row (column headers)
    rawData.forEach( row => {

        // Build name and email from the first two substrings separated by commas.
        const [ name, email, company ] = row.map((value) => value.trim());
        
        // Push invalid rows into the rejected data
        let rejectMessage = "";
        const mailcheck = invalidEmail(email);
        if (name === "") {
            rejectMessage += "Missing name. ";
        }
        if (email === "") {
            rejectMessage += "Missing email. ";
        } else if (mailcheck) {
            rejectMessage += "Invalid email: " + mailcheck + ". ";
        }
        if (rejectMessage !== "") {
            rejected.push([name, email, company, rejectMessage.trim()]);
            invalid++;
        }
        // Check for existing duplicates in the clean data and push to the array if not found
        else if (mails.has(email.toLowerCase())) {
            rejected.push([name, email, company, "Duplicate emails."]);
            duplicates++;
        } else {
            mails.add(email.toLowerCase())
            clean.push([name, email, company]);
            accepted++;
        }
    });
    return {clean, rejected, statistics:{invalid, accepted, duplicates}};
}

export default cleaner;