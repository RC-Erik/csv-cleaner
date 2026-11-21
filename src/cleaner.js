// A function to check if a string is a valid email adress
// The function only checks if the string follows a given structure, not the actual validity of that email adress
function invalidEmail(email) {
    email = email.toLowerCase();
    if(email.indexOf('@') === -1) return "missing @";
    if(
        email.indexOf(" ") !== -1
        || email.indexOf("\t") !== -1
        || email.indexOf("\n") !== -1
    ) return "mail has whitespaces";

    const split = email.split('@');

    if(split.length > 2) return 'multiple @s';
    if(split[0] === "") return "local part is empty";
    if(split[1] === "") return "domain is empty";
    if(split[1].indexOf(".") === -1) return "missing domain label";
    
    const domain = split[1].split(".");
    if(domain.filter(label => label !== "").length !== domain.length) return "empty labels"

    return;
}

// Cleaner code for the raw csv data
function cleaner(rawData) {
    const clean = [];
    const rejected = [];
    let invalid = 0;
    let accepted = 0;
    let total = 0;

    // Split raw string into rows, then discard first row (column headers)
    rawData.forEach( row => {
        total++;

        // Build name and email from the first two substrings separated by commas.
        const [ name, email, company ] = row.map((value) => value.trim());
        
        // Push invalid rows into the rejected data
        let rejectMessage = "";
        if(name === "") {
            rejectMessage += "Missing name. ";
        }
        if(email === "") {
            rejectMessage += "Missing email. ";
        } else if(invalidEmail(email)) {
            rejectMessage += "Invalid email: " + invalidEmail(email) + ". ";
        }
        if(rejectMessage !== "") {
            rejected.push([name, email, company, rejectMessage]);
            invalid++;
        }
        // Check for existing duplicates in the clean data and push to the array if not found
        else if(clean.filter(row => row[1].toLowerCase() === email.toLowerCase()).length === 0) {
            clean.push([name, email, company]);
            accepted++;
        } else {
            rejected.push([name, email, company, "Duplicate emails. "]);
            invalid++;
        }
    });
    return {clean, rejected, statistics:{invalid, accepted}};
}

export default cleaner;