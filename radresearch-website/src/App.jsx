import './style.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider, useApp, Icon, ICONS } from './ui';
import { Home, ToolsPage, About, Ideas, Finder } from './pages1';
import { Organizer, Gaps, References } from './pages2';
import { Calculators, Library } from './pages3';

const ROUTES = { '/': Home, '/tools': ToolsPage, '/ideas': Ideas, '/finder': Finder, '/organizer': Organizer, '/gaps': Gaps, '/calculators': Calculators, '/references': References, '/library': Library, '/about': About };
function Shell() {
  const { t, route, lang, setLang } = useApp(); const [open, setOpen] = React.useState(false);
  const path = route.split('?')[0]; const Page = ROUTES[path] || Home;
  React.useEffect(() => setOpen(false), [route]);
  const nav = [['/', 'Home'], ['/tools', 'Research Tools'], ['/library', 'My Research Library'], ['/about', 'About']];
  const act = (p) => (p === '/' ? path === '/' : p === '/tools' ? ['/tools', '/ideas', '/finder', '/organizer', '/gaps', '/calculators', '/references'].includes(path) : path === p);
  return <>
    <header className="top"><div className="top-in">
      <a className="logo" href="#/"><span className="logo-m">R</span><span>RadResearch</span></a>
      <nav className={`nav${open ? ' open' : ''}`} aria-label="Main">{nav.map(([p, l]) => <a key={p} href={`#${p}`} className={act(p) ? 'on' : ''}>{t(l)}</a>)}</nav>
      <div className="top-r"><div className="lang" role="group" aria-label="Language"><button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button><button type="button" className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>العربية</button></div>
        <button type="button" className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></button></div>
    </div></header>
    <Page />
    <footer className="foot"><p>RadResearch · {t('Free research tools for Radiology and medical imaging. Data stays in your browser. No patient data should be entered.')}</p></footer>
  </>;<footer className="foot">
  <p>RadResearch · {t('Free research tools for medical imaging. Data stays in your browser. No patient data should be entered.')}</p>
  <p className="developer-credit">
    Designed & Developed by <strong>Abdulrahman Osama Fathy</strong>
  </p>
</footer>
}
createRoot(document.getElementById('root')).render(<Provider><Shell /></Provider>);
