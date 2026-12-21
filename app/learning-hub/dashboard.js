'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export default function Dashboard({ groups, panels }) {
  const [active, setActive] = useState('courses');
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef(null);
  const sectionIds = groups.flatMap(group => group.links.map(link => link.id));

  useEffect(() => {
    function syncSection() {
      const requested = window.location.hash.slice(1);
      setActive(Object.hasOwn(panels, requested) ? requested : 'courses');
    }

    syncSection();
    window.addEventListener('hashchange', syncSection);
    return () => window.removeEventListener('hashchange', syncSection);
  }, [panels]);

  function openSection(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const id = link?.hash.slice(1);
    if (!sectionIds.includes(id)) return;
    event.preventDefault();
    if (window.location.hash !== link.hash) window.location.hash = id;
    setActive(id);
    setMenuOpen(false);
    main.current.focus();
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="learning-hub hub-dashboard" onClick={openSection}>
      <aside className="hub-sidebar">
        <div className="hub-brand">
          <Link href="/">Charis Digital Skills Academy</Link>
          <button className="hub-menu-toggle" type="button" aria-controls="hub-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>
        <nav id="hub-menu" className={menuOpen ? 'hub-menu is-open' : 'hub-menu'} aria-label="Learning Hub sections">
          {groups.map(group => (
            <div className="hub-menu-group" key={group.title}>
              <p>{group.title}</p>
              {group.links.map(link => (
                <a href={`#${link.id}`} key={link.id} aria-current={active === link.id ? 'location' : undefined}>{link.label}</a>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="hub-content" id="hub-main" tabIndex={-1} ref={main}>
        <header className="hub-topbar">
          <h1>CHARIS DIGITAL EXPERTS LEARNING HUB</h1>
          <Link href="/courses.html">Academy courses ↗</Link>
        </header>
        {Object.entries(panels).map(([id, panel]) => (
          <div id={id} className="hub-view" hidden={active !== id} key={id}>{panel}</div>
        ))}
      </main>
    </div>
  );
}
