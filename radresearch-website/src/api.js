import { clean, parseHit, MOD_TERMS } from './lib';

export const MODALITIES = ['X-ray', 'CT', 'MRI', 'Ultrasound', 'Mammography', 'Nuclear Medicine', 'Interventional Radiology'];
const TERMS = {
  'X-ray': ['radiography', '"X-ray"', 'radiograph'], CT: ['"computed tomography"', '"CT scan"', '"CT imaging"'], MRI: ['"magnetic resonance imaging"', 'MRI'],
  Ultrasound: ['ultrasound', 'ultrasonography', 'sonography'], Mammography: ['mammography', '"breast imaging"'],
  'Nuclear Medicine': ['"nuclear medicine"', '"positron emission tomography"', 'SPECT', '"PET/CT"'], 'Interventional Radiology': ['"interventional radiology"', 'embolization', 'angiography'],
};
export const modOr = (m) => (TERMS[m] ? '(' + TERMS[m].join(' OR ') + ')' : '');
const SRC = ['PubMed', 'Europe PMC', 'Crossref', 'OpenAlex'];
export { SRC };

async function getJson(url, ms = 25000) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'timed out' : e.message || 'network error'); } finally { clearTimeout(to); }
}
const rec = (o) => ({ title: '', authors: '', year: '', journal: '', jabbr: '', vol: '', issue: '', pages: '', doi: '', pmid: '', abstract: '', url: '', sources: [], ...o });
const yr = (s) => (String(s || '').match(/(19|20)\d\d/) || [''])[0];

