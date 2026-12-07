import { useEffect, useState } from 'react';
import { useReducedMotion } from '../landingHooks';
import abinesh from '../assets/abinesh-k.jpg';
import annamalai from '../assets/annamalai-p.jpg';

// User stories, right after the hero (design: Landing.dc.html, "From job seekers using Honne").
// Real users; both approved their quote and photo (8 Dec 2026). Never add a story without that.
const STORIES = [
  {
    name: 'Abinesh K', company: 'EY', role: 'Cloud & DevOps Engineer', photo: abinesh,
    quote: 'I applied to 100+ jobs and heard nothing back. With Honne I tailored my CV to every JD, checked the match, and started getting replies. Your CV speaks to the recruiter before you do.',
  },
  {
    name: 'Annamalai P', company: 'Infinite Computer Solutions', role: 'SharePoint & Power Apps Consultant', photo: annamalai,
    quote: 'Job hunting around a 9-to-5 was hard until Honne. Every CV is tailored to the JD, looks professional, and is saved with it, so past applications are easy to track. And Multiplayer AI saved me paying for another AI subscription.',
  },
];

const ROTATE_MS = 7000;
const pad = (n) => String(n).padStart(2, '0');

export default function Stories() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  // Moves to the next story every few seconds until the visitor picks one; never with reduced motion.
  useEffect(() => {
    if (reduce || !auto) return undefined;
    const t = window.setTimeout(() => setActive((i) => (i + 1) % STORIES.length), ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [active, auto, reduce]);

  const story = STORIES[active];
  return (
    <section id="stories" className="stories" aria-labelledby="stories-h">
      <div className="wrap frame" style={{ padding: '104px 32px 72px', textAlign: 'center' }}>
        <div className="st-hired">Hired</div>
        <h2 id="stories-h" className="lbl" style={{ margin: 0 }}>From job seekers using Honne</h2>
        <figure key={active} className="st-in" style={{ margin: 0 }} aria-live="polite">
          <blockquote className="st-quote"><span className="st-mark" aria-hidden="true">“</span>{story.quote}<span className="st-mark" aria-hidden="true">”</span></blockquote>
          <figcaption className="st-who"><strong>{story.name}</strong>, <strong className="st-co">{story.company}</strong>, {story.role}</figcaption>
        </figure>
        <div className="st-faces" role="group" aria-label="Choose a story">
          {STORIES.map((s, i) => (
            <button key={s.name} type="button" className={`st-face${i === active ? ' on' : ''}`} aria-pressed={i === active}
              aria-label={`Story from ${s.name}`} style={{ '--tilt': `${i % 2 ? 6 : -6}deg` }}
              onClick={() => { setActive(i); setAuto(false); }}>
              <img src={s.photo} alt="" width="72" height="72" />
            </button>
          ))}
        </div>
        <div className="st-count" aria-hidden="true">
          <span>{pad(active + 1)}</span>
          {STORIES.map((s, i) => <span key={s.name} className={`st-seg${i === active ? ' on' : ''}`}></span>)}
          <span>{pad(STORIES.length)}</span>
        </div>
      </div>
    </section>
  );
}
