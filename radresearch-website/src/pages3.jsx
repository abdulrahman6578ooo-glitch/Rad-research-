import React from 'react';
import { useApp, Btn, Card, Input, Select, Chips, Copy, Note, Page, Field } from './ui';
import { MODALITIES } from './api';
import { download, toCSV, toXLSX } from './exporter';
import { tableRows } from './pages2';
import { describe, diag, fmt, kappa, kappaWords, nDiagnostic, nProportion, nTwoMeans, nTwoProps, nMean, nCorr, fpc, dropout, num, parseNumbers, pct, t95, wilson, zA } from './lib';

const isCount = (x) => Number.isInteger(x) && x >= 0;
const need = (v, keys) => keys.every((k) => String(v[k] ?? '').trim() !== '');
const ci = (a) => `${pct(a[0])} to ${pct(a[1])}`;

function Calc({ cfg }) {
  const { t } = useApp(); const [v, setV] = React.useState({}); const [out, setOut] = React.useState(null);
  const set = (k) => (x) => { setV({ ...v, [k]: x }); setOut(null); };
  const run = () => { const r = cfg.compute(v); setOut(r); };
  return <Card title={t(cfg.title)}>
    {cfg.modes && <Chips label="Method" value={v.mode || cfg.modes[0].v} onChange={(m) => { setV({ ...v, mode: m }); setOut(null); }} options={cfg.modes} />}
    {(cfg.modes ? cfg.fields[v.mode || cfg.modes[0].v] : cfg.fields).map((f) => <Input key={f.k} label={f.label} value={v[f.k] ?? ''} onChange={set(f.k)} area={f.area} placeholder={f.ph} inputMode={f.area ? undefined : 'decimal'} />)}
    <div className="row"><Btn onClick={run}>{t('Calculate')}</Btn><Btn kind="secondary" onClick={() => { setV(cfg.example(v.mode)); setOut(null); }}>{t('Use example')}</Btn><Btn kind="ghost" onClick={() => { setV({}); setOut(null); }}>{t('Reset')}</Btn></div>
    {out && (typeof out === 'string' ? <Note tone="err">{out}</Note> : <div className="result" role="status"><h4>{t('Result')}</h4><dl className="facts">{out.rows.map(([a, b]) => <React.Fragment key={a}><dt>{a}</dt><dd>{b}</dd></React.Fragment>)}</dl>{out.note && <p className="hint">{out.note}</p>}</div>)}
    <div className="doc"><h4>{t('Formula')}</h4><pre>{cfg.formula}</pre><h4>{t('Explanation')}</h4><p>{cfg.explain}</p><h4>{t('Example')}</h4><p>{cfg.exampleText}</p></div>
  </Card>;
}

const MEAN = { title: 'Mean Calculator', fields: [{ k: 'x', label: 'Values (separated by commas, spaces or new lines)', area: true }], formula: 'mean = (x1 + x2 + ... + xn) / n', explain: 'The arithmetic mean is the sum of all values divided by how many there are. It is sensitive to extreme values, so also check the median when data are skewed.', exampleText: '12, 14, 9, 15, 10 gives n = 5, sum = 60, mean = 12.', example: () => ({ x: '12, 14, 9, 15, 10' }),
  compute: (v) => { const xs = parseNumbers(v.x || ''); if (!xs.length) return 'Enter at least one number.'; const raw = (v.x || '').replace(/[\s,;]+/g, ' ').trim().split(' ').filter(Boolean); if (raw.length !== xs.length) return 'Some entries are not numbers. Use digits only, separated by commas, spaces or new lines.'; const r = describe(xs); return { rows: [['n', r.n], ['Sum', fmt(r.sum)], ['Mean', fmt(r.mean)], ['Median', fmt(r.median)], ['Min to max', `${fmt(r.min)} to ${fmt(r.max)}`]] }; } };
