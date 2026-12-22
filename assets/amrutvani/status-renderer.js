export const statusSizes = [
    { id: '1080x1080', width: 1080, height: 1080, label: 'चौकोनी · 1:1' },
    { id: '1080x1920', width: 1080, height: 1920, label: 'स्टेटस · 9:16' },
    { id: '1080x1350', width: 1080, height: 1350, label: 'पोर्ट्रेट · 4:5' },
    { id: '1920x1080', width: 1920, height: 1080, label: 'लँडस्केप · 16:9' }
];

// Shared dark typography palettes for static HTML, gallery and Canvas.
export const statusDesigns = [
    { id: 'maroon', name: 'Maroon', base: '#35121E', ink: '#FFF0DA', accent: '#EBC17A', frame: 'corners' },
    { id: 'navy', name: 'Navy', base: '#12243B', ink: '#EAF3FF', accent: '#A7C5EE', frame: 'minimal' },
    { id: 'emerald', name: 'Emerald', base: '#102E27', ink: '#E8F7DE', accent: '#B8D888', frame: 'double' },
    { id: 'purple', name: 'Purple', base: '#291B3F', ink: '#F5E9FF', accent: '#D6B0FF', frame: 'corners' },
    { id: 'saffron', name: 'Saffron', base: '#3F210D', ink: '#FFF0D2', accent: '#FFC46B', frame: 'minimal' },
    { id: 'teal', name: 'Teal', base: '#102D35', ink: '#DFF9FA', accent: '#8BDFDC', frame: 'double' },
    { id: 'black', name: 'Black', base: '#161616', ink: '#FFF1CF', accent: '#DBB55C', frame: 'corners' },
    { id: 'wine', name: 'Wine', base: '#381625', ink: '#FFE7EF', accent: '#F5ADC5', frame: 'minimal' },
    { id: 'coffee', name: 'Coffee', base: '#2F1B12', ink: '#FAEBD7', accent: '#DAB784', frame: 'double' }
];

export const statusBranding = ['अमृतवाणी', 'santvani.co.in'];

export function gitaReference(item) {
    return item.gitaRef ? `श्रीमद्भगवद्गीता • ${item.gitaRef}` : '';
}

export function statusMessageText(item) {
    if (item.signature) return [item.eventTag, item.author, item.text, item.greeting, item.source, item.sourceUrl].filter(Boolean).join('\n');
    return [item.text, item.meaning, gitaReference(item) || item.author,
        item.source, item.meaningSource, item.gitaRef && item.sourceUrl].filter(Boolean).join('\n');
}

export function visibleStatusAuthor(item) {
    const ownOriginal = item.kind === 'original' && ['संतवाणी • नवी रचना', 'संतवाणी • नमुना नवी रचना'].includes(item.author);
    return ownOriginal ? '' : (item.author || '');
}

let fontPromise;
function font(size, family = 'AV Akshar', weight = 400) {
    return `${weight} ${size}px "${family}"`;
}

function loadFonts() {
    if (!fontPromise) {
        // Load each real CSS face, including Light and Medium, before measuring or drawing any text.
        const sample = 'अमृतवाणी श्रद्धा ज्ञानेश्वर कृपा संतवाणी santvani.co.in';
        const faces = [font(28, 'AV Akshar', 300), font(28), font(28, 'AV Akshar', 500), font(28, 'AV Rozha One')];
        fontPromise = Promise.all(faces.map(async face => {
            const loaded = await document.fonts.load(face, sample);
            if (!loaded.length || loaded.some(entry => entry.status !== 'loaded')) throw new Error(`Font not loaded: ${face}`);
        })).catch(error => {
            fontPromise = undefined;
            throw error;
        });
    }
    return fontPromise;
}

function wrap(context, text, textFont, width) {
    context.font = textFont;
    const lines = [];
    for (const paragraph of text.split('\n')) {
        let line = '';
        for (const word of paragraph.trim().split(/\s+/)) {
            const next = line ? `${line} ${word}` : word;
            if (line && context.measureText(next).width > width) {
                lines.push(line);
                line = word;
            } else line = next;
        }
        lines.push(line);
    }
    return { lines, font: textFont, fits: lines.every(line => context.measureText(line).width <= width) };
}

function layout(context, item, width, height) {
    const source = item.source && item.source !== 'sant-subhashite' ? item.source : '';
    const horizontal = width > height;
    const heading = item.title || '';
    // A shared coordinate system uses the shorter edge as 1080 logical units. Only text layout changes with the aspect ratio.
    const reference = gitaReference(item);
    const definitions = (item.signature ? [
        { text: item.eventTag, size: 30, family: 'AV Akshar', weight: 400, lineHeight: 1.4, role: 'accent', gap: 20 },
        { text: item.author, size: 54, family: 'AV Rozha One', weight: 400, lineHeight: 1.35, role: 'accent', gap: 30 },
        { text: item.text, size: 69, family: 'AV Akshar', weight: 400, lineHeight: 1.45, role: 'ink', gap: 28 },
        { text: item.greeting, size: 43, family: 'AV Akshar', weight: 500, lineHeight: 1.4, role: 'accent', gap: 0 }
    ] : reference ? [
        { text: reference, size: 37, family: 'AV Rozha One', weight: 400, lineHeight: 1.35, role: 'accent', gap: 28 },
        { text: item.text, size: 61, family: 'AV Akshar', weight: 500, language: 'sa', lineHeight: 1.38, role: 'ink', gap: 21 },
        { text: item.meaning, size: 44, family: 'AV Akshar', weight: 400, lineHeight: 1.4, role: 'ink', gap: 0 }
    ] : [
        { text: heading, size: 34, family: 'AV Rozha One', weight: 400, lineHeight: 1.35, role: 'accent', gap: 33 },
        { text: item.text, size: item.meaning ? 65 : horizontal ? 80 : 76, family: 'AV Akshar', weight: 400, lineHeight: 1.42, role: 'ink', gap: 34 },
        { text: item.meaning || '', size: 36, family: 'AV Akshar', weight: 400, lineHeight: 1.5, role: 'ink', gap: 30 },
        { text: visibleStatusAuthor(item), size: 33, family: 'AV Akshar', weight: 300, lineHeight: 1.35, role: 'accent', gap: 12 },
        { text: source, size: 27, family: 'AV Akshar', weight: 300, lineHeight: 1.4, role: 'accent', gap: 0 }
    ]).filter(block => block.text);
    for (let scale = 1; scale >= .32; scale -= .04) {
        const blocks = definitions.map(block => {
            const size = block.size * scale;
            context.lang = block.language || 'mr';
            const wrapped = wrap(context, block.text, font(size, block.family, block.weight), width);
            const lineHeight = size * block.lineHeight;
            return { ...wrapped, language: block.language || 'mr', role: block.role, size, lineHeight, height: wrapped.lines.length * lineHeight, gap: block.gap * scale };
        });
        const total = blocks.reduce((sum, block, index) => sum + block.height + (index === blocks.length - 1 ? 0 : block.gap), 0);
        if (total <= height && blocks.every(block => block.fits)) return { blocks, total };
    }
    throw new Error('The full message cannot fit the selected layout');
}

