// Pure helpers: statistics, reference formatting, Europe PMC parsing.

export type Design = 'Not set' | 'Retrospective' | 'Prospective' | 'RCT' | 'Cross-sectional' | 'Systematic review' | 'Meta-analysis' | 'Case series' | 'Other';
export type Study = {
    id: string; title: string; authors: string; year: string; journal: string; jabbr: string;
    vol: string; issue: string; pages: string; doi: string; pmid: string;
    design: Design; modality: string; n: string; method: string; results: string; conclusion: string; limits: string;
};

export const DESIGNS: Design[] = ['Not set', 'Retrospective', 'Prospective', 'RCT', 'Cross-sectional', 'Systematic review', 'Meta-analysis', 'Case series', 'Other'];
export const MODALITIES = ['X-ray', 'CT', 'MRI', 'Ultrasound', 'Nuclear / PET', 'Mammography', 'Interventional', 'Fluoroscopy'];

export const clip = (s: string, n: number) => (s || '').slice(0, n);
export const num = (s: string) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : NaN; };
export const fmt = (v: number, d = 3) => (Number.isFinite(v) ? String(Math.round(v * 10 ** d) / 10 ** d) : 'n/a');
export const pct = (v: number, d = 1) => (Number.isFinite(v) ? `${(v * 100).toFixed(d)}%` : 'n/a');

// ---------- distributions ----------
export function zInv(p: number): number {
    if (p <= 0 || p >= 1) return NaN;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const lo = 0.02425;
    if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - lo) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
export const t95 = (df: number) => (df < 1 ? NaN : df <= 30 ? T95[df - 1] : df <= 60 ? 2.0 : df <= 120 ? 1.98 : 1.96);

// ---------- sample size ----------
export const zA = (conf: number) => zInv(1 - (1 - conf) / 2);
export function nProportion(p: number, d: number, conf: number) { const z = zA(conf); return Math.ceil((z * z * p * (1 - p)) / (d * d)); }
export function nDiagnostic(stat: number, d: number, prev: number, conf: number) { const z = zA(conf); return Math.ceil((z * z * stat * (1 - stat)) / (d * d * prev)); }
export function nTwoMeans(sd: number, diff: number, conf: number, power: number) { const z = zA(conf) + zInv(power); return Math.ceil((2 * z * z * sd * sd) / (diff * diff)); }
export function nTwoProps(p1: number, p2: number, conf: number, power: number) {
    const z1 = zA(conf), z2 = zInv(power), pb = (p1 + p2) / 2;
    const top = z1 * Math.sqrt(2 * pb * (1 - pb)) + z2 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
    return Math.ceil((top * top) / ((p1 - p2) ** 2));
}

