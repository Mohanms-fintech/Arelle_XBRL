// const fs = require("fs");
// const { XMLParser } = require("fast-xml-parser");

// const xml = fs.readFileSync(
//     "/home/mohan-murali-swamy/Downloads/IFRSAT-2025/full_ifrs/full_ifrs-cor_2025-03-27.xsd",
//     "utf8"
// );

// const parser = new XMLParser({
//     ignoreAttributes: false,
//     attributeNamePrefix: ""
// });

// const taxonomy = parser.parse(xml);
// console.log(Object.keys(taxonomy));
// console.log(Object.keys(taxonomy["xsd:schema"]));
// const elements = taxonomy["xsd:schema"]["xsd:element"];
// console.log(elements.length);

// const searchText = process.argv[2];

// if (!searchText) {
//     console.log("Usage: node explorer.js <ConceptName>");
//     process.exit(1);
// }
// function findExactConcept(conceptName) {
//     return elements.find(
//         element => element.name.toLowerCase() === conceptName.toLowerCase()
//     );
// }

// function findRelatedConcepts(searchText) {
//     return elements.filter(
//         element =>
//             element.name
//                 .toLowerCase()
//                 .includes(searchText.toLowerCase())
//     );
// }

// // Step 1: Try exact match
// const exactConcept = findExactConcept(searchText);

// if (exactConcept) {
//     console.log("✔ Exact Concept Found\n");

//     console.log("Name      :", exactConcept.name);
//     console.log("Type      :", exactConcept.type);
//     console.log("Period    :", exactConcept["xbrli:periodType"]);
//     console.log("Balance   :", exactConcept["xbrli:balance"] || "N/A");
//     console.log("Abstract  :", exactConcept.abstract);
//     console.log("Nillable  :", exactConcept.nillable);

//     process.exit(0);
// }

// // Step 2: No exact match, search related concepts
// const relatedConcepts = findRelatedConcepts(searchText);

// if (!relatedConcepts.length) {
//     console.log(`❌ No concept found for "${searchText}"`);
//     process.exit(0);
// }

// console.log(`❌ Exact concept "${searchText}" not found.\n`);
// console.log("Did you mean:\n");

// relatedConcepts
//     .sort((a, b) => a.name.localeCompare(b.name))
//     .forEach(concept => console.log("•", concept.name));

const fs = require("fs");
const { XMLParser } = require("fast-xml-parser");
const similarity = require("string-similarity");

const xml = fs.readFileSync(
    "/home/mohan-murali-swamy/Downloads/IFRSAT-2025/full_ifrs/full_ifrs-cor_2025-03-27.xsd",
    "utf8"
);

const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: ""
});

const taxonomy = parser.parse(xml);
const elements = taxonomy["xsd:schema"]["xsd:element"];

// ------------------------------
// Dictionary of common business synonyms
// ------------------------------
const synonyms = {
    profit: ["ProfitLoss", "GrossProfit", "ProfitLossBeforeTax"],
    income: ["Revenue", "ProfitLoss"],
    sales: ["Revenue"],
    expense: ["Expenses"],
    asset: ["Assets"],
    liability: ["Liabilities"],
    stock: ["Inventories"],
    debt: ["Borrowings"],
    cash: ["CashAndCashEquivalents"]
};

// ------------------------------
// Split CamelCase
// ------------------------------
function splitWords(text) {
    return text.split(/(?=[A-Z])/);
}

// ------------------------------
// Rank one concept
// ------------------------------
function calculateScore(search, conceptName) {

    const searchLower = search.toLowerCase();
    const conceptLower = conceptName.toLowerCase();

    let score = 0;

    // Exact match
    if (conceptLower === searchLower)
        score += 100;

    // Starts with
    if (conceptLower.startsWith(searchLower))
        score += 80;

    // Contains
    if (conceptLower.includes(searchLower))
        score += 40;

    // Word match
    const words = splitWords(conceptName);

    for (const word of words) {
        if (word.toLowerCase() === searchLower)
            score += 30;
    }

    // String similarity
    score += similarity.compareTwoStrings(
        searchLower,
        conceptLower
    ) * 100;

    // Synonym boost
    const synonymList = synonyms[searchLower];

    if (synonymList && synonymList.includes(conceptName))
        score += 50;

    return score;
}

// ------------------------------
// Search
// ------------------------------
function searchConcepts(search) {

    // Exact match
    const exact = elements.find(
        e => e.name.toLowerCase() === search.toLowerCase()
    );

    if (exact) {
        console.log("✅ Exact Match\n");
        console.log(exact);
        return;
    }

    console.log(`❌ Exact concept "${search}" not found.\n`);

    const ranked = elements
        .map(e => ({
            concept: e,
            score: calculateScore(search, e.name)
        }))
        .filter(x => x.score > 25)
        .sort((a, b) => b.score - a.score)
        .slice(0, 15);

    if (!ranked.length) {
        console.log("No related concepts found.");
        return;
    }

    console.log("Most Relevant Concepts\n");

    ranked.forEach((item, index) => {
        console.log(
            `${index + 1}. ${item.concept.name} (${item.score.toFixed(2)})`
        );
    });
}

const searchText = process.argv[2];

if (!searchText) {
    console.log("Usage:");
    console.log("node explorer.js Revenue");
    process.exit(1);
}

searchConcepts(searchText);