async function pubmed(q, y1, y2, mod) {
  const parts = (q.match(/"[^"]+"|\S+/g) || []).filter((w) => !/^(AND|OR|NOT)$/i.test(w));
  let term = parts.map((w) => `${w.replace(/[\[\]()]/g, '')}[All Fields]`).join(' AND ');
  if (mod) term += ' AND (' + (TERMS[mod] || []).map((t) => `${t.replace(/"/g, '"')}[tiab]`).join(' OR ') + ')';
  if (y1 || y2) term += ` AND (${y1 || 1900}:${y2 || 3000}[dp])`;
  const s = await getJson(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=20&sort=relevance&term=${encodeURIComponent(term)}`);
  const ids = s.esearchresult?.idlist || []; const total = Number(s.esearchresult?.count || 0);
  if (!ids.length) return { total, items: [] };
  const sm = await getJson(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`);
  const abs = {};
  try {
    const xml = await (await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(',')}`)).text();
    const d = new DOMParser().parseFromString(xml, 'text/xml');
    d.querySelectorAll('PubmedArticle').forEach((a) => { const id = a.querySelector('MedlineCitation > PMID')?.textContent; const t = [...a.querySelectorAll('Abstract > AbstractText')].map((x) => (x.getAttribute('Label') ? x.getAttribute('Label') + ': ' : '') + x.textContent).join(' '); if (id && t) abs[id] = clean(t); });
  } catch {}
  const items = ids.map((id) => { const r = sm.result?.[id]; if (!r) return null; const doi = (r.articleids || []).find((a) => a.idtype === 'doi')?.value || ''; return rec({ title: clean(r.title), authors: (r.authors || []).map((a) => a.name).join(', '), year: yr(r.pubdate), journal: r.fulljournalname || r.source || '', jabbr: r.source || '', vol: r.volume || '', issue: r.issue || '', pages: r.pages || '', doi, pmid: id, abstract: abs[id] || '', url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, sources: ['PubMed'] }); }).filter(Boolean);
  return { total, items };
}
async function epmc(q, y1, y2, mod) {
  const parts = [`(${q})`]; if (mod) parts.push(modOr(mod)); if (y1 || y2) parts.push(`(PUB_YEAR:[${y1 || 1900} TO ${y2 || 3000}])`);
  const d = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(parts.join(' AND '))}&format=json&resultType=core&pageSize=20`);
  return { total: Number(d.hitCount || 0), items: (d.resultList?.result || []).map((r) => { const h = parseHit(r); return rec({ ...h, url: h.pmid ? `https://europepmc.org/article/MED/${h.pmid}` : (h.doi ? `https://doi.org/${h.doi}` : ''), sources: ['Europe PMC'] }); }) };
}
async function crossref(q, y1, y2, mod) {
  const query = q + (mod ? ' ' + mod : '');
  let f = 'type:journal-article'; if (y1) f += `,from-pub-date:${y1}`; if (y2) f += `,until-pub-date:${y2}`;
  const d = await getJson(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(query)}&filter=${f}&rows=20&select=DOI,title,author,issued,container-title,short-container-title,abstract,volume,issue,page,URL`);
  return { total: Number(d.message?.['total-results'] || 0), items: (d.message?.items || []).map((r) => crossrefRec(r)) };
}
export function crossrefRec(r) {
  return rec({ title: clean((r.title || [])[0] || ''), authors: (r.author || []).map((a) => `${a.family || a.name || ''}${a.given ? ', ' + a.given : ''}`).join('; '), year: String(r.issued?.['date-parts']?.[0]?.[0] || ''), journal: (r['container-title'] || [])[0] || '', jabbr: (r['short-container-title'] || [])[0] || '', vol: r.volume || '', issue: r.issue || '', pages: r.page || '', doi: r.DOI || '', abstract: clean(r.abstract || ''), url: r.DOI ? `https://doi.org/${r.DOI}` : r.URL || '', sources: ['Crossref'] });
}
const invert = (ii) => { if (!ii) return ''; const w = []; for (const k in ii) for (const p of ii[k]) w[p] = k; return w.filter(Boolean).join(' '); };
async function openalex(q, y1, y2, mod) {
  const query = q + (mod ? ' ' + mod : '');
  let f = ''; const fl = []; if (y1) fl.push(`from_publication_date:${y1}-01-01`); if (y2) fl.push(`to_publication_date:${y2}-12-31`); f = fl.length ? `&filter=${fl.join(',')}` : '';
  const d = await getJson(`https://api.openalex.org/works?search=${encodeURIComponent(query)}${f}&per-page=20`);
  return { total: Number(d.meta?.count || 0), items: (d.results || []).map((r) => rec({ title: clean(r.title || r.display_name || ''), authors: (r.authorships || []).map((a) => a.author?.display_name).filter(Boolean).join(', '), year: String(r.publication_year || ''), journal: r.primary_location?.source?.display_name || '', vol: r.biblio?.volume || '', issue: r.biblio?.issue || '', pages: [r.biblio?.first_page, r.biblio?.last_page].filter(Boolean).join('-'), doi: (r.doi || '').replace('https://doi.org/', ''), pmid: (r.ids?.pmid || '').replace(/\D/g, '').replace(/^$/, ''), abstract: invert(r.abstract_inverted_index), url: r.doi || r.id || '', sources: ['OpenAlex'] })) };
}
const FN = { PubMed: pubmed, 'Europe PMC': epmc, Crossref: crossref, OpenAlex: openalex };

const normT = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export async function searchAll(q, y1, y2, mod, sources) {
  const res = await Promise.allSettled(sources.map((s) => FN[s](q, y1, y2, mod)));
  const errors = {}; const totals = {}; const merged = []; const idx = new Map();
  res.forEach((r, i) => {
    const s = sources[i];
    if (r.status === 'rejected') { errors[s] = String(r.reason?.message || r.reason); return; }
    totals[s] = r.value.total;
    r.value.items.forEach((it) => {
      if (!it.title) return;
      const keys = [it.doi && 'd:' + it.doi.toLowerCase(), it.pmid && 'p:' + it.pmid, 't:' + normT(it.title)].filter(Boolean);
      let ex = null; for (const k of keys) if (idx.has(k)) { ex = idx.get(k); break; }
      if (ex) { ex.sources = [...new Set([...ex.sources, ...it.sources])]; for (const f of ['doi', 'pmid', 'year', 'journal', 'jabbr', 'vol', 'issue', 'pages', 'authors', 'url']) if (!ex[f] && it[f]) ex[f] = it[f]; if ((it.abstract || '').length > (ex.abstract || '').length) ex.abstract = it.abstract; keys.forEach((k) => idx.set(k, ex)); }
      else { merged.push(it); keys.forEach((k) => idx.set(k, it)); }
    });
  });
  merged.sort((a, b) => b.sources.length - a.sources.length);
  return { items: merged, errors, totals };
}
export async function epmcCount(query) {
  const d = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&pageSize=1`);
  return Number(d.hitCount || 0);
}
export async function lookupId(raw) {
  const s = raw.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  if (/^10\.\d{4,9}\/\S+$/i.test(s)) { const d = await getJson(`https://api.crossref.org/works/${encodeURIComponent(s)}`); return crossrefRec(d.message); }
  const pm = s.replace(/^pmid:?\s*/i, '');
  if (/^\d{1,9}$/.test(pm)) {
    const d = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`EXT_ID:${pm} AND SRC:MED`)}&format=json&resultType=core&pageSize=1`);
    const r = d.resultList?.result?.[0]; if (!r) throw new Error('No record found for this PMID');
    const h = parseHit(r); return rec({ ...h, url: `https://pubmed.ncbi.nlm.nih.gov/${h.pmid}/`, sources: ['Europe PMC'] });
  }
  throw new Error('Enter a DOI like 10.1148/radiol.2020200463 or a numeric PMID');
}
