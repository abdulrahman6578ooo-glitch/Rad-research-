import React from 'react';
import { useApp, Icon, ICONS, Btn, Card, Input, Select, Chips, Copy, Note, Page, Spinner, AiAssist, Field } from './ui';
import { MODALITIES, SRC, searchAll } from './api';

export const TOOLS = [
  { id: 'ideas', route: '/ideas', icon: 'idea', name: 'Research Idea Generator', desc: 'Develop research topics, titles, questions and objectives for your modality.', kw: 'topic title question objective idea' },
  { id: 'finder', route: '/finder', icon: 'search', name: 'Previous Studies Finder', desc: 'Search PubMed, Europe PMC, Crossref and OpenAlex. Real records only.', kw: 'pubmed papers literature search studies doi' },
  { id: 'organizer', route: '/organizer', icon: 'table', name: 'Literature Review Organizer', desc: 'Compare studies in an editable table. Export to Excel or CSV.', kw: 'table review compare excel csv' },
  { id: 'gaps', route: '/gaps', icon: 'gap', name: 'Research Gap Assistant', desc: 'See differences between studies and explore possible gaps, with evidence kept separate from suggestions.', kw: 'gap unexplored difference' },
  { id: 'calc', route: '/calculators', icon: 'calc', name: 'Research Calculators', desc: "Sample size, mean, SD, sensitivity, specificity, PPV, NPV and Cohen's kappa.", kw: 'sample size mean sd sensitivity specificity ppv npv kappa statistics' },
  { id: 'refs', route: '/references', icon: 'ref', name: 'Reference Generator', desc: 'APA 7, Vancouver and Harvard from a DOI, PMID or your own details.', kw: 'reference citation apa vancouver harvard doi pmid' },
];

export function ToolCard({ tool }) {
  const { t } = useApp();
  return <a className="tool" href={`#${tool.route}`}><span className="tool-i"><Icon d={ICONS[tool.icon]} size={26} /></span><h3>{t(tool.name)}</h3><p>{t(tool.desc)}</p><span className="tool-go">{t('Open tool')} →</span></a>;
}

export function Home() {
  const { t, state, go, setPending } = useApp(); const [q, setQ] = React.useState('');
  const s = q.trim().toLowerCase();
  const tools = s ? TOOLS.filter((x) => (t(x.name) + ' ' + x.name + ' ' + t(x.desc) + ' ' + x.kw).toLowerCase().includes(s)) : TOOLS;
  const libHits = s ? [...state.papers.filter((p) => (p.title + ' ' + p.authors).toLowerCase().includes(s)).map((p) => ({ k: 'p' + p.id, l: p.title })), ...state.topics.filter((p) => p.text.toLowerCase().includes(s)).map((p) => ({ k: 't' + p.id, l: p.text })), ...state.notes.filter((p) => (p.title + p.text).toLowerCase().includes(s)).map((p) => ({ k: 'n' + p.id, l: p.title || p.text.slice(0, 80) }))] : [];
  return <>
    <section className="hero"><div className="hero-in">
      <p className="eyebrow">{t('Your Research Companion in Medical Imaging')}</p>
      <h1>{t('Make Your Radiology Research Easier.')}</h1>
      <p className="sub">{t('Everything you need to organize, calculate, explore, and manage your medical imaging research in one place.')}</p>
      <form className="herosearch" onSubmit={(e) => { e.preventDefault(); }}><Icon d={ICONS.search} /><input aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search research tools, topics, or resources...')} /></form>
      {s && <div className="row hero-act"><Btn kind="light" onClick={() => { setPending({ q: q.trim() }); go('/finder'); }}>{t('Search literature for')} “{q.trim()}”</Btn></div>}
    </div></section>
    <main className="page">
      {s && libHits.length > 0 && <Card title={t('My Research Library')}><ul className="plain">{libHits.slice(0, 8).map((h) => <li key={h.k}><a href="#/library">{h.l}</a></li>)}</ul></Card>}
      <div className="sec-h"><h2>{t('Research Tools')}</h2></div>
      {tools.length ? <div className="tools">{tools.map((x) => <ToolCard key={x.id} tool={x} />)}</div> : <Note>{t('No matching tool.')} {t('Try searching the literature instead.')}</Note>}
    </main></>;
}
export function ToolsPage() { const { t } = useApp(); return <Page title={t('Research Tools')} sub={t('Your Research Companion in Medical Imaging')}><div className="tools">{TOOLS.map((x) => <ToolCard key={x.id} tool={x} />)}</div></Page>; }

