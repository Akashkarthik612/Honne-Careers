import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HonneMark } from '../../components/HonneMark';
import { CONTACT_EMAIL } from '../landing/landingData';
import './privacy.css';

// Privacy Policy (design: Privacy.dc.html, 8 Dec 2026). Every statement follows what the code does:
// Google sign-in only (AUTH-1), Supabase (DB, auth, private storage), Gemini for AI features,
// Render hosting, LangSmith metadata-only traces, APPLICATION_RETENTION_DAYS = 40 for
// applications and chats, export + DELETE /me in Settings. Change this page when any of those change.
// Highlighted <Ph> spans are details the founders still have to fill in.
const RETENTION_DAYS = 40;

function Ph({ children }) {
  return <mark className="ph">{children}</mark>;
}

function Mail() {
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}

const TOC = [
  ['pv-1', 'Who we are'], ['pv-2', 'What we collect'], ['pv-3', 'How we use it'], ['pv-4', 'Who we share it with'],
  ['pv-5', 'Where it is stored'], ['pv-6', 'How long we keep it'], ['pv-7', 'Your rights'], ['pv-8', 'Cookies and local storage'],
  ['pv-9', 'Security'], ['pv-10', 'Age'], ['pv-11', 'Changes'], ['pv-12', 'Contact and grievances'],
];

const PROVIDERS = [
  ['Supabase', 'Database, sign-in and private file storage', 'Your account data, profile, CVs, uploaded files, job descriptions, applications, agents and chats'],
  ['Google (sign-in)', 'Lets you sign in with your Google account', 'A sign-in request; Google sends back your name, email and picture'],
  ['Google (Gemini API)', 'Generates tailored CVs, analyses, bullet rewrites and agent replies', 'The profile, CV, job description and message text needed for the request'],
  ['Render', 'Hosts the Honne website and API', 'Data passing through our servers, and server logs'],
  ['LangSmith', 'Performance monitoring, when switched on', 'Timings, counts and technical IDs only, never your CV, job description or chat text'],
  ['Google Fonts', 'Serves the fonts on our pages', 'Your IP address and browser details when your browser loads a font'],
];

