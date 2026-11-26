import React from 'react';
import { makeT } from './i18n';

export const Ctx = React.createContext(null);
export const useApp = () => React.useContext(Ctx);
const KEY = 'radresearch.v2';
const EMPTY = { projects: [], papers: [], topics: [], tables: [], notes: [], refs: [], lang: 'en' };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function Provider({ children }) {
  const [state, setState] = React.useState(() => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return EMPTY; } });
  const [saveErr, setSaveErr] = React.useState('');
  const [route, setRoute] = React.useState(() => location.hash.replace(/^#/, '') || '/');
  const [pending, setPending] = React.useState(null);
  React.useEffect(() => { const f = () => { setRoute(location.hash.replace(/^#/, '') || '/'); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  React.useEffect(() => { document.documentElement.lang = state.lang; document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr'; }, [state.lang]);
  const commit = (fn) => setState((s) => { const n = fn(s); try { localStorage.setItem(KEY, JSON.stringify(n)); setSaveErr(''); } catch { setSaveErr('save'); } return n; });
  const t = makeT(state.lang);
  const api = {
    state, t, route, saveErr, pending, setPending, lang: state.lang,
    setLang: (l) => commit((s) => ({ ...s, lang: l })),
    go: (r) => { location.hash = r; },
    add: (col, item) => commit((s) => ({ ...s, [col]: [...s[col], { id: uid(), added: new Date().toISOString().slice(0, 10), ...item }] })),
    upd: (col, id, patch) => commit((s) => ({ ...s, [col]: s[col].map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    del: (col, id) => commit((s) => ({ ...s, [col]: s[col].filter((x) => x.id !== id) })),
    replaceAll: (data) => commit((s) => ({ ...EMPTY, ...data, lang: s.lang })),
    savePaper: (p, project = '') => {
      const dup = state.papers.some((x) => (p.doi && x.doi && x.doi.toLowerCase() === p.doi.toLowerCase()) || (p.pmid && x.pmid === p.pmid) || (x.title && x.title.toLowerCase() === p.title.toLowerCase()));
      if (dup) return false;
      api.add('papers', { aim: '', methodology: '', sample: '', modality: '', results: '', conclusion: '', project, ...p, id: undefined }); return true;
    },
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const Icon = ({ d, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d.split('|').map((p, i) => <path key={i} d={p} />)}</svg>;
export const ICONS = {
  idea: 'M9 18h6|M10 22h4|M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.3-4.3', table: 'M3 5h18v14H3z|M3 10h18|M9 5v14|M15 5v14',
  gap: 'M4 12h6|M14 12h6|M12 4v4|M12 16v4|M10 10l-2-2|M14 14l2 2', calc: 'M5 3h14v18H5z|M8 7h8|M8 12h2|M14 12h2|M8 16h2|M14 16h2', ref: 'M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z|M8 9h8|M8 13h5',
  lib: 'M4 19V5a2 2 0 0 1 2-2h12v16|M4 19a2 2 0 0 0 2 2h12|M9 7h6', menu: 'M3 6h18|M3 12h18|M3 18h18', x: 'M6 6l12 12|M18 6L6 18', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M3 12h18|M12 3a14 14 0 0 1 0 18|M12 3a14 14 0 0 0 0 18',
  logo: 'M3 12h4l2-6 4 12 2-6h6',
};

export function Btn({ children, kind = 'primary', small, ...p }) { return <button type="button" className={`btn btn-${kind}${small ? ' btn-sm' : ''}`} {...p}>{children}</button>; }
export function Card({ title, children, right, className = '' }) { return <section className={`card ${className}`}>{(title || right) && <div className="card-h"><h2>{title}</h2>{right}</div>}{children}</section>; }
export function Field({ label, children, hint }) { return <label className="field"><span className="lbl">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>; }
export function Input({ label, value, onChange, hint, area, ...p }) {
  const El = area ? 'textarea' : 'input';
  return <Field label={label} hint={hint}><El className="inp" value={value} onChange={(e) => onChange(e.target.value)} rows={area ? 3 : undefined} {...p} /></Field>;
}
export function Select({ label, value, onChange, options }) {
  return <Field label={label}><select className="inp" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}</select></Field>;
}
export function Chips({ label, value, onChange, options }) {
  return <div className="field"><span className="lbl">{label}</span><div className="chips" role="group">{options.map((o) => { const v = o.v ?? o; return <button type="button" key={v} className={`chip${value === v ? ' on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>{o.l ?? o}</button>; })}</div></div>;
}
export function Copy({ text, label, kind = 'ghost' }) {
  const { t } = useApp(); const [ok, setOk] = React.useState(false);
  const go = async () => {
    try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch {} a.remove(); }
    setOk(true); setTimeout(() => setOk(false), 1500);
  };
  return <Btn kind={kind} small onClick={go}>{ok ? t('Copied') : label || t('Copy')}</Btn>;
}
export const Note = ({ children, tone = 'info' }) => <div className={`note note-${tone}`}>{children}</div>;
export function Page({ title, sub, children }) { return <main className="page"><div className="page-h"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</main>; }
export function Spinner({ text }) { return <div className="spin" role="status"><i />{text}</div>; }

// ---- optional AI (Pollinations, free, no key) ----
export function AiAssist({ ready, prompt, label }) {
  const { t } = useApp(); const [out, setOut] = React.useState(''); const [busy, setBusy] = React.useState(false); const [err, setErr] = React.useState(''); const [wait, setWait] = React.useState(0);
  React.useEffect(() => { if (wait <= 0) return; const x = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(x); }, [wait]);
  const run = async () => {
    setBusy(true); setErr(''); setOut(''); const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 45000);
    try {
      const r = await fetch('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: 'You are a research methods assistant for radiology and medical imaging researchers. Be concrete and concise. Never invent citations, authors, statistics or DOIs. Say so when unsure. Plain text only.' }, { role: 'user', content: prompt() }] }) });
      if (r.status === 429) throw new Error('The free AI service is busy. Wait a minute and retry.');
      if (!r.ok) throw new Error(`The free AI service answered ${r.status}.`);
      const d = await r.json(); const txt = String(d?.choices?.[0]?.message?.content || '').trim(); if (!txt) throw new Error('Empty answer.'); setOut(txt);
    } catch (e) { setErr(e.name === 'AbortError' ? 'The AI took too long. The template results still work.' : (e.message || 'Network error') + ' The template results still work.'); }
    clearTimeout(to); setBusy(false); setWait(20);
  };
  return <div className="ai"><Note tone="warn"><strong>{t('Optional AI assist')}</strong>: {label} Free third-party service (Pollinations). Everything you send goes to that service: never enter patient data or unpublished results. AI output is unverified and can be wrong: it is never a source or a citation.</Note>
    <div className="row"><Btn kind="secondary" disabled={busy || wait > 0 || !ready} onClick={run}>{busy ? '...' : wait > 0 ? `${t('Ask the AI')} (${wait}s)` : t('Ask the AI')}</Btn>{out && <Copy text={out} />}</div>
    {err && <Note tone="err">{err}</Note>}{out && <div className="aiout"><span className="badge badge-warn">AI-generated, unverified</span>{out}</div>}</div>;
}
