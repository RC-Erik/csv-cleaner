import test from "node:test";
import assert from "node:assert";
import cleaner from "../src/cleaner.js";

test('cleaner removes duplicate lines', () => {
    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "Jhon S.",
                email: "jhonwsmith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jhon Smith",
                email: "jhon.w.smith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoe@gmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "janedoe@gmail.com",
                company: "Jane & Co."
            }
        ]).clean.join(),

        [
            ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"],
            ["Jhon Smith","jhon.w.smith@gmail.com", "Jhon's"],
            ["Jane Doe", "janedoe@gmail.com","Doe & Co."]
        ].join()
    );

    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "Jhon S.",
                email: "jhonwsmith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jhon Smith",
                email: "jhon.w.smith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoe@gmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "janedoe@gmail.com",
                company: "Jane & Co."
            }
        ]).rejected.join(),

        [
            ["Jhon S.","jhonwsmith@gmail.com", "Jhon's", "Duplicate emails. "],
            ["Jane D.", "janedoe@gmail.com","Jane & Co.", "Duplicate emails. "]
        ].join()
    );
});

test('cleaner rejects empty names and emails', () => {
    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "",
                email: "jhonwsmith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoe@gmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "",
                company: "Jane & Co."
            }
        ]).clean.join(),

        [
            ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"],
            ["Jane Doe", "janedoe@gmail.com","Doe & Co."]
        ].join()
    );

    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "",
                email: "jhonwsmith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoe@gmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "",
                company: "Jane & Co."
            }
        ]).rejected.join(),

        [
            ["","jhonwsmith@gmail.com", "Jhon's", "Missing name. "],
            ["Jane D.", "","Jane & Co.", "Missing email. "]
        ].join(),
    );
});

test('cleaner rejects invalid emails', () => {
    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "Jhon Smith",
                email: "jhon ws mith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoegmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "janedoe@gmail",
                company: "Jane & Co."
            }
        ]).clean.join(),

        [
            ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"]
        ].join(),
    );

    assert.equal(
        cleaner([
            {
                name: "Jhon Smith",
                email: "jhonwsmith@gmail.com",
                company: "Smith's"
            },
            {
                name: "Jhon Smith",
                email: "jhon ws mith@gmail.com",
                company: "Jhon's"
            },
            {
                name: "Jane Doe",
                email: "janedoegmail.com",
                company: "Doe & Co."
            },
            {
                name: "Jane D.",
                email: "janedoe@gmail",
                company: "Jane & Co."
            }
        ]).rejected.join(),

        [
            ["Jhon Smith","jhon ws mith@gmail.com", "Jhon's", "Invalid email: mail has whitespaces. "],
            ["Jane Doe", "janedoegmail.com","Doe & Co.", "Invalid email: missing @. "],
            ["Jane D.", "janedoe@gmail","Jane & Co.", "Invalid email: missing domain label. "]

        ].join(),
    );
})