export function About() {
  const { t } = useApp();
  return <Page title={t('About RadResearch')} sub={t('Your Research Companion in Medical Imaging')}>
    <Card title="What it is"><p>RadResearch is a free research toolkit for radiology and medical imaging researchers: students, master's and PhD candidates, and academic researchers. It is not a learning platform.</p></Card>
    <Card title="Where the data comes from"><ul><li>Study search reads live records from PubMed (NCBI E-utilities), Europe PMC, Crossref and OpenAlex. The app never writes or invents papers, authors, DOIs or abstracts. A field a source does not return shows as not provided.</li><li>Reference metadata comes from Crossref (DOI) or Europe PMC (PMID), or from what you type.</li><li>Calculators use standard textbook formulas that are shown beside each result.</li></ul></Card>
    <Card title="Limits you should know"><ul><li>Your library is stored only in this browser on this device. It does not sync. Use Export backup to move it.</li><li>Search sources can be busy or rate-limited (OpenAlex shares a free daily budget per network). The app shows which source failed and keeps results from the others.</li><li>The modality filter adds imaging keywords to your query. It does not guarantee a paper is mainly about that modality.</li><li>Idea templates and gap suggestions are starting points, not findings. A gap is only confirmed after you read the literature.</li><li>Optional AI assist uses a free third-party service. Do not enter patient data. AI output is never treated as verified.</li><li>The interface is translated to Arabic. Generated research titles, formulas and reference styles stay in English.</li><li>Check calculator assumptions with your supervisor or statistician before using a result in a protocol.</li></ul></Card>
    <Card title="Free and private"><p>No account, no payment, no tracking, no server. Everything runs in your browser. Version 1.0.</p></Card>
  </Page>;
}

