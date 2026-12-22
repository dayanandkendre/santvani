// The root reading page is the source of truth. Status Studio can import this module without storing a second quotation list.
const sourcePath = '/sant-subhashite.html';

function readText(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('br').forEach(lineBreak => lineBreak.replaceWith('\n'));
    return copy.textContent.trim();
}

export function readSubhashiteQuote(card) {
    const quotation = card.querySelector('.quote-main-text');
    const meaning = card.querySelector('.quote-meaning-text');
    const author = card.querySelector('span');
    if (!card.id || !quotation || !meaning || !author) {
        throw new Error('Incomplete subhashite reading card');
    }
    return {
        id: card.id,
        text: readText(quotation),
        meaning: readText(meaning),
        author: readText(author),
        source: 'sant-subhashite',
        sourceUrl: `${sourcePath}#${card.id}`
    };
}

export function readSubhashiteQuotes(root) {
    return Array.from(root.querySelectorAll('#subhashite-section .feature-card[id]'), readSubhashiteQuote);
}

export async function loadSubhashiteQuotes() {
    const response = await fetch(sourcePath);
    if (!response.ok) throw new Error('Could not load the Santvani quotation collection');
    const document = new DOMParser().parseFromString(await response.text(), 'text/html');
    const quotes = readSubhashiteQuotes(document);
    if (!quotes.length) throw new Error('No quotations found on the reading page');
    return quotes;
}