const SD = { title: 'Standard Deviation Calculator', fields: [{ k: 'x', label: 'Values (separated by commas, spaces or new lines)', area: true }], formula: 'Sample SD s = sqrt( sum((xi - mean)^2) / (n - 1) )\nPopulation SD σ = sqrt( sum((xi - mean)^2) / n )\nSEM = s / sqrt(n)    95% CI = mean ± t(0.975, n-1) × SEM', explain: 'The standard deviation shows how spread out the values are around the mean. Use the sample SD (n-1) when your data are a sample of a larger group, which is almost always the case in research. The confidence interval uses the t distribution.', exampleText: '12, 14, 9, 15, 10: mean 12, sum of squares 26, sample SD = sqrt(26/4) = 2.55.', example: () => ({ x: '12, 14, 9, 15, 10' }),
  compute: (v) => { const xs = parseNumbers(v.x || ''); const raw = (v.x || '').replace(/[\s,;]+/g, ' ').trim().split(' ').filter(Boolean); if (xs.length < 2) return 'Enter at least two numbers.'; if (raw.length !== xs.length) return 'Some entries are not numbers.'; const r = describe(xs); return { rows: [['n', r.n], ['Mean', fmt(r.mean)], ['Sample SD (n-1)', fmt(r.sd)], ['Population SD (n)', fmt(r.sdp)], ['Variance (sample)', fmt(r.sd ** 2)], ['SEM', fmt(r.sem)], ['95% CI of the mean', `${fmt(r.lo)} to ${fmt(r.hi)} (t = ${fmt(t95(r.n - 1))})`]] }; } };
const f2 = (a, b, la, lb) => [{ k: a, label: la, ph: 'whole number' }, { k: b, label: lb, ph: 'whole number' }];
const SENS = { title: 'Sensitivity Calculator', fields: f2('tp', 'fn', 'True positives (TP)', 'False negatives (FN)'), formula: 'Sensitivity = TP / (TP + FN)', explain: 'Sensitivity is the proportion of people who truly have the condition that the test correctly calls positive. 95% confidence interval by the Wilson score method.', exampleText: 'TP = 90, FN = 10: sensitivity = 90 / 100 = 90.0%.', example: () => ({ tp: '90', fn: '10' }),
  compute: (v) => { const [a, b] = [num(v.tp), num(v.fn)]; if (!need(v, ['tp', 'fn'])) return 'Enter both counts.'; if (!isCount(a) || !isCount(b)) return 'Counts must be whole numbers, 0 or more.'; if (a + b === 0) return 'TP + FN must be above 0.'; return { rows: [['Sensitivity', pct(a / (a + b), 2)], ['95% CI (Wilson)', ci(wilson(a, a + b))], ['Diseased cases', a + b]] }; } };
const SPEC = { title: 'Specificity Calculator', fields: f2('tn', 'fp', 'True negatives (TN)', 'False positives (FP)'), formula: 'Specificity = TN / (TN + FP)', explain: 'Specificity is the proportion of people without the condition that the test correctly calls negative. 95% CI by the Wilson score method.', exampleText: 'TN = 80, FP = 20: specificity = 80 / 100 = 80.0%.', example: () => ({ tn: '80', fp: '20' }),
  compute: (v) => { const [a, b] = [num(v.tn), num(v.fp)]; if (!need(v, ['tn', 'fp'])) return 'Enter both counts.'; if (!isCount(a) || !isCount(b)) return 'Counts must be whole numbers, 0 or more.'; if (a + b === 0) return 'TN + FP must be above 0.'; return { rows: [['Specificity', pct(a / (a + b), 2)], ['95% CI (Wilson)', ci(wilson(a, a + b))], ['Non-diseased cases', a + b]] }; } };
