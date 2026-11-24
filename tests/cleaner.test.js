import test from "node:test";
import assert from "node:assert";
import cleaner from "../src/cleaner.js";
import { getRecords, writeToFile } from "../src/utils.js";

test('cleaner rejects empty names and emails', () => {
    const placeholder = cleaner([
        ["Jhon Smith", "jhonwsmith@gmail.com", "Smith's"],
        ["Jane Doe", "janedoe@gmail.com", "Doe & Co."],
        ["", "", "FooBar"],
        ["","jhonwsmith@gmail.com", "Jhon's"],
        ["Jane D.", "","Jane & Co."]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["Jhon Smith", "jhonwsmith@gmail.com", "Smith's"],
                ["Jane Doe", "janedoe@gmail.com", "Doe & Co."]
            ],
            rejected: [
                ["", "", "FooBar", "Missing name. Missing email."],
                ["","jhonwsmith@gmail.com", "Jhon's", "Missing name."],
                ["Jane D.", "","Jane & Co.", "Missing email."]
            ],
            statistics: {
                accepted: 2,
                invalid: 3,
                duplicates: 0
            }
        }
    );
});


test('cleaner rejects invalid emails', () => {
    const placeholder = cleaner([
        ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"],
        ["Jhon Smith","jhon ws mith@gmail.com", "Jhon's"],
        ["Jhon Smith","jhon\twsmith@gmail.com", "Jhon's"],
        ["Jhon Smith","jhonwsmith@\ngmail.com", "Jhon's"],
        ["Jhon Smith","jhonwsmith@\rgmail.com", "Jhon's"],
        ["Jhon Smith","jhonwsmith@\u00a0gmail.com", "Jhon's"],
        ["Jane Doe", "janedoegmail.com","Doe & Co."],
        ["Jane D.", "janedoe@gmail","Jane & Co."]
    ])
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"]
            ],
            rejected: [
                ["Jhon Smith","jhon ws mith@gmail.com", "Jhon's", "Invalid email: mail has whitespaces."],
                ["Jhon Smith","jhon\twsmith@gmail.com", "Jhon's", "Invalid email: mail has whitespaces."],
                ["Jhon Smith","jhonwsmith@\ngmail.com", "Jhon's", "Invalid email: mail has whitespaces."],
                ["Jhon Smith","jhonwsmith@\rgmail.com", "Jhon's", "Invalid email: mail has whitespaces."],
                ["Jhon Smith","jhonwsmith@\u00a0gmail.com", "Jhon's", "Invalid email: mail has whitespaces."],
                ["Jane Doe", "janedoegmail.com","Doe & Co.", "Invalid email: missing @."],
                ["Jane D.", "janedoe@gmail","Jane & Co.", "Invalid email: missing domain label."]
            ] ,
            statistics: {
                accepted: 1,
                invalid: 7,
                duplicates: 0
            }
        }
    );
})

test('cleaner removes duplicate lines', () => {
    const placeholder = cleaner([
        ["","jhonwsmith@gmail.com", "Smith's"],
        ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"],
        ["Jhon Smith","jhon.w.smith@gmail.com", "Jhon's"],
        ["Jane Doe", "janedoe@gmail.com","Doe & Co."],
        ["Jhon S.","jhonwsmith@gmail.com", "Jhon's"],
        ["Jane D.", "JANEDOE@GMAIL.COM","Jane & Co."]
    ]);
    assert.deepStrictEqual(
        placeholder,
        {
            clean: [
                ["Jhon Smith","jhonwsmith@gmail.com", "Smith's"],
                ["Jhon Smith","jhon.w.smith@gmail.com", "Jhon's"],
                ["Jane Doe", "janedoe@gmail.com","Doe & Co."]
            ],
            rejected: [
                ["","jhonwsmith@gmail.com", "Smith's", "Missing name."],
                ["Jhon S.","jhonwsmith@gmail.com", "Jhon's", "Duplicate emails."],
                ["Jane D.", "JANEDOE@GMAIL.COM","Jane & Co.", "Duplicate emails."]
            ],
            statistics: {
                accepted: 3,
                invalid: 1,
                duplicates: 2
            }
        }
    );
});