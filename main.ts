import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Top-10 word frequency, least CPU wins.
// Words are lowercase a-z runs; everything else is a separator.
// Short words (<=10 letters) are encoded exactly as a base-27 number
// (digits 1..26, so length is implicit) and counted in a numeric Map,
// avoiding a string allocation per occurrence. Longer words use a
// string Map. The encoding is exact, never a hash, so distinct words
// can never merge.
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;
const short = new Map();
const long = new Map();
let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let code = 0;
  while (i < n && (c = buf[i]) >= 97 && c <= 122) {
    if (i - start < 10) code = code * 27 + (c - 96);
    i++;
  }
  if (i - start <= 10) {
    short.set(code, (short.get(code) || 0) + 1);
  } else {
    const w = buf.toString('latin1', start, i);
    long.set(w, (long.get(w) || 0) + 1);
  }
}
function decode(code) {
  const chars = [];
  while (code > 0) {
    const d = code % 27;
    chars.push(96 + d);
    code = (code - d) / 27;
  }
  chars.reverse();
  return String.fromCharCode(...chars);
}
// Keep the best ten: count descending, then word ascending (byte order,
// which for lowercase ASCII is plain string comparison).
const top = [];
function consider(word, count) {
  if (top.length === 10) {
    const last = top[9];
    if (count < last[1] || (count === last[1] && word > last[0])) return;
  }
  let j = top.length;
  while (j > 0 && (top[j - 1][1] < count || (top[j - 1][1] === count && top[j - 1][0] > word))) j--;
  top.splice(j, 0, [word, count]);
  if (top.length > 10) top.length = 10;
}
for (const [code, count] of short) {
  if (top.length === 10 && count < top[9][1]) continue;
  consider(decode(code), count);
}
for (const [word, count] of long) {
  if (top.length === 10 && count < top[9][1]) continue;
  consider(word, count);
}
let out = '';
for (const [word, count] of top) out += word + ' ' + count + '\n';
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