const pv = (kindPPV) => ({
  modes: [{ v: 'counts', l: 'From a 2×2 table' }, { v: 'prev', l: 'From Se, Sp and prevalence' }],
  fields: { counts: kindPPV ? f2('tp', 'fp', 'True positives (TP)', 'False positives (FP)') : f2('tn', 'fn', 'True negatives (TN)', 'False negatives (FN)'), prev: [{ k: 'se', label: 'Sensitivity (%, 0 to 100)' }, { k: 'sp', label: 'Specificity (%, 0 to 100)' }, { k: 'pr', label: 'Disease prevalence (%, above 0 and below 100)' }] },
  example: (m) => (m === 'prev' ? { mode: 'prev', se: '90', sp: '80', pr: '10' } : kindPPV ? { mode: 'counts', tp: '90', fp: '20' } : { mode: 'counts', tn: '80', fn: '10' }),
  compute: (v) => {
    if ((v.mode || 'counts') === 'prev') { const [se, sp, pr] = [num(v.se) / 100, num(v.sp) / 100, num(v.pr) / 100]; if (![v.se, v.sp, v.pr].every((x) => String(x ?? '').trim())) return 'Enter sensitivity, specificity and prevalence.'; if (!(se >= 0 && se <= 1 && sp >= 0 && sp <= 1)) return 'Sensitivity and specificity must be between 0 and 100.'; if (!(pr > 0 && pr < 1)) return 'Prevalence must be above 0 and below 100.';
      const val = kindPPV ? (se * pr) / (se * pr + (1 - sp) * (1 - pr)) : (sp * (1 - pr)) / (sp * (1 - pr) + (1 - se) * pr); return { rows: [[kindPPV ? 'PPV' : 'NPV', pct(val, 2)], ['Prevalence used', pct(pr, 2)]], note: 'Bayes theorem. Predictive values depend on prevalence, so use the prevalence of the population where the test will be used.' }; }
    const keys = kindPPV ? ['tp', 'fp'] : ['tn', 'fn']; if (!need(v, keys)) return 'Enter both counts.'; const [a, b] = keys.map((k) => num(v[k])); if (!isCount(a) || !isCount(b)) return 'Counts must be whole numbers, 0 or more.'; if (a + b === 0) return 'The two counts must add up to more than 0.';
    return { rows: [[kindPPV ? 'PPV' : 'NPV', pct(a / (a + b), 2)], ['95% CI (Wilson)', ci(wilson(a, a + b))]], note: 'This value reflects the prevalence in your own sample. In a case-control sample use the Se, Sp and prevalence method.' }; },
});
const PPV = { title: 'Positive Predictive Value (PPV)', ...pv(true), formula: 'PPV = TP / (TP + FP)\nPPV = Se × Prev / ( Se × Prev + (1 - Sp) × (1 - Prev) )', explain: 'PPV is the probability that a person with a positive test truly has the condition.', exampleText: 'TP = 90, FP = 20: PPV = 90 / 110 = 81.8%. With Se 90%, Sp 80% and prevalence 10%: PPV = 33.3%.' };
const NPV = { title: 'Negative Predictive Value (NPV)', ...pv(false), formula: 'NPV = TN / (TN + FN)\nNPV = Sp × (1 - Prev) / ( Sp × (1 - Prev) + (1 - Se) × Prev )', explain: 'NPV is the probability that a person with a negative test truly does not have the condition.', exampleText: 'TN = 80, FN = 10: NPV = 80 / 90 = 88.9%. With Se 90%, Sp 80% and prevalence 10%: NPV = 98.6%.' };

