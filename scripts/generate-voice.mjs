// Records the sentences of lines.mjs with Lola (ElevenLabs) -> audio/lola/<key>.mp3 and saetze.js.
//   node scripts/generate-voice.mjs --dry            what is missing, how many characters
//   node scripts/generate-voice.mjs                  record missing sentences one by one (needs ELEVENLABS_API_KEY
//                                                    or the cloud proxy, see leseritt/scripts/generate-voice.mjs)
//   node scripts/generate-voice.mjs --prompt=ride1   text of one batch for the ElevenLabs app/connector (model eleven_v4)
//   node scripts/generate-voice.mjs --split=ride1=C:/x.mp3 [--split=...]   cut such a recording into its sentences
//   node scripts/generate-voice.mjs --list           only rewrite saetze.js
// Splitting needs ffmpeg. Check the printed list: odd speeds (letters per second, marked !!) mean a wrong cut.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import lines from './lines.mjs';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'audio', 'lola');
const VOICE_ID = 'JudZUClAOU1jP3wA2eDG'; // "Lola - School, but Exciting!"
const args = process.argv.slice(2);
const opt = (n) => args.filter((a) => a.startsWith(`--${n}=`)).map((a) => a.slice(n.length + 3));
const file = (key) => join(OUT, `${key}.mp3`);
const ENCODE = ['-ac', '1', '-ar', '44100', '-b:a', '64k'];
// same loudness for every clip (single words would otherwise be much quieter or louder)
const LEVEL = 'loudnorm=I=-17:TP=-1.5:LRA=11';

/** Speech sections [start, end] of a recording, separated by pauses of at least minPause seconds. */
async function sections(src, minPause) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-i', src, '-af', `silencedetect=n=-38dB:d=${minPause}`, '-f', 'null', '-'], { maxBuffer: 1 << 26 });
  const [, h, m, s] = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const total = h * 3600 + m * 60 + Number(s);
  const starts = [...stderr.matchAll(/silence_start: (-?[\d.]+)/g)].map((x) => Number(x[1]));
  const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((x) => Number(x[1]));
  const out = [];
  let pos = 0;
  starts.forEach((st, i) => {
    if (st - pos > 0.12) out.push([pos, st]);
    pos = ends[i] ?? total;
  });
  if (total - pos > 0.12) out.push([pos, total]);
  return out;
}

/**
 * Which pieces belong to which sentence? A pause inside a sentence ("Hui, Galopp! ... Heb") can be as long as one between
 * two sentences, so pick the cuts that fit the expected length of every sentence best (dynamic programming).
 */
function assign(pieces, want) {
  const expect = want.map((l) => 0.3 + l.text.length * 0.062);
  const n = pieces.length, m = want.length;
  const best = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
  best[0][0] = { cost: 0 };
  for (let j = 1; j <= m; j++) for (let i = j; i <= n; i++) for (let k = Math.max(j - 1, i - 8); k < i; k++) {
    const prev = best[j - 1][k];
    if (!prev) continue;
    let cost = prev.cost + Math.log((pieces[i - 1][1] - pieces[k][0]) / expect[j - 1]) ** 2 * 3;
    for (let q = k + 1; q < i; q++) cost += Math.max(0, pieces[q][0] - pieces[q - 1][1] - 0.3); // long pause inside
    if (k) cost += Math.max(0, 0.8 - (pieces[k][0] - pieces[k - 1][1])) * 4; // short pause between
    if (!best[j][i] || cost < best[j][i].cost) best[j][i] = { cost, k };
  }
  if (!best[m][n]) return null;
  const out = [];
  for (let j = m, i = n; j > 0; j--) { const { k } = best[j][i]; out.unshift([pieces[k][0], pieces[i - 1][1]]); i = k; }
  return out;
}

async function split(batch, src) {
  const want = lines.filter((l) => l.batch === batch);
  const pieces = await sections(src, 0.25);
  const found = assign(pieces, want);
  if (!found) throw new Error(`${batch}: ${want.length} sentences expected, only ${pieces.length} pieces found`);
  mkdirSync(OUT, { recursive: true });
  for (let i = 0; i < want.length; i += 6) {
    await Promise.all(want.slice(i, i + 6).map((l, k) => {
      const [a, b] = found[i + k];
      const from = Math.max(0, a - 0.06), len = b - from + 0.14;
      return run('ffmpeg', ['-hide_banner', '-y', '-ss', String(from), '-t', String(len), '-i', src,
        '-af', `${LEVEL},afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse`, ...ENCODE, file(l.key)]);
    }));
  }
  console.log(`# ${batch}: ${want.length} sentences`);
  want.forEach((l, i) => {
    const d = found[i][1] - found[i][0], gap = i ? found[i][0] - found[i - 1][1] : 1;
    const ratio = d / (0.3 + l.text.length * 0.062);
    console.log(`${ratio < 0.6 || ratio > 1.7 || gap < 0.6 ? '!!' : '  '} ${d.toFixed(2)}s x${ratio.toFixed(2)} gap ${gap.toFixed(2)}  ${l.text}`);
  });
}

async function record(l) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy-injected', 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: l.text, model_id: 'eleven_v4', language_code: 'de' }),
  });
  if (!res.ok) throw new Error(`"${l.text}": ${res.status} ${(await res.text()).slice(0, 300)}`);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(file(l.key), Buffer.from(await res.arrayBuffer()));
}

/** saetze.js: key -> path with content hash, so a new recording gets a new URL. */
function writeList() {
  const map = {};
  for (const l of lines) {
    if (!existsSync(file(l.key))) continue;
    const v = createHash('sha1').update(readFileSync(file(l.key))).digest('hex').slice(0, 8);
    map[l.key] = `./audio/lola/${l.key}.mp3?v=${v}`;
  }
  writeFileSync(join(ROOT, 'saetze.js'), `/* Ganze Lola-Saetze der Huepfschule (erzeugt von scripts/generate-voice.mjs, nicht von Hand aendern) */\nwindow.SAETZE = ${JSON.stringify(map, null, 1)};\n`
    + `window.saetze = function (prefix) { var o = {}; for (var k in window.SAETZE) if (k.indexOf(prefix) === 0) o[k] = window.SAETZE[k]; return o; };\n`);
  console.log(`saetze.js: ${Object.keys(map).length} of ${lines.length} sentences`);
}

const missing = lines.filter((l) => !existsSync(file(l.key)));
if (opt('prompt').length) {
  console.log(lines.filter((l) => l.batch === opt('prompt')[0]).map((l) => l.text).join('\n\n[long pause]\n\n'));
} else if (args.includes('--dry')) {
  console.log(`${lines.length} sentences, ${missing.length} missing, ${missing.reduce((n, l) => n + l.text.length, 0)} characters`);
} else if (args.includes('--list')) {
  writeList();
} else if (opt('split').length) {
  const res = await Promise.allSettled(opt('split').map((s) => split(s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1))));
  res.filter((r) => r.status === 'rejected').forEach((r) => { console.error(r.reason.message); process.exitCode = 1; });
  writeList();
} else {
  for (const l of missing) await record(l);
  writeList();
}
