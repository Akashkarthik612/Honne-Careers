import { describe, expect, it } from 'vitest';
import { boldParts, plainText } from './cvModel';
import { formatBulletSelection } from './bulletFormatting';

function select(text, words, action) {
  const start = text.indexOf(words);
  return formatBulletSelection(text, start, start + words.length, action);
}

describe('bullet bold and unbold selection', () => {
  it('bolds an owned JD keyword without changing its words or spacing', () => {
    const input = 'Built Azure pipelines with Docker.';
    const next = select(input, 'Azure', 'bold');
    expect(next.text).toBe('Built **Azure** pipelines with Docker.');
    expect(next.text.slice(next.start, next.end)).toBe('Azure');
    expect(plainText(next.text)).toBe(input);
  });

  it('unbolds a whole phrase with or without its surrounding markers selected', () => {
    for (const words of ['Azure', '**Azure**']) {
      expect(select('Built **Azure** pipelines.', words, 'unbold').text).toBe('Built Azure pipelines.');
    }
  });

  it('unbolds part of a bold phrase without breaking neighboring emphasis', () => {
    const input = 'Built **Azure cloud pipelines** with Docker.';
    const next = select(input, 'cloud', 'unbold');
    expect(next.text).toBe('Built **Azure** cloud **pipelines** with Docker.');
    expect(plainText(next.text)).toBe(plainText(input));
    expect(boldParts(next.text)).not.toBeNull();
  });

  it('merges mixed emphasis without nesting markers and toggles it back', () => {
    const input = 'Built **Azure** cloud pipelines.';
    const next = select(input, '**Azure** cloud', 'toggle');
    expect(next.text).toBe('Built **Azure cloud** pipelines.');
    expect(select(next.text, 'Azure cloud', 'toggle').text).toBe('Built Azure cloud pipelines.');
  });

  it('preserves punctuation, newlines, Unicode and unrelated bold spans', () => {
    const input = '🚀 Built **C++** services.\nDéployed Azure—securely.';
    const next = select(input, 'Azure', 'bold');
    expect(next.text).toBe('🚀 Built **C++** services.\nDéployed **Azure**—securely.');
    expect(plainText(next.text)).toBe(plainText(input));
    expect(next.text.slice(next.start, next.end)).toBe('Azure');
  });

  it('keeps selected surrounding spaces outside bold', () => {
    expect(select('Built Azure pipelines.', ' Azure ', 'bold').text).toBe('Built **Azure** pipelines.');
  });

  it('rejects empty, whitespace, malformed and asterisk selections explicitly', () => {
    expect(formatBulletSelection('Azure', 0, 0, 'bold').error).toBeTruthy();
    expect(select('Azure   pipelines', '   ', 'bold').error).toBeTruthy();
    expect(select('Built **Azure', 'Azure', 'bold').error).toBeTruthy();
    expect(select('Built C* services', 'C*', 'bold').error).toBeTruthy();
  });

  it('enforces the existing saved-bullet length and still allows unbolding', () => {
    const input = 'Azure ' + 'a'.repeat(593);
    expect(select(input, 'Azure', 'bold').error).toBeTruthy();
    const bold = '**Azure** ' + 'a'.repeat(590);
    expect(select(bold, 'Azure', 'unbold').text).toBe('Azure ' + 'a'.repeat(590));
  });
});