// ---------------- Idea generator ----------------
const AIMS = ['Diagnostic accuracy', 'Image quality and dose', 'Reader agreement', 'AI-assisted reading', 'Prognosis and outcome', 'Screening', 'Safety and practice'];
const TIT = {
  0: ['Diagnostic accuracy of {m} in the detection of {t} in {p}', '{m} versus the reference standard for {t}: a diagnostic accuracy study', 'Sensitivity and specificity of {m} for {t} in {p}', 'Added value of {m} in the evaluation of {t}', 'Diagnostic performance of {m} for differentiating {t} from mimics in {p}', 'Comparison of two {m} protocols for {t}'],
  1: ['Effect of reduced radiation dose on {m} image quality in {t}', 'Optimising {m} acquisition parameters for {t} in {p}', 'Image quality and radiation dose of {m} in {t}: a comparison of protocols', 'Diagnostic reference levels for {m} in {t} in {p}', 'Impact of reconstruction technique on {m} image quality in {t}', 'Contrast volume and enhancement quality in {m} for {t}'],
  2: ['Inter-observer agreement in {m} interpretation of {t}', 'Intra- and inter-reader reliability of {m} measurements in {t}', 'Effect of reader experience on {m} assessment of {t} in {p}', 'Agreement between radiologists and radiographers on {m} findings in {t}', 'Reproducibility of {m}-based scoring for {t}', 'Consistency of structured reporting of {m} in {t}'],
  3: ['Performance of an AI algorithm on {m} for {t} compared with radiologists', 'Effect of AI assistance on reading time and accuracy for {m} in {t}', 'External validation of a deep learning model for {t} on {m}', 'Radiomics features of {m} for predicting {t}', 'Radiologist attitudes towards AI for {m} reading of {t}', 'Workflow impact of AI triage on {m} reports for {t}'],
  4: ['{m} features as predictors of outcome in {t}', 'Prognostic value of {m} findings in {p} with {t}', 'Association between {m} measurements and treatment response in {t}', 'Can baseline {m} predict recurrence in {t}?', 'Imaging biomarkers on {m} and survival in {t}', 'Follow-up {m} and clinical outcome in {t}'],
  5: ['Screening for {t} with {m} in {p}: uptake and detection rate', 'Yield and recall rate of {m} screening for {t}', 'False positives of {m} screening for {t}', 'Barriers to {m} screening for {t} in {p}', 'Risk-based {m} screening strategies for {t}', 'Awareness and attitudes towards {m} screening of {t} among {p}'],
  6: ['Radiation safety knowledge and practice in {m} departments: a survey', 'Appropriateness of {m} referrals for {t}', 'Patient preparation and repeat rates in {m} for {t}', 'Incidence and management of adverse reactions in {m} for {t}', 'Waiting time and workflow in {m} for {t} in {p}', 'Quality assurance of {m} equipment used for {t}'],
};
const QS = {
  0: ['What are the sensitivity and specificity of {m} for {t} in {p}, using the final diagnosis as reference?', 'Does {m} detect {t} earlier or more accurately than the current standard test?', 'Which imaging signs on {m} best separate {t} from similar conditions?', 'How does the accuracy of {m} for {t} change with lesion size or severity?'],
  1: ['Can radiation dose be lowered for {m} in {t} without losing diagnostic image quality?', 'How do image quality scores differ between two protocols in {p}?', 'Which patient factors, for example body size, affect {m} image quality in {t}?', 'How does the typical dose for {m} in {t} at this centre compare with published reference levels?'],
  2: ['How well do two radiologists agree on {m} findings in {t}?', 'Does agreement on {m} findings in {t} differ between junior and senior readers?', 'Is the {m} measurement used in {t} reproducible between and within readers?', 'Does a structured scoring system improve agreement in {t}?'],
  3: ['Does the algorithm match the radiologist reference for {t} on {m}?', 'Does AI assistance change reading time or error rate on {m} in {t}?', 'Does the model keep its performance on data from another hospital in {p}?', 'Which cases does the AI miss on {m} in {t}?'],
  4: ['Is a {m} finding associated with outcome in {p} with {t}?', 'Which {m} measurement best predicts treatment response in {t}?', 'Does change on follow-up {m} predict recurrence in {t}?', 'Does {m} add predictive value to clinical scores in {t}?'],
  5: ['What is the detection rate of {m} screening for {t} in {p}?', 'What proportion of {p} take up {m} screening for {t}?', 'What are the false positive and recall rates of {m} screening for {t}?', 'Is risk-based {m} screening for {t} feasible in {p}?'],
  6: ['What proportion of {m} referrals for {t} meet appropriateness guidelines?', 'What is the repeat rate for {m} in {t} and why do repeats happen?', 'How well do staff follow radiation protection practice in {m}?', 'How long do patients wait for {m} in {t}, and what delays them?'],
};
const OBJ = {
  0: ['To determine the sensitivity, specificity, PPV and NPV of {m} for {t} in {p}.', 'To compare the diagnostic accuracy of {m} with the reference standard.', 'To identify imaging features associated with a correct diagnosis of {t}.'],
  1: ['To compare image quality scores between protocols of {m} in {t}.', 'To measure the radiation dose of {m} in {t} and compare it with reference levels.', 'To identify factors that affect image quality.'],
  2: ['To measure inter-observer agreement (Cohen\u2019s kappa) for {m} findings in {t}.', 'To compare agreement between readers of different experience.', 'To identify the findings with the lowest agreement.'],
  3: ['To evaluate the performance of an AI tool for {t} on {m} against radiologists.', 'To measure the effect of AI assistance on reading time and accuracy.', 'To assess performance on an external dataset.'],
  4: ['To assess the association between {m} findings and outcome in {t}.', 'To determine a cut-off value that predicts outcome.', 'To test whether {m} adds predictive value to clinical variables.'],
  5: ['To determine the detection and recall rates of {m} screening for {t}.', 'To describe uptake of screening among {p}.', 'To identify barriers to screening.'],
  6: ['To measure the proportion of appropriate {m} referrals for {t}.', 'To describe repeat rates and their causes.', 'To assess staff knowledge and practice of radiation protection.'],
};
const DESIGN = ['Cross-sectional diagnostic accuracy study (STARD). Prospective if possible, otherwise retrospective with consecutive cases.', 'Prospective or retrospective protocol comparison with blinded image quality scoring.', 'Reliability study with two or more blinded readers and a washout period (GRRAS).', 'Retrospective reader study with external test data, or a prospective deployment study (CLAIM).', 'Retrospective or prospective cohort with a fixed follow-up time (REMARK or TRIPOD).', 'Cross-sectional or cohort study of screened participants.', 'Cross-sectional survey or audit of department records (STROBE).'];
const fill = (s, m, t, p) => s.replace(/\{m\}/g, m).replace(/\{t\}/g, t).replace(/\{p\}/g, p);

