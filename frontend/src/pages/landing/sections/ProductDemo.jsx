import { useState } from 'react';
import { Link } from 'react-router-dom';
import CvDoc from '@/components/CvDoc';
import { profileToCv } from '@/data/cvModel';
import { templatePreviewProfile } from '@/data/templatePreview';

const profile = templatePreviewProfile('jake');
const sampleCv = profileToCv({
  ...profile,
  personal: { ...profile.personal, email: 'arjun@example.com', linkedin: '', github: '' },
  roles: [{
    ...profile.roles[0],
    bullets: [
      ...profile.roles[0].bullets,
      { id: 'b2', text: 'Built Python REST endpoints for updating customer accounts and tested invalid requests and error responses.' },
      { id: 'b3', text: 'Wrote SQL queries to check account records and documented test cases for engineering handoffs.' },
    ],
  }],
  projects: [
    {
      ...profile.projects[0],
      bullets: [
        ...profile.projects[0].bullets,
        { id: 'pb2', text: 'Designed PostgreSQL tables for job postings and applications and added filters by application stage.' },
      ],
    },
    {
      id: 'p2', name: 'Campus Events API', tech: 'Python, FastAPI, Git', year: '2025',
      bullets: [
        { id: 'p2b1', text: 'Built a REST API for event registration with request validation and duplicate signup checks.' },
        { id: 'p2b2', text: 'Documented setup and example requests so classmates could run the project locally.' },
      ],
    },
  ],
});

const sections = [
  ['education', 'Education'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['skills', 'Technical skills'],
];

export default function ProductDemo() {
  const [focus, setFocus] = useState(null);

  return (
    <section id="product-demo" className="product-demo wrap frame" aria-labelledby="product-demo-title">
      <div className="product-demo-intro">
        <h2 className="h2" id="product-demo-title">See how your CV could look for a specific job.</h2>
        <Link className="btn-p" to="/new/template">Try it with your CV</Link>
      </div>
      <div className="product-demo-frame">
        <div className="product-demo-toolbar">
          <strong>Jake’s Resume</strong>
          <div role="group" aria-label="Highlight a CV section">
            {sections.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={focus === id}
                onClick={() => setFocus(focus === id ? null : id)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="product-demo-workspace">
          <div className="product-demo-paper">
            <CvDoc cv={sampleCv} template="jake" focus={focus} />
          </div>
          <aside className="product-demo-fit" aria-label="Sample CV fit analysis">
            <p>Junior Backend Engineer · Kaveri Labs</p>
            <h3>How this CV fits the job</h3>
            <dl>
              <div><dt>Matched keywords</dt><dd>Python, FastAPI, PostgreSQL, SQL, Git, REST APIs</dd></div>
              <div><dt>Experience match</dt><dd>The internship and projects show API development and automated testing.</dd></div>
              <div><dt>Missing from this CV</dt><dd>Docker and CI/CD. Mention them only if you’ve used them.</dd></div>
            </dl>
            <small>Illustrative application</small>
          </aside>
        </div>
      </div>
    </section>
  );
}
