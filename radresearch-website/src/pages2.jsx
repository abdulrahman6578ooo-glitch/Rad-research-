import React from 'react';
import { useApp, Btn, Card, Input, Select, Chips, Copy, Note, Page, Spinner, AiAssist, Field } from './ui';
import { MODALITIES, lookupId, epmcCount, modOr } from './api';
import { download, toCSV, toXLSX, toRIS } from './exporter';
import { parseAuthors, formatRef, plain } from './lib';

const COLS = [['title', 'Study Title'], ['authors', 'Authors'], ['year', 'Publication Year'], ['aim', 'Aim'], ['methodology', 'Methodology'], ['sample', 'Sample Size'], ['modality', 'Imaging Modality'], ['results', 'Main Results'], ['conclusion', 'Conclusion']];
const BLANK = { title: '', authors: '', year: '', aim: '', methodology: '', sample: '', modality: '', results: '', conclusion: '', doi: '', pmid: '', project: '', url: '', journal: '', jabbr: '', vol: '', issue: '', pages: '' };

function PaperForm({ init, onSave, onCancel }) {
  const { t, state } = useApp(); const [f, setF] = React.useState({ ...BLANK, ...init }); const [id, setId] = React.useState(''); const [busy, setBusy] = React.useState(false); const [err, setErr] = React.useState('');
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const imp = async () => { setBusy(true); setErr(''); try { const r = await lookupId(id); setF({ ...f, title: r.title, authors: r.authors, year: r.year, doi: r.doi, pmid: r.pmid, journal: r.journal, jabbr: r.jabbr, vol: r.vol, issue: r.issue, pages: r.pages, url: r.url, abstract: r.abstract }); } catch (e) { setErr(`${e.message}. Nothing was filled in.`); } setBusy(false); };
  const submit = () => { if (!f.title.trim()) { setErr('A study title is required.'); return; } if (f.year && !/^(1[89]|20)\d\d$/.test(f.year.trim())) { setErr('Year must be 4 digits, for example 2023.'); return; } if (f.sample && !/^\d[\d,]*$/.test(f.sample.trim())) { setErr('Sample size must be a whole number, for example 120.'); return; } onSave({ ...f, sample: f.sample.replace(/,/g, '') }); };
  return <div className="form">
    <div className="grid2"><Input label="Import by DOI or PMID (optional)" value={id} onChange={setId} placeholder="10.1148/radiol.2020200463 or 12345678" /><div className="field"><span className="lbl">&nbsp;</span><Btn kind="secondary" onClick={imp} disabled={busy || !id.trim()}>{busy ? '...' : t('Fetch details')}</Btn></div></div>
    <Input label={t('Study Title')} value={f.title} onChange={set('title')} area /><Input label={t('Authors')} value={f.authors} onChange={set('authors')} />
    <div className="grid2"><Input label={t('Publication Year')} value={f.year} onChange={set('year')} inputMode="numeric" /><Input label={t('Sample Size')} value={f.sample} onChange={set('sample')} inputMode="numeric" /></div>
    <Input label={t('Aim')} value={f.aim} onChange={set('aim')} area /><Input label={t('Methodology')} value={f.methodology} onChange={set('methodology')} area />
    <Select label={t('Imaging Modality')} value={f.modality} onChange={set('modality')} options={[{ v: '', l: '-' }, ...MODALITIES.map((m) => ({ v: m, l: t(m) }))]} />
    <Input label={t('Main Results')} value={f.results} onChange={set('results')} area /><Input label={t('Conclusion')} value={f.conclusion} onChange={set('conclusion')} area />
    <div className="grid2"><Input label="DOI" value={f.doi} onChange={set('doi')} /><Input label="PMID" value={f.pmid} onChange={set('pmid')} /></div>
    <Select label={t('Project')} value={f.project} onChange={set('project')} options={[{ v: '', l: t('No project') }, ...state.projects.map((p) => ({ v: p.id, l: p.name }))]} />
    {err && <Note tone="err">{err}</Note>}
    <div className="row"><Btn onClick={submit}>{t('Save')}</Btn><Btn kind="ghost" onClick={onCancel}>{t('Cancel')}</Btn></div></div>;
}

