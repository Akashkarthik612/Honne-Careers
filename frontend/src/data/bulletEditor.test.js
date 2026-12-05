import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import BulletEditor from '../pages/new/BulletEditor';

describe('bullet formatting presentation', () => {
  it('provides named formatting controls and renders the saved emphasis in preview', () => {
    const html = renderToStaticMarkup(createElement(BulletEditor, {
      bullet: { id: 'b1', text: 'Built **Azure** pipelines.', status: 'kept' },
      label: 'Bullet 1', canTailor: true,
    }));
    expect(html).toContain('aria-label="Bullet 1 formatting"');
    expect(html).toContain('aria-keyshortcuts="Control+B Meta+B"');
    expect(html).toContain('>Bold</button>');
    expect(html).toContain('>Unbold</button>');
    expect(html).toContain('aria-label="Bullet 1 formatted preview"');
    expect(html).toContain('Built <b>Azure</b> pipelines.');
    expect(html).toContain('Tailor to JD');
  });

  it('renders actual bold in an agent proposal instead of literal markers', () => {
    const html = renderToStaticMarkup(createElement(BulletEditor, {
      bullet: { id: 'b1', text: 'Built **Azure** pipelines.', status: 'review',
        original: 'Built Azure pipelines.', tailored: 'Built **Azure** pipelines.' },
      label: 'Bullet 1',
    }));
    expect(html).toContain('Built <b>Azure</b> pipelines.');
    expect(html).not.toContain('**Azure**');
    expect(html).toContain('Keep</button>');
    expect(html).toContain('Revert</button>');
  });
});
