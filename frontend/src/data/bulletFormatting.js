import { boldParts } from './cvModel';

// TAIL-4: textarea selection offsets refer to stored ** markers. Map them to visible
// characters, change only their emphasis, then restore a valid selection and markup.
export function formatBulletSelection(text, start, end, action) {
  if (!boldParts(text)) return { error: 'Finish the existing bold formatting before changing it.' };
  const offsets = [], letters = [], emphasis = [];
  let active = false;
  for (let i = 0; i < text.length; i += 1) {
    offsets[i] = letters.length;
    if (text.startsWith('**', i)) {
      offsets[i + 1] = letters.length;
      active = !active;
      i += 1;
    } else {
      letters.push(text[i]);
      emphasis.push(active);
    }
  }
  offsets[text.length] = letters.length;
  let left = offsets[Math.max(0, Math.min(start, text.length))];
  let right = offsets[Math.max(0, Math.min(end, text.length))];
  if (left >= right) return { error: 'Select words to bold or unbold.' };
  while (left < right && /\s/.test(letters[left])) left += 1;
  while (right > left && /\s/.test(letters[right - 1])) right -= 1;
  if (left >= right) return { error: 'Select words to bold or unbold.' };
  const bold = action === 'toggle' ? !emphasis.slice(left, right).every(Boolean) : action === 'bold';
  if (bold && letters.slice(left, right).includes('*')) {
    return { error: 'Select words without asterisks.' };
  }
  emphasis.fill(bold, left, right);

  // A partial unbold must not leave empty/whitespace-only ** spans behind.
  for (let i = 0; i < letters.length; i += 1) {
    if (!emphasis[i]) continue;
    let endOfRun = i + 1;
    while (endOfRun < letters.length && emphasis[endOfRun]) endOfRun += 1;
    let edge = i;
    while (edge < endOfRun && /\s/.test(letters[edge])) emphasis[edge++] = false;
    edge = endOfRun - 1;
    while (edge >= i && /\s/.test(letters[edge])) emphasis[edge--] = false;
    i = endOfRun - 1;
  }
  let result = '', previous = false;
  const starts = [], ends = [];
  for (let i = 0; i < letters.length; i += 1) {
    if (emphasis[i] !== previous) result += '**';
    starts[i] = result.length;
    result += letters[i];
    ends[i + 1] = result.length;
    previous = emphasis[i];
  }
  if (previous) result += '**';
  if (result.length > 600) return { error: 'Shorten this bullet before adding more formatting.' };
  return { text: result, start: starts[left], end: ends[right] };
}
