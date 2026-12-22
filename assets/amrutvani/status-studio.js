import { loadSubhashiteQuotes } from './subhashite-source.js';
import { statusDesigns, gitaReference, statusMessageText, visibleStatusAuthor, renderStatus } from './status-renderer.js';
import { loadSignatures, signatureItem, signatureModes } from './signature-source.js';
import { loadJson } from './runtime-data.js';

const search = document.querySelector('#studio-search');
const select = document.querySelector('#studio-quote');
const loadStatus = document.querySelector('#studio-load-status');
const retry = document.querySelector('#studio-retry');
const details = document.querySelector('#studio-details');
const preview = document.querySelector('#studio-preview');
const previewStatus = document.querySelector('#studio-preview-status');
const download = document.querySelector('#studio-download');
const design = document.querySelector('#studio-design');
const background = document.querySelector('#studio-background');
const number = new Intl.NumberFormat('mr-IN-u-nu-deva');

let quotes = [];
const initialParams = new URLSearchParams(location.search);
let selectedId = initialParams.get('signature') || initialParams.get('quote') || '';
let currentQuote;
let renderedCanvas;
let previewVersion = 0;

function normalize(value) {
    return value.trim().normalize('NFC').toLocaleLowerCase('mr');
}

function showPreviewMessage(message, busy = false) {
    previewStatus.textContent = message;
    preview.replaceChildren(previewStatus);
    preview.setAttribute('aria-busy', String(busy));
}

async function updatePreview() {
    const version = ++previewVersion;
    const quote = currentQuote;
    const previousCanvas = renderedCanvas;
    renderedCanvas = undefined;
    download.disabled = true;
    if (!quote) {
        showPreviewMessage('सुभाषित निवडल्यावर चित्र येथे दिसेल.');
        if (previousCanvas) previousCanvas.width = previousCanvas.height = 0;
        return;
    }
    showPreviewMessage('चित्र तयार होत आहे…', true);
    if (previousCanvas) previousCanvas.width = previousCanvas.height = 0;
    try {
        const canvas = await renderStatus(quote, { width: 720, height: 720, designId: design.value, background: background.value });
        if (version !== previewVersion) { canvas.width = canvas.height = 0; return; }
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', statusMessageText(quote));
        preview.replaceChildren(canvas);
        preview.setAttribute('aria-busy', 'false');
        renderedCanvas = canvas;
        download.disabled = false;
    } catch (error) {
        if (version !== previewVersion) return;
        console.error(error);
        showPreviewMessage('चित्र तयार झाले नाही. कृपया सुभाषित पुन्हा निवडा.');
    }
}

function selectQuote(quote) {
    currentQuote = quote;
    details.hidden = !quote;
    if (quote) {
        selectedId = quote.id;
        const reference = gitaReference(quote);
        document.querySelector('#studio-author').textContent = reference || visibleStatusAuthor(quote) || quote.title;
        for (const [selector, value] of [['#studio-event', quote.eventTag], ['#studio-greeting', quote.greeting]]) {
            const node = document.querySelector(selector);
            node.textContent = value || '';
            node.hidden = !value;
        }
        const text = document.querySelector('#studio-text');
        text.textContent = quote.text;
        text.lang = reference ? 'sa' : 'mr';
        const meaning = document.querySelector('#studio-meaning');
        meaning.textContent = quote.meaning || '';
        meaning.hidden = !quote.meaning;
        const attribution = document.querySelector('#studio-meaning-source');
        attribution.textContent = quote.meaningSource || '';
        attribution.hidden = !quote.meaningSource;
        const source = document.querySelector('#studio-source');
        source.hidden = !quote.sourceUrl && !reference;
        source.href = quote.sourceUrl || `/pages/amrutvani/suvichar/bhagavadgita.html#av-message-${quote.id}`;
        source.textContent = quote.signature || quote.sourceUrl?.startsWith('/pages/abhang/') ? 'मूळ अभंग वाचा →' : reference ? 'मूळ गीता संग्रह वाचा →' : 'मूळ सुभाषित अर्थासह वाचा →';
        details.classList.toggle('av-studio-gita', Boolean(reference));
        background.disabled = Boolean(reference || quote.signature);
        if (reference || quote.signature) background.value = '';
        const url = new URL(location.href);
        url.searchParams.set('quote', quote.id);
        if (quote.signature) {
            url.searchParams.set('signature', quote.id);
            url.searchParams.set('mode', quote.eventMode);
            if (quote.eventId) url.searchParams.set('event', quote.eventId);
        } else for (const key of ['signature', 'mode', 'event']) url.searchParams.delete(key);
        history.replaceState(null, '', url);
    }
    updatePreview();
}

