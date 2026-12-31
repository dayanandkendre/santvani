# -*- coding: utf-8 -*-
"""
एकाच पानात तीच बॅनर इमेज दोनदा (वर आणि मध्ये) आली असेल तर दुसरी काढतो.
वापर (repo च्या मूळ फोल्डरमध्ये, VS Code टर्मिनल):
    python fix_duplicate_banner.py            -> फक्त तपासणी (काहीही बदलत नाही)
    python fix_duplicate_banner.py --apply    -> प्रत्यक्ष बदल (आधी .bak प्रत बनवते)
"""
import re, sys, glob, shutil, os
APPLY = '--apply' in sys.argv
BLOCK = re.compile(r'<div style="width: 100%; border-radius: 12px; overflow: hidden; margin-bottom: 35px; border: 1px solid #282828;">\s*<img src="([^"]+)"[^>]*>\s*</div>\s*', re.S)
changed = 0
for path in sorted(glob.glob('pages/blog/*.html') + glob.glob('pages/tirthakshetre/*.html')):
    s = open(path, encoding='utf-8').read()
    m0 = s.find('<main')
    if m0 < 0:
        continue
    head, body = s[:m0], s[m0:]
    seen, out, last, removed = set(), [], 0, []
    for m in BLOCK.finditer(body):
        src = m.group(1)
        if src in seen:
            out.append(body[last:m.start()]); last = m.end(); removed.append(src)
        else:
            seen.add(src)
    if not removed:
        continue
    out.append(body[last:])
    print(('सुधारले: ' if APPLY else 'सापडले:  ') + path + '  ->  ' + ', '.join(removed))
    changed += 1
    if APPLY:
        shutil.copy(path, path + '.bak')
        open(path, 'w', encoding='utf-8').write(head + ''.join(out))
print('\nएकूण पाने:', changed, '(--apply दिले नसेल तर काहीही बदललेले नाही)')
