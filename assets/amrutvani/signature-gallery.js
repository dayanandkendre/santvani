import { loadSignatures, signatureItem, signatureModes, eventDateLabel, signatureAddress } from './signature-source.js';
import { statusDesigns } from './status-renderer.js';

const PAGE_SIZE = 24;
const number = new Intl.NumberFormat('mr-IN-u-nu-deva');
const normalized = text => text.normalize('NFC').toLowerCase();

export function initializeSignatureGallery(section, makeCard) {
    const grid = section.querySelector('#av-signature-cards');
    const saint = section.querySelector('#av-signature-saint');
    const mode = section.querySelector('#av-signature-mode');
    const eventSelect = section.querySelector('#av-signature-event');
    const search = section.querySelector('#av-signature-search');
    const output = section.querySelector('#av-signature-count');
    const previous = section.querySelector('#av-signature-prev');
    const next = section.querySelector('#av-signature-next');
    const retry = section.querySelector('#av-signature-retry');
    const params = new URLSearchParams(location.search);
    let data, page = 0, loading = false;
    let matchKey, matched = [];
    let initialId = params.get('signature') || '';
    const options = (select, entries) => select.replaceChildren(...entries.map(([value, text]) => new Option(text, value)));
    options(mode, signatureModes);

    function eventsForSelection() {
        return data.events.filter(event => event.mode === mode.value && (!saint.value || event.saintId === saint.value));
    }

    function refreshEvents(preferred = '') {
        const events = eventsForSelection();
        const specific = events.map(event => [event.id, `${event.label} · ${eventDateLabel(event)}`]);
        options(eventSelect, mode.value === 'utsav' && specific.length ? specific : [['', 'कार्यक्रम निवडा (ऐच्छिक)'], ...specific]);
        if (events.some(event => event.id === preferred)) eventSelect.value = preferred;
        eventSelect.disabled = !events.length;
    }

    function render({ scroll = false } = {}) {
        const event = data.events.find(entry => entry.id === eventSelect.value);
        const query = normalized(search.value.trim());
        const key = JSON.stringify([saint.value, mode.value, eventSelect.value, query]);
        if (key !== matchKey) {
            const eventSearch = event ? normalized([event.label, event.date, eventDateLabel(event)].join(' ')) : '';
            matched = data.quotes.filter(quote => {
                if (saint.value && quote.saintId !== saint.value) return false;
                if (event && event.saintId !== quote.saintId) return false;
                if (mode.value === 'utsav' && !event) return false;
                if (!query || eventSearch.includes(query)) return true;
                quote.searchable ??= normalized([quote.author, quote.text, quote.source].join(' '));
                return quote.searchable.includes(query);
            });
            matchKey = key;
        }
        if (initialId) {
            const index = matched.findIndex(item => item.id === initialId);
            if (index >= 0) page = Math.floor(index / PAGE_SIZE);
        }
        const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
        page = Math.min(page, pages - 1);
        const visible = matched.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
        grid.replaceChildren(...visible.map(quote => {
            const item = signatureItem(quote, mode.value, event);
            const design = statusDesigns[quote.paletteIndex % statusDesigns.length];
            const card = makeCard(item, design);
            const studio = document.createElement('a');
            studio.className = 'av-card-link av-signature-studio';
            studio.href = signatureAddress('/pages/amrutvani/status-studio.html', item, design.id).href;
            studio.textContent = 'स्टेटस स्टुडिओ →';
            card.querySelector('.av-message-actions').append(studio);
            return card;
        }));
        if (!visible.length) {
            const empty = document.createElement('p');
            empty.className = 'av-empty';
            empty.textContent = 'या निवडीसाठी संदेश किंवा सत्यापित उत्सव उपलब्ध नाही.';
            grid.append(empty);
        }
        output.textContent = `${number.format(matched.length)} अभंग · पृष्ठ ${number.format(page + 1)} / ${number.format(pages)}`;
        previous.disabled = page === 0;
        next.disabled = page + 1 >= pages;
        if (initialId) {
            document.getElementById(`av-message-${initialId}`)?.scrollIntoView({ block: 'center' });
            initialId = '';
        } else if (scroll) section.scrollIntoView({ block: 'start' });
    }

    async function load() {
        if (data || loading) return;
        loading = true;
        grid.setAttribute('aria-busy', 'true');
        retry.hidden = true;
        output.textContent = 'संतांचा अभंग संग्रह लोड होत आहे…';
        try {
            data = await loadSignatures();
            matchKey = undefined;
            options(saint, [['', 'सर्व संत'], ...data.saints.map(item => [item.id, item.name])]);
            const target = data.quotes.find(quote => quote.id === initialId);
            if (target) saint.value = target.saintId;
            mode.value = signatureModes.some(([id]) => id === params.get('mode')) ? params.get('mode') : 'smaran';
            refreshEvents(params.get('event') || '');
            for (const control of [saint, mode, search]) control.disabled = false;
            render();
        } catch (error) {
            console.error(error);
            data = undefined;
            output.textContent = 'संग्रह लोड झाला नाही. पुन्हा प्रयत्न करा.';
            retry.hidden = false;
        } finally { loading = false; grid.setAttribute('aria-busy', 'false'); }
    }

    for (const control of [saint, mode]) control.addEventListener('change', () => { page = 0; refreshEvents(); render(); });
    eventSelect.addEventListener('change', () => { page = 0; render(); });
    search.addEventListener('input', () => { page = 0; render(); });
    previous.addEventListener('click', () => { page--; render({ scroll: true }); });
    next.addEventListener('click', () => { page++; render({ scroll: true }); });
    retry.addEventListener('click', load);
    const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(); }
    }, { rootMargin: '250px' });
    observer.observe(section);
    if (initialId || location.hash === '#av-signatures') { observer.disconnect(); load(); }
}
