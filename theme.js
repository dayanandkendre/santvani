/* Shared light/dark preference and palette adapter for legacy page styles. */
(function () {
    "use strict";
    const root = document.documentElement;
    const key = "santvani-theme";
    const sun = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>';
    const moon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13.6A9 9 0 0 1 10.4 3.1a9 9 0 1 0 10.5 10.5Z"/></svg>';
    const valid = value => value === "light" ? "light" : "dark";
    function storedTheme() {
        try { return valid(localStorage.getItem(key)); } catch (_) { return "dark"; }
    }
    let theme = storedTheme();
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"][data-light-color]');
    const darkThemeColor = themeColor?.content;
    function updateThemeColor() {
        if (themeColor) themeColor.content = theme === "light" ? themeColor.dataset.lightColor : darkThemeColor;
    }
    updateThemeColor();
    if (theme === "light") root.setAttribute("data-theme-pending", "");
    let toggle;
    let initialized = false;
    let observer;

    // Keep the original declaration as the variable fallback. No light tokens exist in dark mode,
    // so legacy colors—including inline !important declarations—retain their original dark values.
    const colorToken = /url\([^)]*\)|var\([^)]*\)|rgba?\([^)]*\)|#[0-9a-f]{3,8}\b|\b(?:white|black|gold|orange|red|yellow|gray|grey|blue|green|brown)\b/gi;
    const named = {white:[255,255,255],black:[0,0,0],gold:[255,215,0],orange:[255,165,0],red:[255,0,0],yellow:[255,255,0],gray:[128,128,128],grey:[128,128,128],blue:[0,0,255],green:[0,128,0],brown:[165,42,42]};
    const inkVariables = /^(?:--(?:bg-deep|bg-dark|bg-surface|card-bg|bg|card))\b/;
    function channels(token) {
        if (token[0] === "#") {
            let h = token.slice(1);
            if (h.length === 3 || h.length === 4) h = [...h].map(c => c+c).join("");
            if (h.length === 6 || h.length === 8) return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6),16)/255:1];
        }
        if (/^rgba?\(/i.test(token)) {
            const numbers = token.match(/[\d.]+%?/g);
            if (numbers && numbers.length >= 3) return numbers.map((part,index)=>part.endsWith("%")?parseFloat(part)*(index===3?.01:2.55):parseFloat(part));
        }
        return named[token.toLowerCase()] || null;
    }
    function paletteToken(token, role, gradientText) {
        if (/^url\(/i.test(token)) return token;
        if (/^var\(/i.test(token)) {
            if (role === "text" && inkVariables.test(token.slice(4))) return "var(--sv-on-gold, "+token+")";
            if (role === "background" && /^var\(--(?:royal-gold|text-gold|saffron|gold)(?:,|\))/.test(token)) return "var(--sv-warm-tint, "+token+")";
            return token;
        }
        const c = channels(token);
        if (!c) return token;
        const [r,g,b,a=1] = c;
        if (a===0) return token;
        const mx=Math.max(r,g,b), mn=Math.min(r,g,b);
        const light=(r*0.2126+g*0.7152+b*0.0722);
        const chromatic=mx-mn>35;
        const green=chromatic && g>r*1.12 && g>b*1.05;
        const blue=chromatic && b>r*1.12 && b>g*0.95;
        const warm=chromatic && r>=g*0.95 && r>b*1.15;
        let variable;
        if (role==="shadow") variable="--sv-shadow";
        else if (role==="border") variable=chromatic&&light>85?"--sv-border-strong":"--sv-border";
        else if (role==="text" || gradientText) {
            variable=green?"--sv-green-text":blue?"--sv-blue-text":warm?"--sv-heading":light>=130&&light<=215?"--sv-muted":"--sv-body";
        } else if (a<1) variable="--sv-soft-overlay";
        else if (light<75) variable=light<22?"--sv-background":"--sv-surface";
        else if (!chromatic || light>226) variable="--sv-surface";
        else variable=green?"--sv-green-tint":blue?"--sv-blue-tint":r>g*1.5?"--sv-rose-tint":"--sv-warm-tint";
        return "var("+variable+", "+token+")";
    }
    function roleOf(property) {
        if (/^(color|-webkit-text-fill-color|text-decoration-color|caret-color|fill|stroke)$/.test(property)) return "text";
        if (/^(background|background-color|background-image)$/.test(property)) return "background";
        if (/^(border|border-.+|outline|outline-color)$/.test(property) && !/(width|style|radius|image)$/.test(property)) return "border";
        if (/^(box-shadow|text-shadow)$/.test(property)) return "shadow";
        if (/^--(?!sv-)/.test(property)) {
            if (/bg|surface|card|panel|background/.test(property)) return "background";
            if (/border|line/.test(property)) return "border";
            if (/text|ink|fg|muted|gold|accent|heading/.test(property)) return "text";
        }
        return null;
    }
    function adaptDeclaration(style, selector = "") {
        if (!style || /(?:\.menu-overlay|\.gx-item\s+span|\.hero-bg-overlay|#splash-screen|\.lightbox-overlay|\.modal-backdrop)/i.test(selector)) return;
        const gradientText = style.getPropertyValue("background-clip")==="text" || style.getPropertyValue("-webkit-background-clip")==="text";
        for (const property of Array.from(style)) {
            const role=roleOf(property);
            if (!role) continue;
            const value=style.getPropertyValue(property);
            // Converted declarations keep the original fallback; do not recursively wrap it.
            if (!value || value.includes("var(--sv-") || (property.startsWith("--") && /^(--bg-deep|--bg-dark|--bg-surface|--card-bg|--text-white|--text-gold|--text-muted|--royal-gold|--saffron|--border-subtle|--gold-gradient|--primary-gradient|--shadow-royal|--bg|--card|--gold|--gold-soft|--gold-line|--muted)$/.test(property))) continue;
            const next=value.replace(colorToken,token=>paletteToken(token,role,gradientText&&role==="background"));
            if (next!==value) style.setProperty(property,next,style.getPropertyPriority(property));
        }
    }
    function adaptRules(rules) {
        for (const rule of rules) {
            if (rule.style) adaptDeclaration(rule.style,rule.selectorText || "");
            if (rule.cssRules) adaptRules(rule.cssRules);
        }
    }
    function adaptSheet(sheet) {
        try {
            if (!sheet || sheet.href && new URL(sheet.href,location.href).origin!==location.origin || sheet.href && new URL(sheet.href,location.href).pathname==="/theme.css") return;
            if (sheet.cssRules) adaptRules(sheet.cssRules);
        } catch (_) { /* Cross-origin font and third-party style sheets are outside site styling. */ }
    }
    function adaptElement(el) {
        if (!(el instanceof Element)) return;
        if (el.matches("style, link[rel=stylesheet]")) adaptSheet(el.sheet);
        if (el.hasAttribute("style")) adaptDeclaration(el.style,el.id?"#"+el.id:el.className?.baseVal || String(el.className));
        el.querySelectorAll("[style], style, link[rel=stylesheet]").forEach(child=>{
            if (child.hasAttribute("style")) adaptDeclaration(child.style,child.id?"#"+child.id:String(child.className));
            else adaptSheet(child.sheet);
        });
    }
    function adaptPage() {
        Array.from(document.styleSheets).forEach(adaptSheet);
        document.querySelectorAll("[style]").forEach(el=>adaptDeclaration(el.style,el.id?"#"+el.id:String(el.className)));
    }
    function watchDynamicStyles() {
        if (observer) return;
        observer=new MutationObserver(records=>{
            if (theme!=="light") return;
            for (const record of records) {
                if (record.type==="attributes" && record.target!==root) {
                    adaptDeclaration(record.target.style,record.target.id?"#"+record.target.id:String(record.target.className));
                } else {
                    if (record.target instanceof HTMLStyleElement) adaptSheet(record.target.sheet);
                    record.addedNodes.forEach(adaptElement);
                }
            }
        });
        observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["style"]});
    }
    function refreshButton() {
        if (!toggle) return;
        const light=theme==="light";
        toggle.innerHTML=light?moon:sun;
        toggle.setAttribute("aria-pressed",String(light));
        toggle.setAttribute("aria-label",light?"गडद थीम सुरू करा":"प्रकाशमान थीम सुरू करा");
        toggle.title=toggle.getAttribute("aria-label");
    }
    function applyTheme(value,save=false) {
        theme=valid(value);
        if (theme==="light") {
            try { adaptPage(); watchDynamicStyles(); } finally { root.removeAttribute("data-theme-pending"); }
        }
        root.dataset.theme=theme;
        updateThemeColor();
        if (save) try { localStorage.setItem(key,theme); } catch (_) { /* Preference remains for this page. */ }
        refreshButton();
    }
    function initialize() {
        if (initialized) return;
        initialized=true;
        const container=document.querySelector(".nav-container");
        const links=container?.querySelector(".nav-links");
        toggle=document.createElement("button");
        toggle.type="button";
        toggle.className="theme-toggle";
        toggle.addEventListener("click",()=>applyTheme(theme==="light"?"dark":"light",true));
        if (container && links) container.insertBefore(toggle,container.querySelector(".hamburger-toggle") || links);
        else { toggle.classList.add("theme-toggle-standalone"); document.body.appendChild(toggle); }
        try { applyTheme(theme); } finally { root.removeAttribute("data-theme-pending"); }
    }
    document.addEventListener("DOMContentLoaded",initialize,{once:true});
    document.addEventListener("load",event=>{if (theme==="light" && event.target instanceof HTMLLinkElement && event.target.rel==="stylesheet") adaptSheet(event.target.sheet);},true);
    window.addEventListener("storage",event=>{if (event.key===key && initialized) applyTheme(event.newValue);});
    window.addEventListener("pageshow",()=>{if (initialized && theme!==storedTheme()) applyTheme(storedTheme());});
})();
