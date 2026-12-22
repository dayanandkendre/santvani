import { statusDesigns, statusBranding, visibleStatusAuthor, gitaReference, statusMessageText, renderStatus, canvasPng } from './status-renderer.js';
import { signatureAddress } from './signature-source.js';
import { loadJson } from './runtime-data.js';

const galleryUrl = '/pages/amrutvani/status-gallery.html';
const main = document.querySelector('#av-main');
const number = new Intl.NumberFormat('mr-IN-u-nu-deva');
const PAGE_SIZE = 24;
let feedbackTimer;

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

const categoryIcons = {
    saints: ['book-open', '▤'],
    abhang: ['music', '♪'],
    festivals: ['star', '✦'],
    anniversary: ['calendar-days', '▦'],
    morning: ['sun', '☀'],
    deities: ['om', 'ॐ'],
    gita: ['scroll', '▧'],
    spiritual: ['heart', '♡'],
    night: ['moon', '☾']
};

function collectionLink(item, type) {
    const link = element('a', `av-${type}`);
    link.href = item.url;
    const body = element('div', 'av-collection-body');
    const heading = element('div', 'av-collection-heading');
    const [icon, fallback] = categoryIcons[item.id] || (type === 'saint' ? ['hands-praying', 'ॐ'] : type === 'deity' ? categoryIcons.deities : categoryIcons.festivals);
    const iconBox = element('span', 'av-icon');
    iconBox.setAttribute('aria-hidden', 'true');
    const symbol = element('i', `fa-solid fa-${icon}`);
    symbol.dataset.fallback = fallback;
    iconBox.append(symbol);
    heading.append(iconBox, element('h3', '', item.title));
    body.append(heading);
    if (item.description) body.append(element('p', '', item.description));
    body.append(element('span', 'av-card-link', 'संग्रह पाहा →'));
    link.append(body);
    return link;
}

function feedback(message) {
    const notice = document.querySelector('#av-feedback');
    notice.hidden = false;
    notice.textContent = message;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { notice.hidden = true; }, 3500);
}

const messageText = statusMessageText;

function fitMeaningPreview(preview) {
    if (!preview.clientWidth) return;
    const content = preview.querySelector('.av-preview-content');
    for (let step = 100; step >= 40; step -= 4) {
        preview.style.setProperty('--av-meaning-fit', String(step / 100));
        if (content.scrollHeight <= content.clientHeight + 1 && content.scrollWidth <= content.clientWidth + 1) return;
    }
    console.warn('Meaning preview needs more space', preview.closest('.av-card').id);
}

const meaningObserver = new ResizeObserver(entries => {
    for (const { target } of entries) fitMeaningPreview(target);
});

function observeMeaningPreview(card) {
    const preview = card.querySelector('.av-preview');
    meaningObserver.observe(preview);
    document.fonts.ready.then(() => fitMeaningPreview(preview));
}

async function copyText(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (_) { /* Try the selection-based fallback if clipboard permission is unavailable. */ }
    const selected = document.activeElement;
    const field = element('textarea', 'av-copy-field');
    field.value = text;
    field.readOnly = true;
    const dialog = document.querySelector('#av-share-dialog');
    (dialog?.open ? dialog : document.body).append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { /* No programmatic clipboard access. */ }
    field.remove();
    selected?.focus();
    return copied;
}

function messageUrl(item) {
    if (item.signature) return signatureAddress('/pages/amrutvani/sant/jayanti-punyatithi.html', item).href;
    const address = new URL(location.pathname, location.origin);
    address.hash = `av-message-${item.id}`;
    return address.href;
}