export default function PrivacyPage() {
  useEffect(() => {
    document.title = 'Privacy Policy · Honne Careers';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="hc-privacy">
      <header className="pv-nav">
        <div className="pv-navin">
          <Link className="pv-brand" to="/" aria-label="Honne Careers home">
            <HonneMark width={28} height={28} />
            <span className="pv-word">Honne <span>Careers</span></span>
          </Link>
          <Link className="pv-back" to="/">← Back to home</Link>
        </div>
      </header>

      <main className="pv-wrap">
        <nav className="pv-toc" aria-label="On this page">
          <p>On this page</p>
          {TOC.map(([id, label], i) => <a key={id} href={`#${id}`}>{i + 1}. {label}</a>)}
        </nav>

        <article>
          <span className="pv-lbl">Legal</span>
          <h1>Privacy Policy</h1>
          <p className="pv-dates">Effective <Ph>[date you publish]</Ph> · Last updated 8 December 2026</p>
          <div className="pv-intro"><strong>The short version.</strong> Your CVs, job descriptions and applications are yours. We use them to tailor your CV and run the agents you ask for. We send your content to Google’s Gemini AI only to produce those results. We don’t sell your data, we don’t show ads, and you can download or delete everything from Settings at any time.</div>

          <section id="pv-1">
            <h2><small>01</small>Who we are</h2>
            <p>Honne Careers (“Honne”, “we”, “us”) is an AI CV builder and job-search assistant available at honnecareers.com. It is operated by <Ph>[legal name of the person or company]</Ph>, <Ph>[postal address]</Ph>.</p>
            <p>This policy explains what data we collect when you use Honne, how we use it, who else handles it, and the choices you have. Under India’s Digital Personal Data Protection Act, 2023, we are the Data Fiduciary for your personal data. If you are in the European Union or the UK, we are the data controller under the GDPR.</p>
          </section>

          <section id="pv-2">
            <h2><small>02</small>What we collect</h2>
            <ul>
              <li><strong>Account data.</strong> Your name, email address and profile picture from Google when you sign in with Google. We never see your Google password. We also record your plan and when you accepted our Terms.</li>
              <li><strong>Your profile and CVs.</strong> Everything you type into your profile (for example your contact details, education, experience, projects, skills, languages and links such as LinkedIn or GitHub), CV files you upload (PDF, Word or LaTeX) and the text we extract from them, and the CVs Honne generates for you.</li>
              <li><strong>Your job search.</strong> Job descriptions you paste, the company and role, the applications you save (status, dates, referral details, your notes, and the exact CV and PDF you sent), and the fit and ATS analyses we produce.</li>
              <li><strong>Agents and chats.</strong> The custom agents you create (their names and instructions), the messages you send to agents and their replies.</li>
              <li><strong>Usage data.</strong> A count of the features you use (such as tailoring, PDF downloads and uploads) so we can apply plan limits, and your app settings. Our hosting provider also keeps standard server logs, which can include your IP address, browser type, pages requested and timestamps.</li>
            </ul>
            <p>We don’t use advertising or third-party analytics trackers. <Ph>[When paid plans launch: “We don’t see or store your card or UPI details. Payments are handled by [payment provider].”]</Ph></p>
          </section>

          <section id="pv-3">
            <h2><small>03</small>How we use it</h2>
            <ul>
              <li><strong>To provide Honne:</strong> building, tailoring, analysing and exporting your CVs, and saving each CV with its job description in your Database.</li>
              <li><strong>To run AI features:</strong> when you tailor a CV, run an analysis, rewrite a bullet or chat with an agent, the relevant parts of your profile, CV, job description and messages are sent to Google’s Gemini API to produce the result.</li>
              <li><strong>To apply plan limits</strong> and keep the service fair and secure, including preventing abuse.</li>
              <li><strong>To keep the service working:</strong> we record performance data such as timings, model names and counts. These records never include your CV, job description or chat text.</li>
              <li><strong>To contact you</strong> about your account or changes to this policy. We don’t send marketing email unless you opt in.</li>
            </ul>
            <p>We don’t use your CVs, job descriptions or chats to train AI models. <Ph>[Confirm Honne uses Gemini’s paid API tier. On the free tier Google may use submitted content to improve its products, and this sentence must change.]</Ph></p>
            <p>We process your data because you asked us to provide the service, on the basis of the consent you give when you sign up, and to meet our legal obligations. You can withdraw consent at any time by deleting your account.</p>
          </section>

          <section id="pv-4">
            <h2><small>04</small>Who we share it with</h2>
            <p>Honne relies on a small set of service providers. Each receives only what it needs to do its job:</p>
            <div className="pv-tablewrap">
              <table className="pv-table">
                <thead><tr><th>Provider</th><th>What they do</th><th>What they receive</th></tr></thead>
                <tbody>{PROVIDERS.map(([who, what, gets]) => <tr key={who}><td>{who}</td><td>{what}</td><td>{gets}</td></tr>)}</tbody>
              </table>
            </div>
            <p>We don’t sell your personal data, and we don’t share it with advertisers or data brokers. We may disclose data if the law requires it, for example in response to a valid court order.</p>
          </section>

          <section id="pv-5">
            <h2><small>05</small>Where it is stored</h2>
            <p>Your data is stored with Supabase in Singapore <Ph>[confirm the Supabase project region]</Ph>. Our API runs on Render in the United States, and Google processes AI requests on its own infrastructure. This means your data may be processed outside India or outside your country. Where the law requires it, we rely on our providers’ contractual safeguards for these transfers.</p>
          </section>

          <section id="pv-6">
            <h2><small>06</small>How long we keep it</h2>
            <ul>
              <li><strong>Saved applications</strong>, with their job description and CV PDF, are deleted automatically {RETENTION_DAYS} days after you last sent them.</li>
              <li><strong>Agent chats</strong> are deleted automatically {RETENTION_DAYS} days after they are created.</li>
              <li><strong>Your profile, CVs, uploaded files and custom agents</strong> stay while your account is active. You can delete individual items yourself at any time.</li>
              <li><strong>Deleting your account</strong> in Settings removes your profile, CVs, uploaded files, applications, agents, chats and sign-in straight away. This can’t be undone.</li>
              <li>Our providers may keep backup copies or server logs for a limited period (<Ph>[e.g. up to 7 days; check your Supabase and Render plans]</Ph>) before they are overwritten.</li>
            </ul>
          </section>

          <section id="pv-7">
            <h2><small>07</small>Your rights</h2>
            <p>Depending on where you live, including under India’s DPDP Act and the EU/UK GDPR, you have the right to:</p>
            <ul>
              <li><strong>Access</strong> your data. Download your profile, CVs, applications, agents, chats and settings as a file from <em>Settings → Data &amp; privacy</em>.</li>
              <li><strong>Correct</strong> it. Edit your profile and CVs in the app at any time.</li>
              <li><strong>Erase</strong> it. Delete individual items, or your whole account, from Settings.</li>
              <li><strong>Withdraw consent</strong>, object to specific processing, or receive your data in a portable format.</li>
              <li><strong>Nominate</strong> someone to exercise your rights if you die or become unable to (India).</li>
              <li><strong>Complain.</strong> Contact our Grievance Officer first (section 12). In India you can then approach the Data Protection Board of India; in the EU or UK, your local data protection authority (for example, CNIL in France).</li>
            </ul>
            <p>To exercise any right that isn’t available in the app, email <Mail />. We respond within <Ph>[30]</Ph> days.</p>
          </section>

          <section id="pv-8">
            <h2><small>08</small>Cookies and local storage</h2>
            <p>We keep you signed in by storing a session token in your browser’s local storage. We don’t use advertising or tracking cookies. Signing out removes the session from your browser.</p>
          </section>

          <section id="pv-9">
            <h2><small>09</small>Security</h2>
            <p>All traffic to Honne uses HTTPS. Uploaded CV files are kept in private storage. Every record and file is tied to your account at the database level, so other users can’t read it. No system is perfectly secure; if a breach affects your personal data, we will tell you and the relevant authorities as the law requires.</p>
          </section>

          <section id="pv-10">
            <h2><small>10</small>Age</h2>
            <p>Honne is for people aged <Ph>[18]</Ph> and over. We don’t knowingly collect data from children. If you believe a child has signed up, contact us and we will delete the account.</p>
          </section>

          <section id="pv-11">
            <h2><small>11</small>Changes to this policy</h2>
            <p>If we change this policy, we will update the date at the top. If the change is significant, we will tell you in the app before it takes effect.</p>
          </section>

          <section id="pv-12">
            <h2><small>12</small>Contact and grievances</h2>
            <p>Questions, requests or complaints about your data:</p>
            <ul>
              <li><strong>Email:</strong> <Mail /></li>
              <li><strong>Grievance Officer:</strong> <Ph>[name]</Ph>, <Ph>[email]</Ph></li>
              <li><strong>Post:</strong> <Ph>[postal address]</Ph></li>
            </ul>
          </section>
        </article>
      </main>

      <footer className="pv-foot">
        <div className="pv-footin"><span>© 2026 Honne Careers</span><span><Link to="/">Home</Link> · <Link to="/login">Sign in</Link></span></div>
      </footer>
    </div>
  );
}
