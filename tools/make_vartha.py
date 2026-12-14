#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
make_vartha.py — data/panchang.csv मधून data/vartha.csv आपोआप तयार करतो.

वापर (साइटच्या रूट फोल्डरमधून):
    python3 make_vartha.py
पर्यायी:
    python3 make_vartha.py --panchang data/panchang.csv --manual data/vartha-manual.csv --out data/vartha.csv

- data/vartha-manual.csv  : तुमच्या हाताने लिहिलेल्या ओळी (कायमच्या सूचना + विशेष मजकूर). त्या जशाच्या तशा राहतात.
- panchang.csv            : प्रत्येक दिवसाची `mukhya` (नाहीतर `vishesh`) नोंद वार्ता फलकावर येते,
                            सणाच्या आधी काही दिवस (lead) आणि सणाच्या दिवशीपर्यंत.
- एकाच तारखेच्या अनेक नोंदी एका ओळीत जोडल्या जातात.
- हाताच्या ओळीत त्याच तारखेला (to) तीच लिंक किंवा तोच tag असेल तर ऑटो ओळ वगळली जाते.
"""
import csv, argparse, datetime, re, sys, io

MONTHS = ['जानेवारी','फेब्रुवारी','मार्च','एप्रिल','मे','जून','जुलै','ऑगस्ट','सप्टेंबर','ऑक्टोबर','नोव्हेंबर','डिसेंबर']
DEV = str.maketrans('0123456789', '०१२३४५६७८९')

# किती दिवस आधीपासून फलकावर दिसावे
LEAD_ROUTINE = 2   # एकादशी, संकष्ट, अमावास्या, पौर्णिमा, संक्रांत, गुरुवार इ.
LEAD_NORMAL  = 5   # जयंती, पुण्यतिथी, प्रकट दिन, समाधी इ.
LEAD_MAJOR   = 8   # यात्रा, सोहळा, नवरात्र, महाशिवरात्री, होळी, दीपावली, पाडवा इ.
MAX_KEEP_PAST = 1  # सणाच्या दिवसानंतर किती दिवस ओळ फाइलमध्ये ठेवायची (स्वच्छतेसाठी)

ROUTINE = ['एकादशी', 'संकष्ट', 'अमावास्या', 'पौर्णिमा', 'संक्रांत', 'गुरुवार', 'चतुर्थी', 'षष्ठी', 'भोगी', 'किंक्रांत']
MAJOR = ['यात्रा', 'सोहळा', 'नवरात्र', 'महाशिवरात्री', 'होळी', 'दीपावली', 'दिवाळी', 'पाडवा', 'लक्ष्मीपूजन', 'रामनवमी',
         'गणेशोत्सव', 'आषाढी', 'कार्तिकी', 'पालखी', 'प्रस्थान', 'तुकाराम बीज', 'गुरुचरित्र', 'दत्त', 'दत्तात्रेय', 'वारी']

def is_routine(s):
    return any(k in s for k in ROUTINE) and not any(k in s for k in MAJOR)

def lead_for(s):
    if any(k in s for k in MAJOR):
        return LEAD_MAJOR
    if is_routine(s):
        return LEAD_ROUTINE
    return LEAD_NORMAL

def mr_date(d):
    return f"{str(d.day).translate(DEV)} {MONTHS[d.month-1]}"

def read_csv(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--panchang', default='data/panchang.csv')
    ap.add_argument('--manual', default='data/vartha-manual.csv')
    ap.add_argument('--out', default='data/vartha.csv')
    ap.add_argument('--today', default='')  # चाचणीसाठी: YYYY-MM-DD
    a = ap.parse_args()

    today = datetime.date.fromisoformat(a.today) if a.today else datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30))).date()

    manual = read_csv(a.manual)
    pan = read_csv(a.panchang)

    # तारखेनुसार गट
    by_date = {}
    for r in pan:
        d = r['date'].strip()
        name = (r.get('mukhya') or '').strip() or ''
        if not name:
            continue  # फक्त मुख्य नोंदी
        by_date.setdefault(d, []).append((name, (r.get('vishesh_link') or '').strip().lstrip('/')))

    auto = []
    for ds in sorted(by_date):
        d = datetime.date.fromisoformat(ds)
        if d < today - datetime.timedelta(days=MAX_KEEP_PAST):
            continue
        items = by_date[ds]
        names = []
        link = ''
        for n, l in items:
            if n not in names:
                names.append(n)
            if l and not link:
                link = l
        # tag = पहिल्या नावाचा " — " आधीचा भाग
        tag = names[0].split(' — ')[0].split(' (')[0].strip()
        text = f"{mr_date(d)} — " + ' · '.join(names)
        lead = max(lead_for(n) for n in names)
        frm = d - datetime.timedelta(days=lead)
        auto.append({'tag': tag, 'text': text, 'link': link, 'from': frm.isoformat(), 'to': ds, '_lead': lead, '_names': names})

    # हाताच्या ओळींशी टक्कर टाळा
    m_keys = [(m['to'], m['link'].strip(), m['tag'].strip()) for m in manual if m.get('to')]
    final_auto = []
    for r in auto:
        clash = any(t == r['to'] and ((l and l == r['link']) or g == r['tag']) for t, l, g in m_keys)
        if not clash:
            final_auto.append(r)

    # हाताच्या ओळी: कायमच्या (तारीख नसलेल्या) + चालू/भविष्यातल्या
    perm = [m for m in manual if not (m.get('from') or m.get('to'))]
    dated_manual = [m for m in manual if (m.get('from') or m.get('to'))
                    and (not m.get('to') or datetime.date.fromisoformat(m['to']) >= today - datetime.timedelta(days=MAX_KEEP_PAST))]

    rows = perm + sorted(dated_manual + [{k: v for k, v in r.items() if not k.startswith('_')} for r in final_auto],
                         key=lambda r: (r.get('to') or '9999', r.get('from') or ''))

    cols = ['tag', 'text', 'link', 'from', 'to']
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\n')
    w.writerow(cols)
    for r in rows:
        w.writerow([(r.get(c) or '').strip() for c in cols])
    with open(a.out, 'w', encoding='utf-8-sig', newline='') as f:
        f.write(buf.getvalue())

    # एकाच दिवशी किती ओळी दिसतील याचा अहवाल
    peak = 0
    peak_day = None
    d = today
    end = today + datetime.timedelta(days=400)
    while d <= end:
        n = sum(1 for r in rows if (r.get('from') or '0000') <= d.isoformat() <= (r.get('to') or '9999'))
        if n > peak:
            peak, peak_day = n, d
        d += datetime.timedelta(days=1)
    print(f"ओळी: कायमच्या {len(perm)} + हाताच्या {len(dated_manual)} + ऑटो {len(final_auto)} = {len(rows)}")
    print(f"एकाच दिवशी जास्तीत जास्त दिसणाऱ्या ओळी: {peak} ({peak_day})")

if __name__ == '__main__':
    main()