function openShareDialog(item) {
    const shareText = `${messageText(item)}\n${messageUrl(item)}`;
    const dialog = document.querySelector('#av-share-dialog');
    document.querySelector('#av-share-text').value = shareText;
    document.querySelector('#av-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    dialog.showModal();
}

async function shareMessage(item, designId) {
    const text = messageText(item);
    const url = messageUrl(item);
    if (navigator.share) {
        let payload = { title: item.title, text, url };
        // Native file sharing is available on some devices; the message and permanent link work on others.
        if (navigator.canShare) {
            try {
                const canvas = await renderStatus(item, { designId });
                let blob;
                try { blob = await canvasPng(canvas); }
                finally { canvas.width = canvas.height = 0; }
                const file = new File([blob], `${item.id}.png`, { type: 'image/png' });
                const filePayload = { title: item.title, text, files: [file] };
                if (navigator.canShare(filePayload)) payload = filePayload;
            } catch (_) { /* Share the message and page link if the image cannot be loaded. */ }
        }
        try {
            await navigator.share(payload);
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;
        }
    }
    openShareDialog(item);
}

function messageCard(item, design) {
    const card = element('article', 'av-card');
    card.id = `av-message-${item.id}`;
    card.dataset.messageId = item.id;
    card.dataset.design = design.id;
    if (item.categories) card.dataset.categories = item.categories.join(' ');
    if (item.signature) {
        card.dataset.signature = 'true';
    }
    card.dataset.kind = item.kind;
    card.dataset.author = item.author;
    if (item.source) card.dataset.source = item.source;
    if (item.sourceUrl) card.dataset.sourceUrl = item.sourceUrl;
    if (item.meaning) card.dataset.hasMeaning = 'true';
    if (item.meaningSource) card.dataset.meaningSource = item.meaningSource;
    if (item.gitaRef) card.dataset.gitaRef = item.gitaRef;
    if (item.gitaRef) card.dataset.title = item.title;

    const preview = element('div', 'av-preview');
    preview.dataset.frame = design.frame;
    // The HTML preview and PNG renderer share the approved palette. Use neutral token names so the shared theme adapter retains the design colors.
    preview.style.setProperty('--av-preview-base', design.base);
    preview.style.setProperty('--av-preview-copy', design.ink);
    preview.style.setProperty('--av-preview-metal', design.accent);
    const content = element('div', 'av-preview-content');
    const reference = gitaReference(item);
    const heading = element('h3', 'av-preview-title', reference || item.title);
    if ((reference || item.signature) && item.sourceUrl) {
        const link = element('a', '', reference || item.title);
        link.href = item.sourceUrl;
        link.title = item.source || reference;
        heading.replaceChildren(link);
    }
    heading.id = `${card.id}-title`;
    card.setAttribute('aria-labelledby', heading.id);
    const quotation = element(item.kind === 'traditional' ? 'blockquote' : 'p', 'av-preview-quote', item.text);
    if (reference) quotation.lang = 'sa';
    if (item.kind === 'traditional' && item.sourceUrl) quotation.setAttribute('cite', item.sourceUrl);
    if (item.signature && item.eventTag) content.append(element('p', 'av-signature-event', item.eventTag));
    content.append(heading, quotation);
    if (item.signature && item.greeting) content.append(element('p', 'av-signature-greeting', item.greeting));
    if (item.meaning) {
        const meaning = element('p', 'av-preview-meaning', item.meaning);
        meaning.lang = 'mr';
        content.append(meaning);
    }
    const author = visibleStatusAuthor(item);
    if (author && !reference && !item.signature) content.append(element('p', 'av-preview-author', author));
    if (item.source && !reference && !item.signature) {
        const source = element('cite', 'av-preview-source');
        if (item.sourceUrl) {
            const link = element('a', '', item.source);
            link.href = item.sourceUrl;
            source.append(link);
        } else source.textContent = item.source;
        content.append(source);
    }
    const branding = element('div', 'av-preview-brand');
    branding.append(...statusBranding.map(line => element('span', '', line)));
    preview.append(content, branding);

    const actions = element('div', 'av-message-actions');
    for (const [action, style, label] of [
        ['download', 'av-primary', '↓ स्टेटस चित्र डाउनलोड'],
        ['share', 'av-card-link', '↗ शेअर करा'],
        ['copy', 'av-card-link', 'मजकूर कॉपी करा']
    ]) {
        const button = element('button', style, label);
        button.type = 'button';
        button.dataset.action = action;
        actions.append(button);
    }
    card.append(preview, actions);
    if (item.meaningSource || reference || item.signature) {
        const attribution = element('p', 'av-visually-hidden', [(reference || item.signature) && item.source, item.meaningSource, item.eventLabel].filter(Boolean).join(' · '));
        attribution.id = `${card.id}-attribution`;
        card.setAttribute('aria-describedby', attribution.id);
        card.append(attribution);
    }
    bindMessageActions(card, item, design);
    return card;
}

function bindMessageActions(card, item, design) {
    if (item.meaning) observeMeaningPreview(card);
    const download = card.querySelector('[data-action="download"]');
    const share = card.querySelector('[data-action="share"]');
    const copy = card.querySelector('[data-action="copy"]');
    download.addEventListener('click', async () => {
        try {
            const { openStatusSizeDialog } = await import('./status-size-dialog.js');
            openStatusSizeDialog(item, design.id, '', download);
        } catch (error) {
            console.error(error);
            feedback('चित्राचा आकार निवडता आला नाही. पुन्हा प्रयत्न करा.');
        }
    });
    share.addEventListener('click', () => shareMessage(item, design.id));
    copy.addEventListener('click', async () => {
        if (await copyText(messageText(item))) feedback('संदेश कॉपी झाला.');
        else {
            openShareDialog(item);
            feedback('मजकूर निवडून कॉपी करा.');
        }
    });
    for (const button of [download, share, copy]) button.disabled = false;
    if (!item.signature && ['ashadhi', 'kartiki-ekadashi', 'pandharpur-wari', 'diwali'].includes(main.dataset.collectionId)) {
        const studio = element('a', 'av-card-link av-gallery-studio', 'स्टेटस स्टुडिओ →');
        const url = new URL('/pages/amrutvani/status-studio.html', location.origin);
        url.searchParams.set('quote', item.id);
        url.searchParams.set('design', design.id);
        studio.href = url.href;
        card.querySelector('.av-message-actions').append(studio);
    }
}

function initializeHome(data) {
    const params = new URLSearchParams(location.search);
    const oldCategory = data.categories.find(item => item.id === params.get('category'));
    const oldCollection = [...data.saints, ...data.festivals, ...(data.deities || [])].find(item => item.id === params.get('collection'));
    if (oldCollection || oldCategory || params.has('q') || location.hash === '#av-gallery' || location.hash.startsWith('#av-message-')) {
        const destination = new URL(oldCollection?.url || oldCategory?.url || galleryUrl, location.origin);
        if (params.has('q')) destination.searchParams.set('q', params.get('q'));
        destination.hash = location.hash;
        location.replace(destination);
        return;
    }
    const grid = document.querySelector('#av-category-grid');
    if (!grid.children.length) grid.append(...data.categories.map(item => collectionLink(item, 'category')));
}

function initializeCollection(data) {
    const { categories, saints, festivals, messages } = data;
    const { collectionKind: kind, collectionId: id } = main.dataset;
    const scope = messages.filter(item => kind === 'all' || (kind === 'category' ? item.categories.includes(id) : item.collection === id));
    if (!scope.length) throw new Error('No messages for this collection');
    const applicable = categories.filter(category => category.id !== id && scope.some(item => item.categories.includes(category.id)));

    // Legacy, not-yet-generated collection pages keep their approved dynamic layout.
    const related = id === 'saints' ? saints : id === 'festivals' ? festivals : id === 'deities' ? (data.deities || []) : id === 'anniversary' ? saints.filter(saint => scope.some(item => item.collection === saint.id)) : [];
    if (kind === 'category' && related.length) {
        document.querySelector('#av-related-title').textContent = id === 'festivals' ? 'सणांचे शुभेच्छा संग्रह' : id === 'deities' ? 'देवदेवतांचे स्वतंत्र संग्रह' : 'संतांचे स्वतंत्र संग्रह';
        document.querySelector('#av-related-grid').append(...related.map(item => collectionLink(item, id === 'festivals' ? 'festival' : id === 'deities' ? 'deity' : 'saint')));
        document.querySelector('#av-related').hidden = false;
    }
    const filters = document.querySelector('#av-filters');
    const filterButtons = [{ id: '', title: 'सर्व' }, ...applicable].map(item => {
        const button = element('button', 'av-filter', item.title);
        button.type = 'button';
        button.dataset.category = item.id;
        return button;
    });
    filters.append(...filterButtons);
    filters.hidden = !applicable.length;
    const entries = scope.map(item => ({
        item,
        design: statusDesigns[messages.indexOf(item) % statusDesigns.length],
        labels: categories.filter(category => item.categories.includes(category.id)).map(category => category.title).join(' ')
    }));
    setupGallery(entries, filterButtons);
}

function initializeStaticCollection() {
    // Generated pages already contain full HTML quotations, attribution and internal links.
    // Hydrate those exact cards from their data attributes; collection browsing needs no JSON request.
    const entries = Array.from(document.querySelectorAll('#av-cards .av-card, #av-text-records .av-record'), card => {
        const item = {
            id: card.dataset.messageId,
            kind: card.dataset.kind,
            title: card.dataset.title || card.querySelector('.av-preview-title').textContent,
            text: card.querySelector('.av-preview-quote').textContent,
            meaning: card.querySelector('.av-preview-meaning')?.textContent,
            gitaRef: card.dataset.gitaRef,
            meaningSource: card.dataset.meaningSource,
            author: card.dataset.author,
            source: card.dataset.source,
            sourceUrl: card.dataset.sourceUrl,
            categories: card.dataset.categories.split(' ')
        };
        const design = statusDesigns.find(preset => preset.id === card.dataset.design);
        if (!design) throw new Error('Unknown static card design');
        const interactive = card.classList.contains('av-card');
        if (interactive) bindMessageActions(card, item, design);
        return { item, design, card: interactive ? card : undefined, record: interactive ? undefined : card, labels: card.dataset.searchLabels };
    });
    if (!entries.length) throw new Error('No messages for this collection');
    setupGallery(entries, Array.from(document.querySelectorAll('#av-filters .av-filter')));
}

function archiveRecord(item) {
    const record = element('article', 'av-record');
    const reference = gitaReference(item);
    const title = element('h3', 'av-preview-title', reference || item.title);
    if (reference && item.sourceUrl) {
        const link = element('a', '', reference);
        link.href = item.sourceUrl;
        title.replaceChildren(link);
    }
    const quote = element(item.kind === 'traditional' ? 'blockquote' : 'p', 'av-preview-quote', item.text);
    if (reference) quote.lang = 'sa';
    if (item.sourceUrl && item.kind === 'traditional') quote.setAttribute('cite', item.sourceUrl);
    record.append(title, quote);
    if (item.meaning) record.append(element('p', 'av-preview-meaning', item.meaning));
    const author = visibleStatusAuthor(item);
    if (author && !reference) record.append(element('p', 'av-preview-author', author));
    if (item.source && !reference) {
        const source = element('cite', 'av-preview-source');
        if (item.sourceUrl) {
            const link = element('a', '', item.source);
            link.href = item.sourceUrl;
            source.append(link);
        } else source.textContent = item.source;
        record.append(source);
    }
    if (item.meaningSource || reference) record.append(element('p', 'av-visually-hidden', [reference && item.source, item.meaningSource].filter(Boolean).join(' · ')));
    return record;
}

function setArchiveVisibility(entry, active) {
    if (!entry.record) return;
    const id = `${active ? 'av-text' : 'av-message'}-${entry.item.id}`;
    entry.record.hidden = active;
    entry.record.id = id;
    entry.record.querySelector('.av-preview-title').id = `${id}-title`;
    entry.record.setAttribute('aria-labelledby', `${id}-title`);
    const attribution = entry.record.querySelector('.av-visually-hidden');
    if (attribution) {
        attribution.id = `${id}-attribution`;
        entry.record.setAttribute('aria-describedby', attribution.id);
    }
}

function setupGallery(entries, filterButtons) {
    const gallery = document.querySelector('#av-cards');
    const search = document.querySelector('#av-search');
    const reset = document.querySelector('#av-reset');
    const results = document.querySelector('#av-result-count');
    const params = new URLSearchParams(location.search);
    let filter = filterButtons.some(button => button.dataset.category === params.get('filter')) ? params.get('filter') : '';
    let page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1);
    let visible = entries.filter(entry => entry.card);
    const archive = document.querySelector('#av-text-records');
    let pagination = document.querySelector('#av-gallery-pagination');
    if (!pagination && entries.length > PAGE_SIZE) {
        pagination = element('nav', 'av-signature-pagination');
        pagination.id = 'av-gallery-pagination';
        pagination.setAttribute('aria-label', 'संदेशांची पृष्ठे');
        for (const [id, text] of [['av-gallery-prev', '← मागील'], ['av-gallery-page', ''], ['av-gallery-next', 'पुढील २४ →']]) {
            const node = element(id === 'av-gallery-page' ? 'span' : 'button', id === 'av-gallery-page' ? '' : 'av-card-link', text);
            node.id = id;
            if (node.tagName === 'BUTTON') node.type = 'button';
            else node.setAttribute('role', 'status');
            pagination.append(node);
        }
        gallery.after(pagination);
    }
    const previous = document.querySelector('#av-gallery-prev');
    const next = document.querySelector('#av-gallery-next');
    const pageLabel = document.querySelector('#av-gallery-page');
    const pageSize = pagination ? PAGE_SIZE : entries.length;
    for (const entry of entries) {
        const { item, labels } = entry;
        entry.searchable = [item.title, item.text, item.meaning, item.author, item.source, item.gitaRef, item.meaningSource, labels].join(' ').normalize('NFC').toLocaleLowerCase('mr');
    }
    if (archive) {
        const firstRecords = document.createDocumentFragment();
        for (const entry of visible) {
            entry.record = archiveRecord(entry.item);
            setArchiveVisibility(entry, true);
            firstRecords.append(entry.record);
        }
        archive.prepend(firstRecords);
    }
    search.disabled = false;
    search.value = params.get('q') || '';

    function updateAddress() {
        const address = new URL(location.href);
        address.searchParams.delete('filter');
        address.searchParams.delete('q');
        address.searchParams.delete('page');
        if (filter) address.searchParams.set('filter', filter);
        if (search.value.trim()) address.searchParams.set('q', search.value.trim());
        if (page > 0) address.searchParams.set('page', String(page + 1));
        address.hash = '';
        history.replaceState(null, '', address);
    }

    function render(targetId = '') {
        const query = search.value.trim().normalize('NFC').toLocaleLowerCase('mr');
        let matching = entries.filter(({ item, searchable }) => {
            if (filter && !item.categories.includes(filter)) return false;
            return !query || searchable.includes(query);
        });
        if (targetId) {
            let index = matching.findIndex(entry => entry.item.id === targetId);
            if (index < 0 && entries.some(entry => entry.item.id === targetId)) {
                filter = ''; search.value = ''; matching = entries;
                index = matching.findIndex(entry => entry.item.id === targetId);
            }
            if (index >= 0) {
                page = Math.floor(index / pageSize);
                if (archive) archive.closest('details').open = false;
            }
        }
        const pages = Math.max(1, Math.ceil(matching.length / pageSize));
        page = Math.min(page, pages - 1);
        filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === filter)));
        results.textContent = `${number.format(matching.length)} संदेश`;
        reset.hidden = !filter && !search.value.trim();
        const selected = matching.slice(page * pageSize, (page + 1) * pageSize);
        const selectedSet = new Set(selected);
        for (const entry of visible) if (!selectedSet.has(entry)) {
            if (entry.item.meaning) meaningObserver.unobserve(entry.card.querySelector('.av-preview'));
            entry.card.remove();
            entry.card = undefined;
            setArchiveVisibility(entry, false);
        }
        const cards = selected.map(entry => {
            if (!entry.card) {
                setArchiveVisibility(entry, true);
                entry.card = messageCard(entry.item, entry.design);
            }
            return entry.card;
        });
        if (gallery.children.length !== cards.length || cards.some((card, index) => gallery.children[index] !== card)) {
            gallery.replaceChildren(...cards);
        }
        visible = selected;
        if (!cards.length) gallery.replaceChildren(element('p', 'av-empty', 'या शोधाशी जुळणारे संदेश सापडले नाहीत. दुसरा शब्द वापरून पाहा.'));
        if (pagination) {
            pagination.hidden = pages <= 1;
            previous.disabled = page === 0;
            next.disabled = page + 1 >= pages;
            pageLabel.textContent = `पृष्ठ ${number.format(page + 1)} / ${number.format(pages)}`;
        }
    }

    filterButtons.forEach(button => {
        button.disabled = false;
        button.addEventListener('click', () => {
            filter = button.dataset.category;
            page = 0;
            render();
            updateAddress();
        });
    });
    search.addEventListener('input', () => { page = 0; render(); updateAddress(); });
    for (const [button, delta] of [[previous, -1], [next, 1]]) button?.addEventListener('click', () => {
        page += delta;
        render(); updateAddress();
        gallery.scrollIntoView({ block: 'start' });
        // Keep keyboard focus in the results after the initiating button moves off-screen.
        gallery.querySelector('[data-action="download"]')?.focus({ preventScroll: true });
    });
    reset.addEventListener('click', () => {
        filter = '';
        search.value = '';
        page = 0;
        updateAddress();
        render();
        search.focus();
    });
    document.querySelector('#av-share-copy').addEventListener('click', async () => {
        const field = document.querySelector('#av-share-text');
        if (await copyText(field.value)) {
            document.querySelector('#av-share-dialog').close();
            feedback('संदेश आणि दुवा कॉपी झाला.');
        } else {
            field.select();
            feedback('मजकूर निवडून कॉपी करा.');
        }
    });
    const target = location.hash.startsWith('#av-message-') ? location.hash.slice('#av-message-'.length) : '';
    render(target);
    if (location.hash === '#av-gallery' || location.hash.startsWith('#av-message-')) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
    if (pagination) window.addEventListener('hashchange', () => {
        if (location.hash.startsWith('#av-message-')) {
            render(location.hash.slice('#av-message-'.length));
            document.getElementById(location.hash.slice(1))?.scrollIntoView();
        }
    });
}

