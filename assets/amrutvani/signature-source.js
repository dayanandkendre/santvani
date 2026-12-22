import { loadJson } from './runtime-data.js';
// Shared, lazy data access for the signature gallery and its Studio deep links.
let signaturePromise;
// Both cited source attributions remain in the canonical dataset. These four
// cross-source pairs need editorial adjudication before presentation or export.
const heldSignatureSuffixes = new Set(['4b43026e0fb52011', '7bebba1e594cc0f6', '2de3c49a0264b840', 'f54a0bc7da5f6e56']);
export function loadSignatures() {
    if (!signaturePromise) signaturePromise = (async () => {
        const data = await loadJson('/data/amrutvani/saint-signatures.json');
        const authors = new Map(data.saints.map(saint => [saint.id, saint.name]));
        const references = data.quotes.some(quote => quote.existingMessageId)
            ? (await loadJson('/data/amrutvani/collection-index.json')).signatureRefs : {};
        const quotes = data.quotes.map((quote, index) => {
            const text = references[quote.existingMessageId] ?? quote.text;
            const author = authors.get(quote.saintId);
            if (!text || !author) throw new Error(`Missing signature reference: ${quote.id}`);
            return { ...quote, text, author, title: author, kind: 'traditional', signature: true, paletteIndex: index };
        }).filter(quote => !heldSignatureSuffixes.has(quote.id.split('-').at(-1)));
        return { ...data, quotes };
    })().catch(error => { signaturePromise = undefined; throw error; });
    return signaturePromise;
}

export const signatureModes = [
    ['smaran', 'संतस्मरण'], ['jayanti', 'जयंती'], ['punyatithi', 'पुण्यतिथी'], ['utsav', 'उत्सव']
];

export function eventDateLabel(event) {
    const date = event.date.split('-').reverse().join('/').replace(/\d/g, digit => '०१२३४५६७८९'[Number(digit)]);
    return `${date} · ${event.tithi}`;
}

export function signatureItem(quote, mode = 'smaran', event) {
    const verified = event?.saintId === quote.saintId && event.mode === mode ? event : undefined;
    const greeting = mode === 'jayanti' ? 'जयंतीनिमित्त विनम्र अभिवादन'
        : mode === 'punyatithi' ? 'पुण्यतिथीनिमित्त विनम्र अभिवादन'
        : mode === 'utsav' && verified ? `${verified.label} — हार्दिक शुभेच्छा!` : '';
    return { ...quote, eventMode: mode, eventId: verified?.id || '', eventTag: verified ? eventDateLabel(verified) : '',
        eventLabel: verified?.label || '', greeting };
}

export function signatureAddress(path, item, designId) {
    const url = new URL(path, location.origin);
    url.searchParams.set('signature', item.id);
    url.searchParams.set('mode', item.eventMode || 'smaran');
    if (item.eventId) url.searchParams.set('event', item.eventId);
    if (designId) url.searchParams.set('design', designId);
    return url;
}
