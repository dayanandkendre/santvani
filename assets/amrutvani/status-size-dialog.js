import { statusSizes, downloadStatus } from './status-renderer.js';

let dialog;
let activeRequest;
let trigger;

function createDialog() {
    const modal = document.createElement('dialog');
    modal.className = 'av-size-dialog';
    modal.setAttribute('aria-labelledby', 'av-size-title');
    const options = statusSizes.map(size => `<label class="av-size-option"><input type="radio" name="av-size" value="${size.id}" ${size === statusSizes[0] ? 'checked' : ''}><span><strong>${size.width} × ${size.height}</strong><small>${size.label}</small></span></label>`).join('');
    modal.innerHTML = `<div class="av-size-head"><h2 id="av-size-title">चित्राचा आकार निवडा</h2><button class="av-card-link" type="button" data-close aria-label="बंद करा">×</button></div><form><fieldset><legend class="av-size-legend">HD PNG आकार</legend><div class="av-size-options">${options}</div></fieldset><button class="av-primary av-size-submit" type="submit">↓ PNG डाउनलोड</button><p class="av-muted" data-status role="status"></p></form>`;
    const form = modal.querySelector('form');
    const submit = form.querySelector('button');
    const close = modal.querySelector('[data-close]');
    const status = modal.querySelector('[data-status]');
    let busy = false;
    close.addEventListener('click', () => modal.close());
    modal.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
    modal.addEventListener('close', () => { trigger?.focus(); });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!activeRequest || busy) return;
        const size = statusSizes.find(option => option.id === new FormData(form).get('av-size'));
        if (!size) return;
        busy = true; submit.disabled = true; close.disabled = true;
        form.querySelectorAll('input').forEach(input => input.disabled = true);
        status.textContent = 'HD चित्र तयार होत आहे…';
        try {
            await downloadStatus(activeRequest.item,size,activeRequest.designId,activeRequest.background);
            modal.close();
        } catch (error) {
            console.error(error);
            status.textContent = 'चित्र तयार झाले नाही. कृपया पुन्हा प्रयत्न करा.';
        } finally {
            busy = false; submit.disabled = false; close.disabled = false;
            form.querySelectorAll('input').forEach(input => input.disabled = false);
        }
    });
    document.body.append(modal);
    return modal;
}

export function openStatusSizeDialog(item, designId, background = '', triggerElement = document.activeElement) {
    if (!dialog) dialog = createDialog();
    if (dialog.open) return;
    activeRequest = { item, designId, background };
    trigger = triggerElement;
    dialog.querySelector('form').reset();
    dialog.querySelector('[data-status]').textContent = '';
    dialog.showModal();
}