export function tableRows(list) { return [COLS.map((c) => c[1]).concat(['DOI', 'PMID']), ...list.map((p) => COLS.map((c) => p[c[0]] || '').concat([p.doi || '', p.pmid || '']))]; }

export function Organizer() {
  const { t, state, add, upd, del } = useApp();
  const [q, setQ] = React.useState(''); const [mod, setMod] = React.useState(''); const [proj, setProj] = React.useState(''); const [y1, setY1] = React.useState(''); const [y2, setY2] = React.useState('');
  const [edit, setEdit] = React.useState(null); const [confirm, setConfirm] = React.useState(''); const [snap, setSnap] = React.useState(''); const [msg, setMsg] = React.useState('');
  const list = state.papers.filter((p) => (!mod || p.modality === mod) && (!proj || p.project === proj) && (!y1 || Number(p.year) >= Number(y1)) && (!y2 || Number(p.year) <= Number(y2)) && (!q.trim() || COLS.map((c) => p[c[0]] || '').join(' ').toLowerCase().includes(q.trim().toLowerCase())));
  const save = (f) => { if (edit === 'new') add('papers', f); else upd('papers', edit, f); setEdit(null); };
  const rows = tableRows(list);
  const projName = (id) => state.projects.find((p) => p.id === id)?.name || '';
  const empty = !list.length;
  return <Page title={t('Literature Review Organizer')} sub={t('Compare studies in an editable table. Export to Excel or CSV.')}>
    <Card>
      <div className="row between"><Btn onClick={() => setEdit('new')}>{t('Add study')}</Btn><span className="hint">{list.length} / {state.papers.length}</span></div>
      {edit === 'new' && <PaperForm onSave={save} onCancel={() => setEdit(null)} />}
      <div className="filters"><Input label={t('Search table')} value={q} onChange={setQ} /><Select label={t('Imaging Modality')} value={mod} onChange={setMod} options={[{ v: '', l: t('Any') }, ...MODALITIES.map((m) => ({ v: m, l: t(m) }))]} />
        <Input label={t('Year from')} value={y1} onChange={setY1} inputMode="numeric" /><Input label={t('Year to')} value={y2} onChange={setY2} inputMode="numeric" />
        <Select label={t('Project')} value={proj} onChange={setProj} options={[{ v: '', l: t('All projects') }, ...state.projects.map((p) => ({ v: p.id, l: p.name }))]} /></div>
    </Card>
    {empty ? <Note>{state.papers.length ? 'No studies match your filters.' : 'No studies yet. Add one by hand, import by DOI or PMID in the form, or save papers from the Previous Studies Finder.'}</Note> : <>
      <div className="cards">{list.map((p) => <article className="card paper" key={p.id}>
        {edit === p.id ? <PaperForm init={p} onSave={save} onCancel={() => setEdit(null)} /> : <>
          <h3>{p.title}</h3><dl>{COLS.slice(1).map(([k, l]) => <React.Fragment key={k}><dt>{t(l)}</dt><dd>{p[k] || '-'}</dd></React.Fragment>)}{p.project && <><dt>{t('Project')}</dt><dd>{projName(p.project)}</dd></>}</dl>
          <div className="row"><Btn small kind="secondary" onClick={() => setEdit(p.id)}>{t('Edit')}</Btn>{confirm === p.id ? <><Btn small kind="danger" onClick={() => { del('papers', p.id); setConfirm(''); }}>{t('Delete')}?</Btn><Btn small kind="ghost" onClick={() => setConfirm('')}>{t('Cancel')}</Btn></> : <Btn small kind="ghost" onClick={() => setConfirm(p.id)}>{t('Delete')}</Btn>}</div></>}
      </article>)}</div>
      <div className="tblwrap"><table className="tbl"><thead><tr>{COLS.map((c) => <th key={c[0]}>{t(c[1])}</th>)}<th /></tr></thead><tbody>{list.map((p) => <tr key={p.id}>{COLS.map((c) => <td key={c[0]}>{p[c[0]] || '-'}</td>)}<td className="act"><Btn small kind="secondary" onClick={() => setEdit(p.id)}>{t('Edit')}</Btn>{confirm === p.id ? <Btn small kind="danger" onClick={() => { del('papers', p.id); setConfirm(''); }}>{t('Delete')}?</Btn> : <Btn small kind="ghost" onClick={() => setConfirm(p.id)}>{t('Delete')}</Btn>}</td></tr>)}</tbody></table></div>
      {edit && edit !== 'new' && <div className="tblwrap only-wide"><Card title={t('Edit')}><PaperForm init={state.papers.find((x) => x.id === edit)} onSave={save} onCancel={() => setEdit(null)} /></Card></div>}
      <Card title="Export">
        <div className="row"><Btn onClick={() => download('literature-review.csv', toCSV(rows), 'text/csv;charset=utf-8')}>{t('Export CSV')}</Btn><Btn kind="secondary" onClick={() => download('literature-review.xlsx', toXLSX(rows))}>{t('Export Excel')}</Btn><Copy text={rows.map((r) => r.join('\t')).join('\n')} label="Copy for Excel / Word" /></div>
        <p className="hint">Exports the rows currently shown ({list.length}). If your phone blocks the download, use Copy and paste into a sheet.</p>
        <div className="row"><input className="inp" style={{ maxWidth: 260 }} placeholder={t('Table name')} value={snap} onChange={(e) => setSnap(e.target.value)} /><Btn kind="secondary" disabled={!snap.trim()} onClick={() => { add('tables', { name: snap.trim(), rows: list.map((p) => ({ ...p })) }); setSnap(''); setMsg(t('Saved')); }}>{t('Save table snapshot')}</Btn>{msg && <span className="hint">{msg}</span>}</div>
      </Card></>}
  </Page>;
}