function Kappa() {
  const { t } = useApp(); const [k, setK] = React.useState('2'); const [c, setC] = React.useState({}); const [out, setOut] = React.useState(null);
  const size = Number(k);
  const run = () => { const m = []; for (let i = 0; i < size; i++) { m.push([]); for (let j = 0; j < size; j++) { const raw = String(c[`${i}${j}`] ?? '').trim(); if (raw === '') return setOut('Fill every cell. Use 0 where there are no cases.'); const x = num(raw); if (!isCount(x)) return setOut('Each cell must be a whole number, 0 or more.'); m[i].push(x); } } const r = kappa(m); if (!r) return setOut('There must be at least one case.'); if (r.pe === 1) return setOut('Kappa is undefined: both readers used a single category for every case.'); setOut(r); };
  const ex = () => { setK('2'); setC({ '00': '20', '01': '5', '10': '10', '11': '15' }); setOut(null); };
  return <Card title={t("Cohen's Kappa Calculator")}>
    <Chips label="Number of categories" value={k} onChange={(x) => { setK(x); setOut(null); }} options={['2', '3', '4']} />
    <p className="hint">Rows are reader A, columns are reader B. Enter how many cases fall in each cell.</p>
    <div className="kgrid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>{Array.from({ length: size * size }, (_, n) => { const i = Math.floor(n / size), j = n % size; return <input key={n} className="inp" inputMode="numeric" aria-label={`A${i + 1} B${j + 1}`} placeholder={`A${i + 1}/B${j + 1}`} value={c[`${i}${j}`] ?? ''} onChange={(e) => { setC({ ...c, [`${i}${j}`]: e.target.value }); setOut(null); }} />; })}</div>
    <div className="row"><Btn onClick={run}>{t('Calculate')}</Btn><Btn kind="secondary" onClick={ex}>{t('Use example')}</Btn><Btn kind="ghost" onClick={() => { setC({}); setOut(null); }}>{t('Reset')}</Btn></div>
    {out && (typeof out === 'string' ? <Note tone="err">{out}</Note> : <div className="result"><h4>{t('Result')}</h4><dl className="facts"><dt>Cohen's kappa</dt><dd>{fmt(out.kappa, 3)} (95% CI {fmt(out.lo, 3)} to {fmt(out.hi, 3)})</dd><dt>Strength (Landis and Koch)</dt><dd>{kappaWords(out.kappa)}</dd><dt>Observed agreement</dt><dd>{pct(out.po)}</dd><dt>Expected by chance</dt><dd>{pct(out.pe)}</dd><dt>Cases</dt><dd>{out.n}</dd></dl><p className="hint">Unweighted kappa with the simple large-sample standard error. For ordinal scores use weighted kappa in statistical software.</p></div>)}
    <div className="doc"><h4>{t('Formula')}</h4><pre>κ = (po - pe) / (1 - pe)\npo = sum of diagonal cells / n\npe = sum over categories of (row total × column total) / n²\nSE ≈ sqrt( po(1 - po) / ( n (1 - pe)² ) )</pre><h4>{t('Explanation')}</h4><p>Kappa measures agreement between two readers beyond what chance alone would give. 0 means chance agreement, 1 means perfect agreement.</p><h4>{t('Example')}</h4><p>2×2 table: 20, 5 / 10, 15 gives po = 0.70, pe = 0.50, kappa = 0.40 (fair).</p></div>
  </Card>;
}

// ---- sample size ----
const DES = [{ v: 'prev', l: 'Prevalence / one proportion' }, { v: 'diag', l: 'Diagnostic accuracy' }, { v: 'means', l: 'Compare two means' }, { v: 'props', l: 'Compare two proportions' }, { v: 'mean1', l: 'Estimate one mean' }, { v: 'corr', l: 'Correlation' }];
const ASSUME = {
  prev: ['Simple random sample from a large population (finite population correction optional).', 'Normal approximation to the binomial, two-sided confidence interval.', 'Precision d is the half-width of the interval, as an absolute proportion.', 'Use P = 0.5 when the true proportion is unknown: it gives the largest n.'],
  diag: ['Buderer method: precision of the confidence interval around the expected sensitivity or specificity.', 'Sensitivity is estimated among diseased cases only, so total n is divided by prevalence. Specificity uses non-diseased cases.', 'The larger of the two totals is required to estimate both with the stated precision.', 'This is for estimating accuracy, not for comparing two tests.'],
  means: ['Two independent groups of equal size, continuous outcome with roughly normal distribution.', 'Same standard deviation in both groups, two-sided test.', 'Formula n per group = 2 (Zα/2 + Zβ)² σ² / Δ².', 'Not for paired designs or unequal group sizes.'],
  props: ['Two independent groups of equal size, binary outcome.', 'Normal approximation with unpooled variance under the alternative and pooled under the null, two-sided test.', 'Not for paired designs, very small proportions or unequal groups.'],
  mean1: ['Estimating one population mean with a given margin of error E.', 'Known or well-estimated standard deviation, normal approximation, two-sided interval.'],
  corr: ['Test of a correlation coefficient against zero using the Fisher z transformation.', 'Two-sided test, bivariate normal data. Pearson r.', 'n = ((Zα/2 + Zβ) / C)² + 3, where C = 0.5 × ln((1 + r) / (1 - r)).'],
};
function SampleSize() {
  const { t } = useApp(); const [d, setD] = React.useState('prev'); const [v, setV] = React.useState({ conf: '0.95', power: '0.8', drop: '0' }); const [out, setOut] = React.useState(null);
  const S = (k) => (x) => { setV({ ...v, [k]: x }); setOut(null); };
  const F = (k, label, ph) => <Input label={label} value={v[k] ?? ''} onChange={S(k)} placeholder={ph} inputMode="decimal" />;
  const run = () => {
    const c = num(v.conf), pw = num(v.power), dr = num(v.drop || '0') / 100; const p01 = (x) => x > 0 && x < 1;
    if (![0.9, 0.95, 0.99].includes(c)) return setOut('Choose a confidence level.'); if (!(dr >= 0 && dr < 0.9)) return setOut('Dropout must be between 0 and 89 %.');
    let rows, base, note = '';
    if (d === 'prev') { const [p, e] = [num(v.p), num(v.e)]; if (!p01(p) || !p01(e)) return setOut('P and d must be proportions above 0 and below 1 (for example 0.5 and 0.05).'); base = nProportion(p, e, c); rows = [['Calculated n', base]]; if (String(v.N || '').trim()) { const N = num(v.N); if (!(Number.isInteger(N) && N > 1)) return setOut('Population size must be a whole number above 1.'); base = fpc(base, N); rows.push(['With finite population correction', base]); } }
    else if (d === 'diag') { const [s, e, pr] = [num(v.s), num(v.e), num(v.pr)]; if (!p01(s) || !p01(e) || !p01(pr)) return setOut('Expected value, precision and prevalence must be proportions above 0 and below 1.'); const a = nDiagnostic(s, e, pr, c), b = nDiagnostic(s, e, 1 - pr, c); base = Math.max(a, b); rows = [['Total n if estimating sensitivity', a], ['Total n if estimating specificity (same expected value)', b], ['Required (larger)', base]]; note = 'Run it again with your expected specificity if it differs from the sensitivity.'; }
    else if (d === 'means') { const [sd, df] = [num(v.sd), num(v.df)]; if (!(sd > 0) || !(df > 0)) return setOut('SD and the difference to detect must be above 0.'); if (![0.8, 0.9].includes(pw)) return setOut('Choose a power.'); base = nTwoMeans(sd, df, c, pw); rows = [['n per group', base]]; }
    else if (d === 'props') { const [a, b] = [num(v.p1), num(v.p2)]; if (!p01(a) || !p01(b) || a === b) return setOut('Enter two different proportions above 0 and below 1.'); if (![0.8, 0.9].includes(pw)) return setOut('Choose a power.'); base = nTwoProps(a, b, c, pw); rows = [['n per group', base]]; }
    else if (d === 'mean1') { const [sd, e] = [num(v.sd), num(v.e)]; if (!(sd > 0) || !(e > 0)) return setOut('SD and margin of error must be above 0.'); base = nMean(sd, e, c); rows = [['Calculated n', base]]; }
    else { const r = num(v.r); if (!(Math.abs(r) > 0 && Math.abs(r) < 1)) return setOut('Expected correlation r must be between -1 and 1 and not 0.'); if (![0.8, 0.9].includes(pw)) return setOut('Choose a power.'); base = nCorr(Math.abs(r), c, pw); rows = [['Calculated n (pairs)', base]]; }
    const final = dropout(base, dr); const perGroup = d === 'means' || d === 'props';
    rows.push([dr > 0 ? `With ${v.drop}% dropout${perGroup ? ' (per group)' : ''}` : 'Final recommended n', final]); if (perGroup) rows.push(['Total, both groups', final * 2]);
    setOut({ rows, note });
  };
  const ex = () => { const m = { prev: { p: '0.5', e: '0.05' }, diag: { s: '0.9', e: '0.05', pr: '0.3' }, means: { sd: '12', df: '5' }, props: { p1: '0.3', p2: '0.5' }, mean1: { sd: '12', e: '2' }, corr: { r: '0.3' } }[d]; setV({ conf: '0.95', power: '0.8', drop: '10', ...m }); setOut(null); };
  const FORM = { prev: 'n = Z² × P (1 - P) / d²\nFPC: n_adj = n / (1 + (n - 1) / N)', diag: 'Sensitivity: n = Z² × Se (1 - Se) / ( d² × Prevalence )\nSpecificity: n = Z² × Sp (1 - Sp) / ( d² × (1 - Prevalence) )', means: 'n per group = 2 (Zα/2 + Zβ)² σ² / Δ²', props: 'n per group = [ Zα/2 √(2 p̄ (1 - p̄)) + Zβ √(p1(1 - p1) + p2(1 - p2)) ]² / (p1 - p2)²', mean1: 'n = ( Z × σ / E )²', corr: 'n = ( (Zα/2 + Zβ) / C )² + 3,  C = 0.5 ln( (1 + r) / (1 - r) )' };
  const EX = { prev: 'P = 0.5, d = 0.05, 95%: n = 385.', diag: 'Se = 0.90, d = 0.05, prevalence 30%, 95%: 380 total for sensitivity.', means: 'SD 12, difference 5, 95%, power 80%: 91 per group.', props: 'p1 = 0.30, p2 = 0.50, 95%, power 80%: 93 per group.', mean1: 'SD 12, E = 2, 95%: 139.', corr: 'r = 0.3, 95%, power 80%: 85 pairs.' };
  return <Card title={t('Sample Size Calculator')}>
    <Chips label="Study design" value={d} onChange={(x) => { setD(x); setOut(null); }} options={DES} />
    <Note><strong>No single formula fits every design.</strong> Pick the design that matches your study and read its assumptions below.</Note>
    <Chips label="Confidence level" value={v.conf} onChange={S('conf')} options={[{ v: '0.9', l: '90%' }, { v: '0.95', l: '95%' }, { v: '0.99', l: '99%' }]} />
    {['means', 'props', 'corr'].includes(d) && <Chips label="Power" value={v.power} onChange={S('power')} options={[{ v: '0.8', l: '80%' }, { v: '0.9', l: '90%' }]} />}
    {d === 'prev' && <>{F('p', 'Expected proportion P (0 to 1)', '0.5')}{F('e', 'Precision d (0 to 1)', '0.05')}{F('N', 'Population size N (optional)', 'leave empty if very large')}</>}
    {d === 'diag' && <>{F('s', 'Expected sensitivity or specificity (0 to 1)', '0.9')}{F('e', 'Precision d (0 to 1)', '0.05')}{F('pr', 'Disease prevalence (0 to 1)', '0.3')}</>}
    {d === 'means' && <>{F('sd', 'Standard deviation σ', '12')}{F('df', 'Smallest difference worth detecting Δ', '5')}</>}
    {d === 'props' && <>{F('p1', 'Expected proportion in group 1 (0 to 1)', '0.30')}{F('p2', 'Expected proportion in group 2 (0 to 1)', '0.50')}</>}
    {d === 'mean1' && <>{F('sd', 'Standard deviation σ', '12')}{F('e', 'Margin of error E', '2')}</>}
    {d === 'corr' && F('r', 'Expected correlation r', '0.3')}
    {F('drop', 'Expected dropout or unusable images (%)', '10')}
    <div className="row"><Btn onClick={run}>{t('Calculate')}</Btn><Btn kind="secondary" onClick={ex}>{t('Use example')}</Btn><Btn kind="ghost" onClick={() => { setV({ conf: '0.95', power: '0.8', drop: '0' }); setOut(null); }}>{t('Reset')}</Btn></div>
    {out && (typeof out === 'string' ? <Note tone="err">{out}</Note> : <div className="result"><h4>{t('Result')}</h4><dl className="facts">{out.rows.map(([a, b]) => <React.Fragment key={a}><dt>{a}</dt><dd>{b}</dd></React.Fragment>)}</dl>{out.note && <p className="hint">{out.note}</p>}</div>)}
    <div className="doc"><h4>Assumptions and method</h4><ul>{ASSUME[d].map((a) => <li key={a}>{a}</li>)}</ul><h4>{t('Formula')}</h4><pre>{FORM[d]}{'\nDropout: n_final = n / (1 - dropout)'}</pre><h4>{t('Example')}</h4><p>{EX[d]}</p><p className="hint">Z values come from the normal distribution (1.645, 1.960, 2.576 for 90, 95, 99% confidence). Confirm the design and assumptions with a statistician before using the number in a protocol.</p></div>
  </Card>;
}

const LIST = [['size', 'Sample Size Calculator', null], ['mean', 'Mean Calculator', MEAN], ['sd', 'Standard Deviation Calculator', SD], ['sens', 'Sensitivity Calculator', SENS], ['spec', 'Specificity Calculator', SPEC], ['ppv', 'Positive Predictive Value (PPV)', PPV], ['npv', 'Negative Predictive Value (NPV)', NPV], ['kappa', "Cohen's Kappa Calculator", null]];
export function Calculators() {
  const { t } = useApp(); const [tab, setTab] = React.useState('size');
  const cur = LIST.find((x) => x[0] === tab);
  return <Page title={t('Research Calculators')} sub={t("Sample size, mean, SD, sensitivity, specificity, PPV, NPV and Cohen's kappa.")}>
    <Card><div className="chips" role="tablist">{LIST.map(([k, l]) => <button type="button" key={k} role="tab" aria-selected={tab === k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{t(l)}</button>)}</div></Card>
    {tab === 'size' ? <SampleSize /> : tab === 'kappa' ? <Kappa /> : <Calc key={tab} cfg={cur[2]} />}
  </Page>;
}

// ---------------- Library ----------------
export function Library() {
  const { t, state, add, upd, del, replaceAll, saveErr } = useApp();
  const [tab, setTab] = React.useState('papers'); const [proj, setProj] = React.useState(''); const [pname, setPname] = React.useState(''); const [note, setNote] = React.useState({ title: '', text: '', project: '' }); const [editNote, setEditNote] = React.useState(''); const [msg, setMsg] = React.useState('');
  const fileRef = React.useRef(null);
  const inP = (x) => !proj || x.project === proj;
  const pn = (id) => state.projects.find((p) => p.id === id)?.name || '';
  const projSel = (x, col) => <select className="inp sm" value={x.project || ''} aria-label={t('Project')} onChange={(e) => upd(col, x.id, { project: e.target.value })}><option value="">{t('No project')}</option>{state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
  const exportAll = () => download('radresearch-backup.json', JSON.stringify({ ...state, lang: undefined }, null, 1), 'application/json');
  const importAll = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(String(r.result)); if (!d || typeof d !== 'object' || !Array.isArray(d.papers)) throw new Error('This file is not a RadResearch backup.'); replaceAll({ projects: d.projects || [], papers: d.papers || [], topics: d.topics || [], tables: d.tables || [], notes: d.notes || [], refs: d.refs || [] }); setMsg('Backup imported.'); } catch (x) { setMsg(`Import failed: ${x.message}`); } }; r.readAsText(f); e.target.value = ''; };
  const tabs = [['papers', t('Papers'), state.papers.length], ['topics', t('Topics'), state.topics.length], ['tables', t('Tables'), state.tables.length], ['notes', t('Notes'), state.notes.length], ['projects', t('Projects'), state.projects.length]];
  return <Page title={t('My Research Library')} sub={t('Your Research Companion in Medical Imaging')}>
    <Note tone="warn">{t('Your data is saved only in this browser on this device. It does not synchronize across devices. Export a backup to move it.')}</Note>
    {saveErr && <Note tone="err">Could not save to this browser (storage may be full or blocked). Export a backup now.</Note>}
    <Card><div className="chips" role="tablist">{tabs.map(([k, l, n]) => <button type="button" key={k} role="tab" aria-selected={tab === k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l} ({n})</button>)}</div>
      {tab !== 'projects' && state.projects.length > 0 && <Select label={t('Project')} value={proj} onChange={setProj} options={[{ v: '', l: t('All projects') }, ...state.projects.map((p) => ({ v: p.id, l: p.name }))]} />}</Card>
    {tab === 'papers' && <Card title={t('Papers')} right={<a className="btn btn-secondary btn-sm" href="#/organizer">{t('Literature Review Organizer')}</a>}>{state.papers.filter(inP).length === 0 ? <p className="hint">No papers yet. Save them from the <a href="#/finder">Previous Studies Finder</a>.</p> : state.papers.filter(inP).map((p) => <div className="li" key={p.id}><div><strong>{p.title}</strong><p className="meta">{[p.authors && p.authors.slice(0, 80), p.year, p.journal].filter(Boolean).join(' · ')}{p.doi && <> · <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener noreferrer">DOI</a></>}</p></div><div className="row">{projSel(p, 'papers')}<Btn small kind="ghost" onClick={() => del('papers', p.id)}>{t('Delete')}</Btn></div></div>)}</Card>}
    {tab === 'topics' && <Card title={t('Topics')}>{state.topics.filter(inP).length === 0 ? <p className="hint">Saved titles, questions and objectives from the <a href="#/ideas">Idea Generator</a> appear here.</p> : state.topics.filter(inP).map((p) => <div className="li" key={p.id}><div><p>{p.text}</p><p className="meta">{[p.kind, p.modality, p.added].filter(Boolean).join(' · ')}</p></div><div className="row">{projSel(p, 'topics')}<Copy text={p.text} /><Btn small kind="ghost" onClick={() => del('topics', p.id)}>{t('Delete')}</Btn></div></div>)}</Card>}
    {tab === 'tables' && <Card title={t('Tables')}>{state.tables.length === 0 ? <p className="hint">Save a snapshot from the <a href="#/organizer">Literature Review Organizer</a> (Export section).</p> : state.tables.map((tb) => { const rows = tableRows(tb.rows); return <div className="li" key={tb.id}><div><strong>{tb.name}</strong><p className="meta">{tb.rows.length} studies · {tb.added}</p></div><div className="row"><Btn small kind="secondary" onClick={() => download(`${tb.name}.csv`, toCSV(rows), 'text/csv;charset=utf-8')}>CSV</Btn><Btn small kind="secondary" onClick={() => download(`${tb.name}.xlsx`, toXLSX(rows))}>Excel</Btn><Btn small kind="ghost" onClick={() => del('tables', tb.id)}>{t('Delete')}</Btn></div></div>; })}</Card>}
    {tab === 'notes' && <Card title={t('Notes')}>
      <Input label={t('Note title')} value={note.title} onChange={(v) => setNote({ ...note, title: v })} /><Input label={t('Note')} value={note.text} onChange={(v) => setNote({ ...note, text: v })} area />
      <Select label={t('Project')} value={note.project} onChange={(v) => setNote({ ...note, project: v })} options={[{ v: '', l: t('No project') }, ...state.projects.map((p) => ({ v: p.id, l: p.name }))]} />
      <div className="row"><Btn disabled={!note.title.trim() && !note.text.trim()} onClick={() => { if (editNote) { upd('notes', editNote, note); setEditNote(''); } else add('notes', note); setNote({ title: '', text: '', project: '' }); }}>{editNote ? t('Save') : t('Add')}</Btn>{editNote && <Btn kind="ghost" onClick={() => { setEditNote(''); setNote({ title: '', text: '', project: '' }); }}>{t('Cancel')}</Btn>}</div>
      {state.notes.filter(inP).map((n) => <div className="li" key={n.id}><div><strong>{n.title || '-'}</strong><p className="pre">{n.text}</p><p className="meta">{[pn(n.project), n.added].filter(Boolean).join(' · ')}</p></div><div className="row"><Btn small kind="secondary" onClick={() => { setEditNote(n.id); setNote({ title: n.title, text: n.text, project: n.project || '' }); window.scrollTo(0, 0); }}>{t('Edit')}</Btn><Btn small kind="ghost" onClick={() => del('notes', n.id)}>{t('Delete')}</Btn></div></div>)}</Card>}
    {tab === 'projects' && <Card title={t('Projects')}><div className="row"><input className="inp" style={{ maxWidth: 280 }} value={pname} onChange={(e) => setPname(e.target.value)} placeholder={t('Project name')} onKeyDown={(e) => { if (e.key === 'Enter' && pname.trim()) { add('projects', { name: pname.trim() }); setPname(''); } }} /><Btn disabled={!pname.trim()} onClick={() => { add('projects', { name: pname.trim() }); setPname(''); }}>{t('New project')}</Btn></div>
      {state.projects.map((p) => <div className="li" key={p.id}><div><strong>{p.name}</strong><p className="meta">{state.papers.filter((x) => x.project === p.id).length} papers · {state.topics.filter((x) => x.project === p.id).length} topics · {state.notes.filter((x) => x.project === p.id).length} notes</p></div><div className="row"><Btn small kind="ghost" onClick={() => { del('projects', p.id); ['papers', 'topics', 'notes'].forEach((c) => state[c].filter((x) => x.project === p.id).forEach((x) => upd(c, x.id, { project: '' }))); }}>{t('Delete')}</Btn></div></div>)}
      <p className="hint">Deleting a project keeps its papers, topics and notes. They become unassigned.</p></Card>}
    <Card title="Backup"><div className="row"><Btn kind="secondary" onClick={exportAll}>{t('Export backup')}</Btn><Btn kind="secondary" onClick={() => fileRef.current?.click()}>{t('Import backup')}</Btn><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importAll} /></div>{msg && <Note>{msg}</Note>}<p className="hint">Importing replaces what is saved in this browser.</p></Card>
  </Page>;
}