export function Ideas() {
  const { t, add } = useApp();
  const [m, setM] = React.useState('CT'); const [topic, setTopic] = React.useState(''); const [pop, setPop] = React.useState(''); const [aim, setAim] = React.useState(0); const [shift, setShift] = React.useState(0);
  const [items, setItems] = React.useState(null); const [saved, setSaved] = React.useState({});
  const gen = (sh) => {
    const tp = topic.trim(), p = pop.trim() || 'adult patients'; if (!tp) return;
    const pick = (arr, n) => Array.from({ length: Math.min(n, arr.length) }, (_, i) => arr[(i + sh) % arr.length]);
    setItems({ title: pick(TIT[aim], 4).map((x) => fill(x, m, tp, p)), question: pick(QS[aim], 3).map((x) => fill(x, m, tp, p)), objective: pick(OBJ[aim], 3).map((x) => fill(x, m, tp, p)) }); setSaved({});
  };
  const edit = (k, i, v) => setItems({ ...items, [k]: items[k].map((x, j) => (j === i ? v : x)) });
  const save = (k, i) => { add('topics', { text: items[k][i], kind: k, modality: m, topic: topic.trim(), project: '' }); setSaved({ ...saved, [k + i]: true }); };
  const Block = ({ k, label }) => items && <Card title={t(label)}>{items[k].map((x, i) => <div className="idea" key={k + i}><textarea className="inp" rows={2} value={x} onChange={(e) => edit(k, i, e.target.value)} aria-label={label} /><Btn small kind={saved[k + i] ? 'ghost' : 'secondary'} disabled={saved[k + i]} onClick={() => save(k, i)}>{saved[k + i] ? t('Saved') : t('Save to library')}</Btn></div>)}</Card>;
  return <Page title={t('Research Idea Generator')} sub={t('Develop research topics, titles, questions and objectives for your modality.')}>
    <Card>
      <Chips label={t('Imaging modality')} value={m} onChange={setM} options={MODALITIES.map((x) => ({ v: x, l: t(x) }))} />
      <Input label={t('Research interest or topic')} value={topic} onChange={setTopic} placeholder="e.g. pulmonary embolism, knee osteoarthritis" />
      <Input label={t('Population (optional)')} value={pop} onChange={setPop} placeholder="e.g. children, pregnant women" />
      <Select label={t('Study aim')} value={aim} onChange={(v) => { setAim(Number(v)); }} options={AIMS.map((x, i) => ({ v: i, l: x }))} />
      <div className="row"><Btn onClick={() => { gen(0); setShift(0); }} disabled={!topic.trim()}>{t('Generate')}</Btn>{items && <Btn kind="secondary" onClick={() => { gen(shift + 2); setShift(shift + 2); }}>{t('Generate more')}</Btn>}</div>
      {!topic.trim() && <p className="hint">Enter a topic to generate suggestions.</p>}
    </Card>
    {items && <><Block k="title" label="Research titles" /><Block k="question" label="Research questions" /><Block k="objective" label="Study objectives" />
      <Card title="Suggested design"><p>{DESIGN[aim]}</p></Card></>}
    {items && <Note>{t('Templates are filled with your words and are not checked for novelty. Search the literature before choosing one. You can edit any suggestion.')}</Note>}
    <AiAssist ready={topic.trim().length > 2} label="Asks for five more specific study ideas for your topic and modality." prompt={() => `Suggest 5 specific, feasible radiology research study ideas. Topic: ${topic.trim().slice(0, 200)}. Population: ${pop.trim() || 'adult patients'}. Modality: ${m}. Aim: ${AIMS[aim]}. For each give a title, one research question, one objective, the design and one realistic limitation.`} />
  </Page>;
}

