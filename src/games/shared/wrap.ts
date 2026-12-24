/**
 * Line breaking for text drawn on a canvas. Chinese has no spaces, so a line
 * may also break between two characters, but never before closing punctuation
 * or after an opening bracket.
 */
const CJK = '\\u3400-\\u9fff';
const OPEN = '（《「“';
const CLOSE = '。，、；：！？）》」”…—·.!?)';
const CHUNK = new RegExp(`[${OPEN}]*(?:[${CJK}]|[^${CJK}${OPEN}])[^${CJK}${OPEN}]*`, 'gu');
const HAS_CJK = new RegExp(`[${CJK}]`);
/** A Chinese character and what follows it: closing marks stay with it, a number or a foreign word doesn't. */
const TAIL = new RegExp(`^([${OPEN}]*[${CJK}][${CLOSE}]*)(?![${CLOSE}])(.+)$`, 'u');

/** The smallest pieces a line can be made of; `gap` = a space goes before it. */
function pieces(s: string): { s: string; gap: boolean }[] {
  return s.split(' ').flatMap((word) => {
    if (!HAS_CJK.test(word)) return [{ s: word, gap: true }];
    const parts = (word.match(CHUNK) ?? [word]).flatMap((p) => TAIL.exec(p)?.slice(1) ?? [p]);
    return parts.map((p, i) => ({ s: p, gap: i === 0 }));
  });
}

/** Split `s` into lines no wider than `max`, as told by `width`. One piece too long for a line gets a line of its own. */
export function wrapLines(s: string, max: number, width: (line: string) => number): string[] {
  const out: string[] = [];
  let line = '';
  for (const p of pieces(s)) {
    const test = line ? `${line}${p.gap ? ' ' : ''}${p.s}` : p.s;
    if (line && width(test) > max) {
      out.push(line);
      line = p.s;
    } else line = test;
  }
  if (line) out.push(line);
  return out;
}
