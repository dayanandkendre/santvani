import { statusBranding } from './status-renderer.js';
import { readSubhashiteQuote } from './subhashite-source.js';

const size = 600;
const resolution = 3;
const margin = 50;
const contentWidth = size - margin * 2;
const contentTop = 102;
const contentBottom = 525;
const themes = {
    dark: { background: '#0d0d0d', border: '#ffb703', title: '#ffffff', meaning: '#d1c7bd', accent: '#ffb703', badge: '#20190c' },
    light: { background: '#fff9ee', border: '#b87a42', title: '#33251c', meaning: '#675447', accent: '#875500', badge: '#f8ead5' }
};
let fontPromise;

function loadFonts() {
    if (!fontPromise) {
        const fonts = [
            new FontFace('Subhashite Eczar', 'url(/assets/amrutvani/eczar.ttf)'),
            new FontFace('Subhashite Mukta', 'url(/assets/amrutvani/mukta.ttf)')
        ];
        fontPromise = Promise.all(fonts.map(async font => {
            document.fonts.add(await font.load());
        })).catch(error => {
            fontPromise = undefined;
            throw error;
        });
    }
    return fontPromise;
}

function wrap(context, text, font) {
    context.font = font;
    const lines = [];
    for (const paragraph of text.split('\n')) {
        let line = '';
        for (const word of paragraph.trim().split(/\s+/)) {
            const next = line ? `${line} ${word}` : word;
            if (line && context.measureText(next).width > contentWidth) {
                lines.push(line);
                line = word;
            } else line = next;
        }
        lines.push(line);
    }
    return { lines, font, fits: lines.every(line => context.measureText(line).width <= contentWidth) };
}

function layoutText(context, quote) {
    // Fit both full texts together without clipping or cutting Devanagari words.
    const gap = 26;
    for (let scale = 1; scale >= .5; scale -= .05) {
        const titleSize = 30 * scale;
        const meaningSize = 19 * scale;
        const quotation = wrap(context, quote.text, `${titleSize}px "Subhashite Eczar"`);
        const meaning = wrap(context, quote.meaning, `${meaningSize}px "Subhashite Mukta"`);
        quotation.lineHeight = titleSize * 1.48;
        meaning.lineHeight = meaningSize * 1.5;
        const height = quotation.lines.length * quotation.lineHeight + gap + meaning.lines.length * meaning.lineHeight;
        if (quotation.fits && meaning.fits && height <= contentBottom - contentTop) {
            return { quotation, meaning, gap, height };
        }
    }
    throw new Error('Quotation is too long for the square layout');
}

function drawLines(context, layout, y, color) {
    context.font = layout.font;
    context.fillStyle = color;
    context.textAlign = 'left';
    for (const line of layout.lines) {
        context.fillText(line, margin, y);
        y += layout.lineHeight;
    }
    return y;
}

export async function renderSubhashiteSquare(quote, theme = 'dark') {
    await loadFonts();
    const palette = themes[theme] || themes.dark;
    const canvas = document.createElement('canvas');
    canvas.width = size * resolution;
    canvas.height = size * resolution;
    const context = canvas.getContext('2d');
    context.scale(resolution, resolution);
    context.fillStyle = palette.background;
    context.fillRect(0, 0, size, size);
    context.strokeStyle = palette.border;
    context.lineWidth = 2;
    context.strokeRect(1, 1, size - 2, size - 2);
    context.lang = 'mr';
    context.textBaseline = 'top';

    context.font = '18px "Subhashite Mukta"';
    const badgeWidth = Math.min(contentWidth, context.measureText(quote.author).width + 30);
    const badgeX = size - margin - badgeWidth;
    context.beginPath();
    context.roundRect(badgeX, 37, badgeWidth, 42, 21);
    context.fillStyle = palette.badge;
    context.fill();
    context.strokeStyle = palette.border;
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = palette.accent;
    context.textAlign = 'center';
    context.fillText(quote.author, badgeX + badgeWidth / 2, 47, badgeWidth - 22);

    const layout = layoutText(context, quote);
    let y = contentTop + (contentBottom - contentTop - layout.height) / 2;
    y = drawLines(context, layout.quotation, y, palette.title);
    context.beginPath();
    context.setLineDash([5, 5]);
    context.strokeStyle = palette.border;
    context.moveTo(margin, y + layout.gap / 2 - 3);
    context.lineTo(size - margin, y + layout.gap / 2 - 3);
    context.stroke();
    context.setLineDash([]);
    drawLines(context, layout.meaning, y + layout.gap, palette.meaning);

    context.textAlign = 'center';
    context.fillStyle = palette.accent;
    context.font = '16px "Subhashite Eczar"';
    context.fillText(statusBranding[0], size / 2, 544);
    context.font = '12px "Subhashite Mukta"';
    context.fillText(statusBranding[1], size / 2, 566);
    return canvas;
}

async function downloadSquare(cardId) {
    const card = document.getElementById(cardId);
    const button = card?.querySelector('button[onclick^="downloadSquare("]');
    if (!button || button.disabled) return;
    button.disabled = true;
    try {
        const quote = readSubhashiteQuote(card);
        const canvas = await renderSubhashiteSquare(quote, document.documentElement.dataset.theme);
        const blob = await new Promise((resolve, reject) => {
            canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png');
        });
        const href = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = href;
        link.download = `santvani-subhashit-${quote.id}.png`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(href), 30000);
    } catch (error) {
        console.error(error);
        alert('इमेज तयार झाली नाही. कृपया पुन्हा प्रयत्न करा.');
    } finally {
        button.disabled = false;
    }
}

window.downloadSquare = downloadSquare;