function updateOptions() {
    const query = normalize(search.value);
    const matching = quotes.filter(quote => normalize([quote.title, quote.text, quote.meaning, quote.author, quote.gitaRef, quote.source, quote.meaningSource].join(' ')).includes(query));
    const chosen = matching.find(quote => quote.id === selectedId) || matching[0];
    const options = matching.map(quote => {
        const label = `${number.format(quotes.indexOf(quote) + 1)}. ${gitaReference(quote) || visibleStatusAuthor(quote) || quote.title} — ${quote.text.split('\n')[0]}`;
        return new Option(label, quote.id);
    });
    select.replaceChildren(...options);
    select.disabled = !matching.length;
    loadStatus.textContent = matching.length
        ? `${number.format(matching.length)} / ${number.format(quotes.length)} मूळ सुभाषिते`
        : 'या शोधाशी जुळणारे सुभाषित सापडले नाही.';
    if (!chosen) {
        select.add(new Option('शोधाशी जुळणारे सुभाषित उपलब्ध नाही', ''));
        selectQuote(undefined);
        return;
    }
    select.value = chosen.id;
    if (chosen !== currentQuote || !renderedCanvas) selectQuote(chosen);
}

async function preloadQuotes() {
    retry.hidden = true;
    select.disabled = true;
    search.disabled = true;
    loadStatus.textContent = 'मूळ संग्रह लोड होत आहे…';
    try {
        // Preload the canonical reading page through the Phase 03D adapter; no duplicate quote data is saved.
        const [originals, data] = await Promise.all([loadSubhashiteQuotes(), loadJson('/data/amrutvani/studio-index.json').catch(error => {
            console.error(error);
            return { messages: [] };
        })]);
        quotes = [...originals, ...data.messages.filter(item => item.meaning && !originals.some(original => original.id === item.id))];
        if (initialParams.has('signature')) {
            const signatures = await loadSignatures();
            const selected = signatures.quotes.find(item => item.id === initialParams.get('signature'));
            if (!selected) throw new Error('Requested signature unavailable');
            const event = signatures.events.find(item => item.id === initialParams.get('event') && item.saintId === selected.saintId);
            const requestedMode = initialParams.get('mode');
            const mode = signatureModes.some(([id]) => id === requestedMode) && (requestedMode !== 'utsav' || event?.mode === 'utsav') ? requestedMode : 'smaran';
            quotes.push(signatureItem(selected, mode, event));
        } else if (selectedId && !quotes.some(item => item.id === selectedId)) {
            // Gallery deep links load the requested devotional card without filling the Studio dropdown with the full catalogue.
            const selected = (await loadJson('/data/amrutvani/collections.json')).messages.find(item => item.id === selectedId);
            if (selected) quotes.push(selected);
        }
        const palette = statusDesigns.find(item => item.id === initialParams.get('design'));
        if (palette) design.value = palette.id;
        search.disabled = false;
        updateOptions();
    } catch (error) {
        console.error(error);
        loadStatus.textContent = 'मूळ सुभाषित संग्रह लोड झाला नाही.';
        select.replaceChildren(new Option('संग्रह उपलब्ध नाही', ''));
        retry.hidden = false;
        showPreviewMessage('संग्रह पुन्हा लोड करा.');
    }
}

select.addEventListener('change', () => selectQuote(quotes.find(quote => quote.id === select.value)));
search.addEventListener('input', updateOptions);
retry.addEventListener('click', preloadQuotes);

// The nine typography palettes are chosen independently of the site theme.
design.append(...statusDesigns.map(preset => new Option(preset.name, preset.id)));
design.addEventListener('change', updatePreview);
background.addEventListener('change', updatePreview);

async function loadBackgroundOptions() {
    try {
        const { backgrounds } = await loadJson('/data/amrutvani/studio-index.json');
        background.append(...backgrounds.map(({ path, title }) => new Option(title, `/images/amrutvani/${path}`)));
    } catch (error) {
        console.error(error);
        // Typography-only previews remain available even when the optional photo list cannot be loaded.
    }
}

download.addEventListener('click', async () => {
    if (!renderedCanvas || !currentQuote) return;
    const item = currentQuote, designId = design.value, photo = background.value;
    try {
        const { openStatusSizeDialog } = await import('./status-size-dialog.js');
        openStatusSizeDialog(item, designId, photo, download);
    } catch (error) {
        console.error(error);
        loadStatus.textContent = 'चित्राचा आकार निवडता आला नाही. पुन्हा प्रयत्न करा.';
    }
});

loadBackgroundOptions();

preloadQuotes();
