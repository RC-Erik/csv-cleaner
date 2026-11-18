// A function to check if a string is a valid email adress
// The function only checks if the string follows a given structure, not the actual validity of that email adress
function invalidEmail(email) {
    email = email.toLowerCase();
    
    if(email.indexOf('@') === -1) return "missing @";
    if(email.replace("/\s\t\n/g") !== email) return "mail has whitespaces";

    const split = email.split('@');

    if(split.length > 2) return 'multiple @s';
    if(split[0] === "") return "local part is empty";
    if(split[1] === "") return "domain is empty";
    if(split[1].indexOf(".") === -1) return "missing dot separator in domain";
    
    const domain = split[1].split(".");
    if(domain.filter(label => label !== "").length !== domain.length) return "empty labels"

    return;
}

// Cleaner code for the raw csv data
function cleaner(rawData) {
    const clean = [];
    const rejected = [];
    let duplicate = 0;
    let invalid = 0;
    let accepted = 0;
    let total = 0;

    // Split raw string into rows, then discard first row (column headers)
    rawData.forEach( row => {
        total++;

        // Build name and email from the first two substrings separated by commas.
        const { name, email, company } = row;
        
        // Push invalid rows into the rejected data
        if(name === "") {
            rejected.push([name, email, company, "Missing name"]);
            invalid++;
        }
        else if(email === "") {
            rejected.push([name, email, company, "Missing email"]);
            invalid++;
        } 
        else if(invalidEmail(email)) {
            rejected.push([name, email, company, "Invalid email: " + invalidEmail(email)])
            invalid++;
        } 

        // Check for existing duplicates in the clean data and push to the array if not found
        else if(clean.filter(row => row[1].toLowerCase() === email.toLowerCase()).length === 0) {
            clean.push([name, email, company]);
            accepted++;
        } else {
            rejected.push([name, email, company, "Duplicate email"]);
            duplicate++;
        }
    });

    return [clean, rejected, {total, invalid, duplicate, accepted}];
}

export default cleaner;