// ---------------- Gap assistant ----------------
const detectDesign = (s) => { const x = (s || '').toLowerCase(); const out = []; for (const [k, re] of [['randomized', /randomi[sz]ed|rct/], ['prospective', /prospective/], ['retrospective', /retrospective/], ['cross-sectional', /cross[- ]sectional/], ['systematic review / meta-analysis', /systematic review|meta-analys/], ['cohort', /cohort/]]) if (re.test(x)) out.push(k); return out; };
export function Gaps() {
  const { t, state, add } = useApp();
  const [topic, setTopic] = React.useState(''); const [sel, setSel] = React.useState([]); const [done, setDone] = React.useState(false);
  const [ev, setEv] = React.useState(null); const [evBusy, setEvBusy] = React.useState(false); const [saved, setSaved] = React.useState({});
  const S = state.papers.filter((p) => sel.includes(p.id));
  const toggle = (id) => { setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]); setDone(false); };
  const years = S.map((p) => Number(p.year)).filter((y) => y > 1800), sizes = S.map((p) => Number(p.sample)).filter((n) => n > 0).sort((a, b) => a - b);
  const mods = [...new Set(S.map((p) => p.modality).filter(Boolean))];
  const designs = S.map((p) => ({ p, d: detectDesign(p.methodology) }));
  const allDesigns = [...new Set(designs.flatMap((x) => x.d))];
  const runEv = async () => {
    setEvBusy(true); setEv(null); const base = `(${topic.trim()})`; const yr = `PUB_YEAR:[${new Date().getFullYear() - 10} TO ${new Date().getFullYear()}]`;
    const jobs = [['All', ''], ...MODALITIES.map((m) => [m, modOr(m)]), ['Randomized trials', 'PUB_TYPE:"Randomized Controlled Trial"'], ['Systematic reviews', '(PUB_TYPE:"Systematic Review" OR PUB_TYPE:"Meta-Analysis")'], ['AI / deep learning', '("artificial intelligence" OR "deep learning" OR "machine learning")']];
    const r = await Promise.allSettled(jobs.map(([, f]) => epmcCount([base, f, yr, 'SRC:MED'].filter(Boolean).join(' AND '))));
    setEv({ date: new Date().toISOString().slice(0, 10), rows: jobs.map(([l], i) => ({ l, n: r[i].status === 'fulfilled' ? r[i].value : null })) }); setEvBusy(false);
  };
  const sugg = [];
  if (done && S.length >= 2) {
    if (!allDesigns.some((d) => d === 'prospective' || d === 'randomized')) sugg.push({ s: 'Prospective or randomized evidence', e: `None of the ${S.length} selected studies mention a prospective or randomized design in their methodology text.` });
    if (!allDesigns.includes('systematic review / meta-analysis')) sugg.push({ s: 'Evidence synthesis', e: `No selected study is described as a systematic review or meta-analysis.` });
    if (sizes.length >= 2 && sizes[Math.floor((sizes.length - 1) / 2)] < 100) sugg.push({ s: 'Larger, adequately powered sample', e: `The median sample size of the ${sizes.length} studies with a size entered is ${sizes[Math.floor((sizes.length - 1) / 2)]}.` });
    if (years.length && Math.max(...years) <= new Date().getFullYear() - 4) sugg.push({ s: 'Recent evidence', e: `The newest selected study is from ${Math.max(...years)}.` });
    if (mods.length === 1) sugg.push({ s: `Comparison with other modalities than ${mods[0]}`, e: `All selected studies with a modality entered use ${mods[0]}.` });
  }
  if (ev) { const all = ev.rows.find((r) => r.l === 'All')?.n; ev.rows.filter((r) => MODALITIES.includes(r.l) && r.n !== null && all).forEach((r) => { if (r.n <= Math.max(5, all * 0.02)) sugg.push({ s: `${r.l} for this topic`, e: `Europe PMC lists only ${r.n} papers (last 10 years) matching your topic and ${r.l}, out of ${all.toLocaleString('en-US')} for the topic.` }); }); }
  const tp = topic.trim() || 'your topic';
  const Q = sugg.length ? sugg.slice(0, 5).map((x) => `Can the evidence on ${tp} be extended by addressing: ${x.s.toLowerCase()}?`) : [];
  return <Page title={t('Research Gap Assistant')} sub={t('See differences between studies and explore possible gaps, with evidence kept separate from suggestions.')}>
    <Card>
      <Input label={t('Research interest or topic')} value={topic} onChange={setTopic} placeholder="e.g. pulmonary nodule detection" />
      <div className="field"><span className="lbl">{t('Select studies from your library')}</span>
        {state.papers.length === 0 ? <Note>Your library is empty. <a href="#/finder">Find studies</a> or <a href="#/organizer">add them by hand</a> first.</Note> : <div className="picks">{state.papers.map((p) => <label key={p.id} className="pick"><input type="checkbox" checked={sel.includes(p.id)} onChange={() => toggle(p.id)} /><span>{p.title}{p.year ? ` (${p.year})` : ''}</span></label>)}</div>}</div>
      <div className="row"><Btn disabled={S.length < 2} onClick={() => setDone(true)}>{t('Analyze')}</Btn><Btn kind="secondary" disabled={!topic.trim() || evBusy} onClick={runEv}>{evBusy ? '...' : t('Evidence check')}</Btn></div>
      {S.length < 2 && <p className="hint">Select at least two studies to compare them.</p>}
    </Card>
    {done && S.length >= 2 && <Card title={<><span className="badge badge-ok">✔ {t('Verified from your data')}</span></>} className="verified">
      <p className="hint">Computed only from the fields in your selected studies. Empty fields are counted as missing, not guessed.</p>
      <dl className="facts"><dt>Studies compared</dt><dd>{S.length}</dd><dt>Years</dt><dd>{years.length ? `${Math.min(...years)} to ${Math.max(...years)}` : 'Not entered'}</dd><dt>Modalities</dt><dd>{mods.length ? mods.join(', ') : 'Not entered'}</dd>
        <dt>Sample sizes</dt><dd>{sizes.length ? `${sizes.join(', ')} (smallest ${sizes[0]}, largest ${sizes[sizes.length - 1]}, ${sizes[sizes.length - 1] / sizes[0] > 3 ? 'differ by more than 3 times' : 'similar scale'})` : 'Not entered'}</dd>
        <dt>Design words found in methodology</dt><dd>{allDesigns.length ? allDesigns.join(', ') : 'None found'}</dd></dl>
      <div className="tblwrap show"><table className="tbl"><thead><tr><th>Study</th><th>Year</th><th>Modality</th><th>n</th><th>Design (detected)</th><th>Methodology</th><th>Main results</th><th>Conclusion</th></tr></thead><tbody>{designs.map(({ p, d }) => <tr key={p.id}><td>{p.title}</td><td>{p.year || '-'}</td><td>{p.modality || '-'}</td><td>{p.sample || '-'}</td><td>{d.join(', ') || '-'}</td><td>{p.methodology || '-'}</td><td>{p.results || '-'}</td><td>{p.conclusion || '-'}</td></tr>)}</tbody></table></div>
      <div className="cards">{designs.map(({ p, d }) => <article className="paper sub" key={p.id}><h4>{p.title}</h4><p className="meta">{[p.year, p.modality, p.sample && `n=${p.sample}`, d.join(', ')].filter(Boolean).join(' · ') || '-'}</p><p><strong>{t('Methodology')}:</strong> {p.methodology || '-'}</p><p><strong>{t('Main Results')}:</strong> {p.results || '-'}</p><p><strong>{t('Conclusion')}:</strong> {p.conclusion || '-'}</p></article>)}</div>
    </Card>}
    {ev && <Card title={<span className="badge badge-ok">✔ {t('Evidence check')}</span>} className="verified"><p className="hint">Live counts from Europe PMC (PubMed records), last 10 years, checked {ev.date}. A low count suggests, but does not prove, that a topic is under-studied.</p>
      <div className="bars">{ev.rows.map((r) => <div className="bar" key={r.l}><span>{MODALITIES.includes(r.l) ? t(r.l) : r.l}</span><i style={{ width: r.n && ev.rows[0].n ? Math.max(2, (r.n / ev.rows[0].n) * 100) + '%' : '2%' }} /><b>{r.n === null ? 'failed' : r.n.toLocaleString('en-US')}</b></div>)}</div></Card>}
    {(sugg.length > 0 || done) && <Card title={<span className="badge badge-warn">⚠ {t('Suggested (not confirmed)')}</span>} className="suggested">
      <p className="hint">These are prompts, not confirmed gaps. A gap is confirmed only after you read the literature and find nothing that answers it.</p>
      {sugg.length === 0 ? <p>No pattern found from the selected studies{ev ? ' and the evidence check' : ''}. Run the evidence check for more signals.</p> : <ol>{sugg.map((x, i) => <li key={i}><strong>{x.s}</strong><br /><span className="hint">Based on: {x.e}</span></li>)}</ol>}
      {Q.length > 0 && <><h4>Possible research questions (suggested)</h4>{Q.map((q, i) => <div className="idea" key={i}><span>{q}</span><Btn small kind={saved[i] ? 'ghost' : 'secondary'} disabled={saved[i]} onClick={() => { add('topics', { text: q, kind: 'question', topic: topic.trim(), modality: '', project: '' }); setSaved({ ...saved, [i]: true }); }}>{saved[i] ? t('Saved') : t('Save to library')}</Btn></div>)}</>}
    </Card>}
    <AiAssist ready={done && S.length >= 2} label="Sends only the titles and fields of the studies you selected and asks for possible gaps." prompt={() => `These studies are in a radiology researcher's library on "${topic.trim().slice(0, 150)}". Compare them and suggest 4 possible research gaps and 4 future research questions. Use only what is listed. Do not invent studies.\n${S.map((p, i) => `${i + 1}. ${p.title} (${p.year}); modality ${p.modality || 'n/a'}; n ${p.sample || 'n/a'}; methods ${p.methodology || 'n/a'}; results ${p.results || 'n/a'}`).join('\n').slice(0, 6000)}`} />
  </Page>;
}