// ---------- descriptive ----------
export function parseNumbers(text: string): number[] {
    return (text.match(/-?\d+(?:[.,]\d+)?/g) || []).map((s) => parseFloat(s.replace(',', '.'))).filter((v) => Number.isFinite(v));
}
export function describe(xs: number[]) {
    const n = xs.length; if (!n) return null;
    const sum = xs.reduce((a, b) => a + b, 0), mean = sum / n;
    const ss = xs.reduce((a, b) => a + (b - mean) ** 2, 0);
    const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, sdp = Math.sqrt(ss / n);
    const s = [...xs].sort((a, b) => a - b);
    const q = (p: number) => { const i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
    const sem = sd / Math.sqrt(n), tc = t95(n - 1);
    return { n, sum, mean, sd, sdp, median: q(0.5), q1: q(0.25), q3: q(0.75), min: s[0], max: s[n - 1], sem, lo: mean - tc * sem, hi: mean + tc * sem, cv: sd / mean };
}

// ---------- diagnostic accuracy ----------
export function wilson(x: number, n: number, z = 1.959964): [number, number] {
    if (n <= 0) return [NaN, NaN];
    const p = x / n, den = 1 + (z * z) / n, c = p + (z * z) / (2 * n), m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
    return [(c - m) / den, (c + m) / den];
}
export function diag(tp: number, fp: number, fn: number, tn: number, prevOverride?: number) {
    const n = tp + fp + fn + tn;
    const se = tp / (tp + fn), sp = tn / (tn + fp);
    const prev = Number.isFinite(prevOverride ?? NaN) ? (prevOverride as number) : (tp + fn) / n;
    const ppv = Number.isFinite(prevOverride ?? NaN) ? (se * prev) / (se * prev + (1 - sp) * (1 - prev)) : tp / (tp + fp);
    const npv = Number.isFinite(prevOverride ?? NaN) ? (sp * (1 - prev)) / (sp * (1 - prev) + (1 - se) * prev) : tn / (tn + fn);
    return {
        n, se, sp, ppv, npv, prev, acc: (tp + tn) / n, lrp: se / (1 - sp), lrn: (1 - se) / sp, youden: se + sp - 1,
        seCI: wilson(tp, tp + fn), spCI: wilson(tn, tn + fp), ppvCI: wilson(tp, tp + fp), npvCI: wilson(tn, tn + fn), accCI: wilson(tp + tn, n),
        adjusted: Number.isFinite(prevOverride ?? NaN),
    };
}

// ---------- kappa ----------
export function kappa(m: number[][]) {
    const k = m.length; let n = 0; const r = Array(k).fill(0), c = Array(k).fill(0); let diagSum = 0;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { n += m[i][j]; r[i] += m[i][j]; c[j] += m[i][j]; if (i === j) diagSum += m[i][j]; }
    if (n <= 0) return null;
    const po = diagSum / n; let pe = 0; for (let i = 0; i < k; i++) pe += (r[i] / n) * (c[i] / n);
    const kap = (po - pe) / (1 - pe);
    const se = Math.sqrt((po * (1 - po)) / (n * (1 - pe) ** 2));
    return { n, po, pe, kappa: kap, se, lo: kap - 1.96 * se, hi: kap + 1.96 * se };
}
export function kappaWords(k: number) {
    if (!Number.isFinite(k)) return 'n/a';
    if (k < 0) return 'Poor (worse than chance)';
    if (k <= 0.2) return 'Slight'; if (k <= 0.4) return 'Fair'; if (k <= 0.6) return 'Moderate'; if (k <= 0.8) return 'Substantial'; return 'Almost perfect';
}

// ---------- references ----------
export type Author = { last: string; ini: string }; // ini: letters only, e.g. "AB"
const initialsOf = (given: string) => given.split(/[\s.\-]+/).filter(Boolean).map((p) => p[0].toUpperCase()).join('');
export function parseAuthors(text: string): Author[] {
    const lines = text.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
    const out: Author[] = [];
    const push = (raw: string) => {
        const s = raw.replace(/\.$/, '').trim(); if (!s) return;
        if (s.includes(',')) { const [l, g] = s.split(/,(.+)/); out.push({ last: l.trim(), ini: initialsOf(g || '') }); return; }
        const parts = s.split(/\s+/);
        if (parts.length === 1) { out.push({ last: parts[0], ini: '' }); return; }
        const tail = parts[parts.length - 1];
        if (/^[A-Z]{1,4}$/.test(tail) || /^([A-Z]\.)+$/.test(tail)) out.push({ last: parts.slice(0, -1).join(' '), ini: tail.replace(/\./g, '') });
        else out.push({ last: tail, ini: initialsOf(parts.slice(0, -1).join(' ')) });
    };
    // Europe PMC style "Tao J, Tian M, Cheng Z." is one comma-separated line.
    if (lines.length === 1 && /^[^,]+ [A-Z]{1,4}(, [^,]+ [A-Z]{1,4})*\.?$/.test(lines[0])) lines[0].split(/,\s*/).forEach(push);
    else lines.forEach(push);
    return out;
}
export const clean = (s: string) => (s || '').replace(/&lt;[^&]*?&gt;/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const noDot = (s: string) => s.replace(/\.+$/, '');
const dotted = (ini: string) => ini.split('').map((c) => `${c}.`).join(' ');
const dottedTight = (ini: string) => ini.split('').map((c) => `${c}.`).join('');

export type Seg = { t: string; i?: boolean };
export type Ref = { authors: Author[]; year: string; title: string; journal: string; jabbr: string; vol: string; issue: string; pages: string; doi: string; url: string; kind: 'article' | 'book' | 'web'; publisher: string; site: string; accessed: string };

const doiUrl = (d: string) => (d ? `https://doi.org/${d.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}` : '');
const doiBare = (d: string) => d.replace(/^https?:\/\/(dx\.)?doi\.org\//, '');

export function formatRef(r: Ref, style: 'APA' | 'Vancouver' | 'Harvard'): Seg[] {
    const S: Seg[] = [];
    const t = noDot(r.title), A = r.authors;
    if (style === 'APA') {
        const names = A.map((a) => (a.ini ? `${a.last}, ${dotted(a.ini)}` : a.last));
        let au = '';
        if (names.length === 1) au = names[0];
        else if (names.length === 2) au = `${names[0]}, & ${names[1]}`;
        else if (names.length <= 20) au = `${names.slice(0, -1).join(', ')}, & ${names[names.length - 1]}`;
        else au = `${names.slice(0, 19).join(', ')}, . . . ${names[names.length - 1]}`;
        S.push({ t: `${au}${au && !au.endsWith('.') ? '.' : ''} (${r.year || 'n.d.'}). ` });
        if (r.kind === 'article') {
            S.push({ t: `${t}. ` }); S.push({ t: r.journal, i: true });
            if (r.vol) { S.push({ t: ', ' }); S.push({ t: r.vol, i: true }); }
            if (r.issue) S.push({ t: `(${r.issue})` });
            if (r.pages) S.push({ t: `, ${r.pages.replace(/-/g, '\u2013')}` });
            S.push({ t: '.' });
        } else if (r.kind === 'book') { S.push({ t, i: true }); S.push({ t: `. ${noDot(r.publisher)}.` }); }
        else { S.push({ t, i: true }); S.push({ t: `. ${r.site ? noDot(r.site) + '.' : ''}` }); }
        const link = doiUrl(r.doi) || r.url; if (link) S.push({ t: ` ${link}` });
    } else if (style === 'Vancouver') {
        const names = A.map((a) => (a.ini ? `${a.last} ${a.ini}` : a.last));
        const au = names.length > 6 ? `${names.slice(0, 6).join(', ')}, et al` : names.join(', ');
        S.push({ t: `${au}. ${t}. ` });
        if (r.kind === 'article') {
            S.push({ t: `${noDot(r.jabbr || r.journal)}. ${r.year}` });
            if (r.vol) S.push({ t: `;${r.vol}` }); if (r.issue) S.push({ t: `(${r.issue})` });
            if (r.pages) S.push({ t: `:${r.pages}` }); S.push({ t: '.' });
        } else if (r.kind === 'book') S.push({ t: `${noDot(r.publisher)}; ${r.year}.` });
        else { S.push({ t: `${noDot(r.site)}; ${r.year}` }); if (r.accessed) S.push({ t: ` [cited ${r.accessed}]` }); S.push({ t: '.' }); }
        if (r.doi) S.push({ t: ` doi:${doiBare(r.doi)}` }); else if (r.url) S.push({ t: ` Available from: ${r.url}` });
    } else {
        const names = A.map((a) => (a.ini ? `${a.last}, ${dottedTight(a.ini)}` : a.last));
        let au = '';
        if (names.length === 1) au = names[0];
        else if (names.length <= 3) au = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
        else au = `${names[0]} et al.`;
        S.push({ t: `${au} (${r.year || 'n.d.'}) ` });
        if (r.kind === 'article') {
            S.push({ t: `\u2018${t}\u2019, ` }); S.push({ t: r.journal, i: true });
            if (r.vol) S.push({ t: `, ${r.vol}` }); if (r.issue) S.push({ t: `(${r.issue})` });
            if (r.pages) S.push({ t: `, pp. ${r.pages.replace(/-/g, '\u2013')}` });
            S.push({ t: '.' });
        } else if (r.kind === 'book') { S.push({ t, i: true }); S.push({ t: `. ${noDot(r.publisher)}.` }); }
        else { S.push({ t, i: true }); S.push({ t: `. ${r.site ? noDot(r.site) + '. ' : ''}` }); }
        if (r.doi) S.push({ t: ` doi:${doiBare(r.doi)}.` });
        else if (r.url) S.push({ t: ` Available at: ${r.url}${r.accessed ? ` (Accessed: ${r.accessed})` : ''}.` });
    }
    return S;
}
export const plain = (s: Seg[]) => s.map((x) => x.t).join('').replace(/\s+/g, ' ').trim();

export function studyToRef(s: Study): Ref {
    return { authors: parseAuthors(s.authors), year: s.year, title: s.title, journal: s.journal, jabbr: s.jabbr, vol: s.vol, issue: s.issue, pages: s.pages, doi: s.doi, url: s.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/` : '', kind: 'article', publisher: '', site: '', accessed: '' };
}

// ---------- Europe PMC ----------
export type Hit = { id: string; title: string; authors: string; year: string; journal: string; jabbr: string; vol: string; issue: string; pages: string; doi: string; pmid: string; abstract: string; oa: boolean; types: string[]; cited: number };
export function parseHit(r: any): Hit {
    const ji = r.journalInfo || {};
    return {
        id: String(r.id || r.pmid || r.doi || Math.random()), title: clean(r.title || ''), authors: clean(r.authorString || ''),
        year: String(r.pubYear || ''), journal: clean(ji.journal?.title || r.journalTitle || ''), jabbr: clean(ji.journal?.isoabbreviation || ji.journal?.medlineAbbreviation || ''),
        vol: String(ji.volume || ''), issue: String(ji.issue || ''), pages: String(r.pageInfo || ''), doi: String(r.doi || ''), pmid: String(r.pmid || ''),
        abstract: clean(r.abstractText || ''), oa: r.isOpenAccess === 'Y', types: (r.pubTypeList?.pubType || []).map(String), cited: Number(r.citedByCount || 0),
    };
}
export const MOD_TERMS: Record<string, string> = {
    'X-ray': '(radiography OR "X-ray" OR radiograph*)', CT: '("computed tomography" OR "CT scan" OR "CT imaging")', MRI: '("magnetic resonance imaging" OR MRI)',
    Ultrasound: '(ultrasound OR ultrasonography OR sonography)', 'Nuclear / PET': '("positron emission tomography" OR PET OR SPECT OR "nuclear medicine")',
    Mammography: '(mammography OR "breast imaging")', Interventional: '("interventional radiology" OR embolization OR angiography)', Fluoroscopy: '(fluoroscopy OR fluoroscopic)',
};

// ---------- extra sample size ----------
export function nMean(sd: number, e: number, conf: number) { const z = zA(conf); return Math.ceil((z * sd / e) ** 2); }
export function nCorr(r: number, conf: number, power: number) { const c = 0.5 * Math.log((1 + r) / (1 - r)); const z = zA(conf) + zInv(power); return Math.ceil((z / c) ** 2 + 3); }
export const fpc = (n: number, N: number) => Math.ceil(n / (1 + (n - 1) / N));
export const dropout = (n: number, d: number) => Math.ceil(n / (1 - d));