// ---------------- Finder ----------------
const thisYear = new Date().getFullYear();
function ResultCard({ r, n }) {
  const { t, state, savePaper, go, setPending } = useApp(); const [msg, setMsg] = React.useState('');
  const inLib = state.papers.some((x) => (r.doi && x.doi && x.doi.toLowerCase() === r.doi.toLowerCase()) || (r.pmid && x.pmid === r.pmid) || x.title.toLowerCase() === r.title.toLowerCase());
  const na = <span className="na">{t('Not provided by the source')}</span>;
  return <article className="res">
    <div className="res-n">{n}</div><div className="res-b">
      <h3>{r.title}</h3>
      <p className="meta">{r.authors ? (r.authors.length > 160 ? r.authors.slice(0, 160) + '…' : r.authors) : na}</p>
      <p className="meta"><strong>{r.year || na}</strong> · {r.journal || na}{r.vol ? ` · ${r.vol}${r.issue ? '(' + r.issue + ')' : ''}` : ''}{r.pages ? ` · ${r.pages}` : ''}</p>
      <p className="meta">DOI: {r.doi ? <a href={`https://doi.org/${r.doi}`} target="_blank" rel="noopener noreferrer">{r.doi}</a> : na}{r.pmid && <> · PMID <a href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`} target="_blank" rel="noopener noreferrer">{r.pmid}</a></>}</p>
      <p className="srcs">{t('Found in')}: {r.sources.map((s) => <span className="badge" key={s}>{s}</span>)}</p>
      <details><summary>{t('Abstract')}</summary><p className="abs">{r.abstract || na}</p></details>
      <div className="row">{(r.doi || r.url) && <a className="btn btn-secondary btn-sm" href={r.doi ? `https://doi.org/${r.doi}` : r.url} target="_blank" rel="noopener noreferrer">{t('Open publication')}</a>}
        <Btn small kind={inLib ? 'ghost' : 'primary'} disabled={inLib} onClick={() => { savePaper({ title: r.title, authors: r.authors, year: r.year, journal: r.journal, jabbr: r.jabbr, vol: r.vol, issue: r.issue, pages: r.pages, doi: r.doi, pmid: r.pmid, url: r.url, abstract: r.abstract.slice(0, 1500), source: r.sources.join(', ') }); setMsg(t('Saved to library')); }}>{inLib ? t('Saved to library') : t('Save paper')}</Btn>
        <Btn small kind="ghost" onClick={() => { setPending({ ref: r }); go('/references'); }}>{t('Cite')}</Btn>{msg && <span className="hint">{msg}</span>}</div>
    </div></article>;
}
export function Finder() {
  const { t, pending, setPending } = useApp();
  const [q, setQ] = React.useState(''); const [mod, setMod] = React.useState('Any'); const [y1, setY1] = React.useState(String(thisYear - 10)); const [y2, setY2] = React.useState(String(thisYear));
  const [src, setSrc] = React.useState(SRC); const [busy, setBusy] = React.useState(false); const [res, setRes] = React.useState(null); const [verr, setVerr] = React.useState('');
  const run = async (query = q) => {
    if (!query.trim()) { setVerr('Enter a topic or keywords first.'); return; }
    const a = y1 ? parseInt(y1, 10) : 0, b = y2 ? parseInt(y2, 10) : 0;
    if ((y1 && !(a >= 1800 && a <= thisYear + 1)) || (y2 && !(b >= 1800 && b <= thisYear + 1)) || (a && b && a > b)) { setVerr('Years must be valid, and "from" cannot be after "to".'); return; }
    if (!src.length) { setVerr('Choose at least one source.'); return; }
    setVerr(''); setBusy(true); setRes(null);
    setRes(await searchAll(query.trim(), a || '', b || '', mod === 'Any' ? '' : mod, src)); setBusy(false);
  };
  React.useEffect(() => { if (pending?.q) { setQ(pending.q); setPending(null); run(pending.q); } }, []);
  const toggle = (s) => setSrc(src.includes(s) ? src.filter((x) => x !== s) : [...src, s]);
  return <Page title={t('Previous Studies Finder')} sub={t('Search PubMed, Europe PMC, Crossref and OpenAlex. Real records only.')}>
    <Card>
      <Input label={t('Topic or keywords')} value={q} onChange={setQ} placeholder="e.g. lung nodule malignancy prediction" onKeyDown={(e) => { if (e.key === 'Enter' && !busy) run(); }} />
      <Chips label={t('Imaging modality')} value={mod} onChange={setMod} options={[{ v: 'Any', l: t('Any') }, ...MODALITIES.map((x) => ({ v: x, l: t(x) }))]} />
      <div className="grid2"><Input label={t('Year from')} value={y1} onChange={setY1} inputMode="numeric" /><Input label={t('Year to')} value={y2} onChange={setY2} inputMode="numeric" /></div>
      <div className="field"><span className="lbl">{t('Sources')}</span><div className="chips">{SRC.map((s) => <button type="button" key={s} className={`chip${src.includes(s) ? ' on' : ''}`} aria-pressed={src.includes(s)} onClick={() => toggle(s)}>{s}</button>)}</div></div>
      {verr && <Note tone="err">{verr}</Note>}
      <div className="row"><Btn onClick={() => run()} disabled={busy}>{busy ? t('Searching...') : t('Search')}</Btn></div>
    </Card>
    {busy && <Spinner text={t('Searching...')} />}
    {res && <>
      {Object.entries(res.errors).map(([s, e]) => <Note tone="err" key={s}><strong>{s}</strong>: {e}. Results from the other sources are still shown.</Note>)}
      <Card title={`${res.items.length} ${t('Results')}`} right={<span className="hint">{Object.entries(res.totals).map(([s, n]) => `${s}: ${n.toLocaleString('en-US')}`).join(' · ')}</span>}>
        {res.items.length === 0 ? <p>{t('No results.')}</p> : <>
          <p className="hint">Up to 20 records per source, merged and de-duplicated by DOI, PMID or title. Counts above are each source's total matches. The modality filter adds imaging keywords to the query. Open the publication to confirm details before you cite.</p>
          {res.items.map((r, i) => <ResultCard key={i} r={r} n={i + 1} />)}</>}
      </Card></>}
  </Page>;
}