// ---------------- References ----------------
const REF0 = { authors: '', year: '', title: '', journal: '', jabbr: '', vol: '', issue: '', pages: '', doi: '', url: '', publisher: '', site: '', accessed: '' };
const Seg = ({ segs }) => <>{segs.map((s, i) => (s.i ? <em key={i}>{s.t}</em> : <React.Fragment key={i}>{s.t}</React.Fragment>))}</>;
export function toRef(f, kind = 'article') { return { ...f, authors: parseAuthors(f.authors || ''), kind }; }
export function References() {
  const { t, state, add, del, pending, setPending } = useApp();
  const [style, setStyle] = React.useState('APA'); const [kind, setKind] = React.useState('article'); const [f, setF] = React.useState(REF0);
  const [id, setId] = React.useState(''); const [busy, setBusy] = React.useState(false); const [err, setErr] = React.useState(''); const [fetched, setFetched] = React.useState(false); const [msg, setMsg] = React.useState(''); const [inclLib, setInclLib] = React.useState(true);
  React.useEffect(() => { if (pending?.ref) { const r = pending.ref; setF({ ...REF0, authors: r.authors, year: r.year, title: r.title, journal: r.journal, jabbr: r.jabbr, vol: r.vol, issue: r.issue, pages: r.pages, doi: r.doi, url: r.url }); setFetched(true); setPending(null); } }, []);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const fetchIt = async () => { setBusy(true); setErr(''); try { const r = await lookupId(id); setF({ ...REF0, authors: r.authors, year: r.year, title: r.title, journal: r.journal, jabbr: r.jabbr, vol: r.vol, issue: r.issue, pages: r.pages, doi: r.doi, url: r.url }); setKind('article'); setFetched(true); } catch (e) { setErr(`Could not retrieve metadata: ${e.message}. Enter the details by hand below.`); } setBusy(false); };
  const cur = toRef(f, kind); const ready = f.title.trim() && f.authors.trim();
  const segs = ready ? formatRef(cur, style) : [];
  const missing = ready ? [!f.year && 'year', kind === 'article' && !f.journal && 'journal', kind === 'article' && !f.vol && 'volume', kind === 'article' && !f.pages && 'pages', kind === 'article' && !f.doi && 'DOI'].filter(Boolean) : [];
  const all = [...state.refs.map((r) => ({ id: r.id, ref: r.ref })), ...(inclLib ? state.papers.map((p) => ({ id: 'p' + p.id, ref: toRef({ authors: p.authors, year: p.year, title: p.title, journal: p.journal, jabbr: p.jabbr, vol: p.vol, issue: p.issue, pages: p.pages, doi: p.doi, url: p.url || '' }) })) : [])];
  const sorted = style === 'Vancouver' ? all : [...all].sort((a, b) => (a.ref.authors[0]?.last || a.ref.title).localeCompare(b.ref.authors[0]?.last || b.ref.title));
  const lines = sorted.map((x, i) => { const s = formatRef(x.ref, style); return { id: x.id, s, text: (style === 'Vancouver' ? `${i + 1}. ` : '') + plain(s), own: !String(x.id).startsWith('p') }; });
  const txt = lines.map((l) => l.text).join('\n\n');
  return <Page title={t('Reference Generator')} sub={t('APA 7, Vancouver and Harvard from a DOI, PMID or your own details.')}>
    <Card>
      <div className="grid2"><Input label={t('DOI or PMID')} value={id} onChange={setId} placeholder="10.1148/radiol.2020200463 or 12345678" onKeyDown={(e) => { if (e.key === 'Enter' && id.trim() && !busy) fetchIt(); }} /><div className="field"><span className="lbl">&nbsp;</span><Btn onClick={fetchIt} disabled={busy || !id.trim()}>{busy ? '...' : t('Fetch details')}</Btn></div></div>
      {err && <Note tone="err">{err}</Note>}{fetched && <Note tone="ok">Details loaded from the source. Check them before you copy.</Note>}
      <Chips label={t('Style')} value={style} onChange={setStyle} options={[{ v: 'APA', l: 'APA 7' }, 'Vancouver', 'Harvard']} />
      <Chips label="Type" value={kind} onChange={setKind} options={[{ v: 'article', l: t('Journal article') }, { v: 'book', l: t('Book') }, { v: 'web', l: t('Website') }]} />
      <Input label={t('Authors')} value={f.authors} onChange={set('authors')} area hint="One per line or separated by semicolons: Smith, John A.; Lee K" />
      <div className="grid2"><Input label={t('Year')} value={f.year} onChange={set('year')} /><Input label={t('Title')} value={f.title} onChange={set('title')} /></div>
      {kind === 'article' && <><div className="grid2"><Input label={t('Journal')} value={f.journal} onChange={set('journal')} />{style === 'Vancouver' && <Input label="Journal abbreviation" value={f.jabbr} onChange={set('jabbr')} />}</div><div className="grid3"><Input label={t('Volume')} value={f.vol} onChange={set('vol')} /><Input label={t('Issue')} value={f.issue} onChange={set('issue')} /><Input label={t('Pages')} value={f.pages} onChange={set('pages')} /></div><Input label="DOI" value={f.doi} onChange={set('doi')} /></>}
      {kind === 'book' && <div className="grid2"><Input label="Publisher" value={f.publisher} onChange={set('publisher')} /><Input label="DOI" value={f.doi} onChange={set('doi')} /></div>}
      {kind === 'web' && <><div className="grid2"><Input label="Website name" value={f.site} onChange={set('site')} /><Input label="Date accessed" value={f.accessed} onChange={set('accessed')} /></div></>}
      {kind !== 'article' && <Input label="URL" value={f.url} onChange={set('url')} />}
    </Card>
    <Card title={t('Result')}>
      {!ready ? <p className="hint">Add at least an author and a title.</p> : <>
        <p className="refout"><Seg segs={segs} /></p>
        {missing.length > 0 && <Note>Missing: {missing.join(', ')}. Nothing was invented: the reference shows only what was provided.</Note>}
        <div className="row"><Copy text={plain(segs)} kind="primary" /><Btn kind="secondary" small onClick={() => { add('refs', { ref: cur }); setMsg(t('Saved')); }}>{t('Add to my references')}</Btn>{msg && <span className="hint">{msg}</span>}</div>
        <p className="hint">Italics show here but not in copied plain text: reapply them in Word. Styles vary by journal and university, so check your guide.</p></>}
    </Card>
    <Card title={`${t('My references')} (${style})`}>
      <label className="pick"><input type="checkbox" checked={inclLib} onChange={(e) => setInclLib(e.target.checked)} /><span>Include papers saved in my library</span></label>
      {lines.length === 0 ? <p className="hint">Nothing yet.</p> : <>{lines.map((l, i) => <div className="bib" key={l.id}><p>{style === 'Vancouver' ? `${i + 1}. ` : ''}<Seg segs={l.s} /></p>{l.own && <Btn small kind="ghost" onClick={() => del('refs', l.id)}>{t('Delete')}</Btn>}</div>)}
        <div className="row"><Copy text={txt} label={t('Copy all')} kind="primary" /><Btn kind="secondary" small onClick={() => download('references.txt', txt, 'text/plain;charset=utf-8')}>{t('Export TXT')}</Btn><Btn kind="secondary" small onClick={() => download('references.ris', toRIS(sorted.map((x) => x.ref)), 'application/x-research-info-systems')}>{t('Export RIS')}</Btn></div>
        <p className="hint">RIS opens in Zotero, Mendeley and EndNote. Library papers use the metadata saved from the source.</p></>}
    </Card>
  </Page>;
}