async function initialize() {
    if (main.dataset.staticCollection === 'true') {
        initializeStaticCollection();
        const signatures = document.querySelector('#av-signatures');
        if (signatures) {
            const { initializeSignatureGallery } = await import('./signature-gallery.js');
            initializeSignatureGallery(signatures, messageCard);
        }
        return;
    }
    // The landing page has real links in HTML. Only legacy deep links need data.
    if (!main.dataset.collectionKind && document.querySelector('#av-category-grid')?.children.length &&
        !location.search && location.hash !== '#av-gallery' && !location.hash.startsWith('#av-message-')) return;
    const data = await loadJson(main.dataset.collectionKind ? '/data/amrutvani/collections.json' : '/data/amrutvani/collection-index.json');
    if (main.dataset.collectionKind) initializeCollection(data);
    else initializeHome(data);
}

initialize().catch(error => {
    console.error(error);
    const container = document.querySelector('#av-cards') || document.querySelector('#av-category-grid');
    if (main.dataset.staticCollection === 'true' && container.querySelector('.av-card')) {
        feedback('संग्रहातील कृती सुरू झाल्या नाहीत. कृपया पृष्ठ पुन्हा उघडा.');
    } else container.replaceChildren(element('p', 'av-empty', 'संग्रह लोड झाला नाही. कृपया पृष्ठ पुन्हा उघडा.'));
});