function loadBackground(path) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Could not load the selected background'));
        image.src = path;
    });
}

function drawFrame(context, width, height, design) {
    context.strokeStyle = design.accent;
    context.lineWidth = 2;
    if (design.frame === 'double') {
        context.strokeRect(27, 27, width - 54, height - 54);
        context.globalAlpha = .36;
        context.strokeRect(40, 40, width - 80, height - 80);
        context.globalAlpha = 1;
    } else if (design.frame === 'corners') {
        const inset = 36, length = 94;
        for (const [x,y,dx,dy] of [[inset,inset,1,1],[width-inset,inset,-1,1],[inset,height-inset,1,-1],[width-inset,height-inset,-1,-1]]) {
            context.beginPath(); context.moveTo(x, y + dy * length); context.lineTo(x,y); context.lineTo(x + dx * length,y); context.stroke();
            context.strokeRect(x - dx * 4, y - dy * 4, 8, 8);
        }
        context.globalAlpha = .28;
        context.strokeRect(27, 27, width - 54, height - 54);
        context.globalAlpha = 1;
    } else {
        context.globalAlpha = .45;
        context.strokeRect(35, 35, width - 70, height - 70);
        context.globalAlpha = 1;
        context.beginPath(); context.moveTo(width / 2 - 42, 35); context.lineTo(width / 2 + 42, 35); context.stroke();
    }
}

function ornament(context, x, y, color) {
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(x - 84,y); context.lineTo(x - 15,y); context.moveTo(x + 15,y); context.lineTo(x + 84,y); context.stroke();
    context.fillStyle = color;
    context.beginPath(); context.moveTo(x,y - 7); context.lineTo(x + 7,y); context.lineTo(x,y + 7); context.lineTo(x - 7,y); context.closePath(); context.fill();
}

export async function renderStatus(item, {width = 1080, height = 1080, designId = statusDesigns[0].id, background = ''} = {}) {
    const design = statusDesigns.find(entry => entry.id === designId) || statusDesigns[0];
    const [photo] = await Promise.all([background && !item.signature ? loadBackground(background) : Promise.resolve(null), loadFonts()]);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d');
    const unit = Math.min(width,height) / 1080;
    const w = width / unit, h = height / unit;
    context.scale(unit,unit);
    context.lang = 'mr';
    context.letterSpacing = '0px';
    context.fontKerning = 'normal';
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = design.base; context.fillRect(0,0,w,h);
    if (photo) {
        // Keep the optional Studio photograph proportional, with the preset palette providing text contrast.
        const scale = Math.min(w / photo.naturalWidth, h / photo.naturalHeight);
        const pw = photo.naturalWidth * scale, ph = photo.naturalHeight * scale;
        context.globalAlpha = .22;
        context.drawImage(photo,(w-pw)/2,(h-ph)/2,pw,ph);
        context.globalAlpha = 1;
    }
    drawFrame(context,w,h,design);
    const margin = 93;
    const top = 110, bottom = h - 145;
    const fitted = layout(context,item,w - margin * 2,bottom-top);
    let y = top + (bottom-top-fitted.total)/2;
    if (!item.signature) ornament(context,w/2,72,design.accent);
    for (const block of fitted.blocks) {
        context.lang = block.language;
        context.font = block.font; context.fillStyle = design[block.role];
        for (const line of block.lines) {
            context.fillText(line,w/2,y + block.lineHeight/2);
            y += block.lineHeight;
        }
        y += block.gap;
    }
    context.lang = 'mr';
    context.fillStyle = design.accent;
    context.font = font(28, 'AV Rozha One');
    context.fillText(statusBranding[0], w / 2, h - 95);
    context.font = font(22, 'AV Rozha One');
    context.fillText(statusBranding[1], w / 2, h - 63);
    return canvas;
}

export function canvasPng(canvas) {
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png'));
}

export async function downloadStatus(item, size, designId, background = '') {
    const canvas = await renderStatus(item, { width: size.width, height: size.height, designId, background });
    let blob;
    try { blob = await canvasPng(canvas); }
    finally { canvas.width = canvas.height = 0; }
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `santvani-${item.id}-${size.id}.png`;
    try { document.body.append(link); link.click(); }
    finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(href), 30000);
    }
}
