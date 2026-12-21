// Every sentence Lola says in the Hüpfschule games: { key, text, batch }.
// key = file name audio/lola/<key>.mp3 and key in saetze.js; batch = recorded together in one go.
const list = [];
const add = (batch, key, text) => list.push({ key, text, batch });

// ---- ausritt (ride) ----
add('ride1', 'r-hallo', "Hallo! Los geht's! Heb einmal die Arme, dann galoppiert dein Pferd.");
add('ride1', 'r-galopp', 'Hui, Galopp!');
add('ride1', 'r-galopp-tipp', 'Hui, Galopp! Heb die Arme noch mal, dann trabt es wieder.');
add('ride1', 'r-trab', 'Brrr, wieder Trab.');
add('ride1', 'r-stamm', 'Achtung, ein Baumstamm! Spring gleich hoch!');
add('ride1', 'r-spring', 'Spring!');
add('ride1', 'r-ast', 'Achtung, ein tiefer Ast! Duck dich gleich!');
add('ride1', 'r-duck', 'Duck dich!');
add('ride1', 'r-sprung-gut1', 'Super gesprungen!');
add('ride1', 'r-sprung-gut2', 'Toll, was für ein Sprung!');
add('ride1', 'r-sprung-tipp', 'Beim nächsten Baumstamm spring mit hoch!');
add('ride1', 'r-duck-gut1', 'Gut geduckt!');
add('ride1', 'r-duck-gut2', 'Prima, schön tief geduckt!');
add('ride1', 'r-duck-tipp', 'Beim nächsten Ast duck dich ganz tief!');
add('ride1', 'r-fast', 'Fast!');
add('ride1', 'r-keintor', 'Reite durch ein Tor!');
add('ride1', 'r-ende', 'Ausritt geschafft! Toll gemacht!');
for (const [id, t] of [['stall', 'dem Stall'], ['huf', 'dem Huf'], ['maehne', 'der Mähne'], ['apfel', 'dem Apfel']]) {
  add('ride2', `r-tor-${id}`, `Reite durchs Tor mit ${t}!`);
  add('ride2', `r-kurz-${id}`, `Das Tor mit ${t}!`);
}
for (const l of 'PSHMRFKW') {
  add('ride2', `r-tor-${l.toLowerCase()}`, `Reite durchs richtige Tor! Was beginnt mit ${l}?`);
  add('ride2', `r-kurz-${l.toLowerCase()}`, `Was beginnt mit ${l}?`);
}
for (const w of ['Pferd', 'Sattel', 'Heu', 'Möhre', 'Reiten', 'Fohlen', 'Stall', 'Huf', 'Mähne', 'Koppel', 'Wald', 'Apfel']) {
  const id = w.toLowerCase().replace('ö', 'oe').replace('ä', 'ae');
  add('ride3', `r-ja-${id}`, `Richtig, ${w}!`);
  add('ride3', `r-war-${id}`, `Richtig war ${w}.`);
}

// ---- zahlen (star catcher) ----
export const NUM = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn',
  'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];
const Cap = (t) => t[0].toUpperCase() + t.slice(1);
add('num1', 'z-hallo', 'Hallo! Lehn dich nach links oder rechts. Fang die richtige Sternschnuppe!');
add('num1', 'z-meteor', 'Achtung, Meteoriten! Weich aus!');
add('num1', 'z-autsch', 'Autsch! Weich beim nächsten Mal aus.');
add('num1', 'z-ausgewichen', 'Super ausgewichen!');
add('num1', 'z-fast', 'Fast!');
add('num1', 'z-lehnen', 'Lehn dich zu einer Sternschnuppe!');
for (let n = 1; n <= 20; n++) add('num2', `z-ja-${n}`, `Richtig, ${NUM[n]}!`);
for (let n = 1; n <= 20; n++) add('num3', `z-war-${n}`, `Richtig war ${NUM[n]}.`);
for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) {
  add('add', `z-add-${a}-${b}`, `Wie viel ist ${NUM[a]} plus ${NUM[b]}?`);
  add('gap', `z-gap-${a}-${a + b}`, `${Cap(NUM[a])} plus wie viel ist ${NUM[a + b]}?`);
  add('sub', `z-sub-${a + b}-${b}`, `Wie viel ist ${NUM[a + b]} minus ${NUM[b]}?`);
}

// These four were misspoken ("zwei minus eins") in the batch above and are recorded again in another order.
const REDO = { 'z-sub-4-1': 'redo', 'z-sub-5-1': 'redo', 'z-sub-6-1': 'redo', 'z-sub-7-1': 'redo' };
list.forEach((l) => { if (REDO[l.key]) l.batch = REDO[l.key]; });
// levels (range 1-10 or 1-20 is chosen on the start screen, so no range is mentioned)
add('levels', 'z-level0', 'Willkommen auf dem Planeten Lila! Hier rechnen wir Plus.');
add('levels', 'z-level1', 'Willkommen auf dem Feuerplaneten! Hier rechnen wir Minus.');
add('levels', 'z-level2', 'Willkommen auf dem Planeten Lücke! Welche Zahl fehlt?');
add('levels', 'z-level3', 'Willkommen auf dem Regenbogenplaneten! Hier kommt alles gemischt.');
add('levels', 'z-ziel', 'Ziel erreicht! Die Rakete fliegt zum nächsten Planeten!');
add('levels', 'z-ende', 'Super gemacht! Du hast alle vier Planeten geschafft!');
add('levels', 'f-ziel', 'Da vorne ist das Ziel! Flieg durch den großen Bogen!');
// tasks above 10: first half + last number
for (let a = 1; a < 20; a++) add('half1', `z-hadd-${a}`, `Wie viel ist ${NUM[a]} plus …`);
for (let a = 11; a <= 20; a++) add('half2', `z-hsub-${a}`, `Wie viel ist ${NUM[a]} minus …`);
for (let a = 1; a < 20; a++) add('half2', `z-hgap-${a}`, `${Cap(NUM[a])} plus wie viel ist …`);
for (let n = 1; n <= 20; n++) add('half3', `z-n-${n}`, `… ${NUM[n]}?`);

// ---- lampen (light reaction game) ----
const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig'];
const word = (n) => (n <= 20 ? NUM[n] : n % 10 ? `${n % 10 === 1 ? 'ein' : NUM[n % 10]}und${TENS[Math.floor(n / 10)]}` : TENS[n / 10]);
add('lamp', 'l-hallo', 'Hallo! Gleich leuchten rund um dich Lampen auf. Tipp sie so schnell an, wie du kannst!');
add('lamp', 'l-los', 'Drei, zwei, eins, los!');
add('lamp', 'l-zehn', 'Noch zehn Sekunden!');
add('lamp', 'l-ende', 'Die Zeit ist um!');
add('lamp', 'l-rekord', 'Das ist ein neuer Rekord!');
add('lamp', 'l-toll', 'Toll gemacht, du bist richtig schnell!');
for (let n = 2; n <= 45; n++) add('lampn', `l-n-${n}`, `${Cap(word(n))} Lampen!`);

// ---- kloetzchen-turm (blocks) ----
add('block', 'k-hallo', 'Hallo! Wir bauen zusammen einen Turm aus Klötzchen. Zuerst üben wir die Bewegungen.');
add('block2', 'k-lehn-rechts', 'Lehn dich nach rechts! Dann wandert der Stein nach rechts.');
add('block2', 'k-lehn-links', 'Jetzt nach links lehnen! Dann wandert er nach links.');
add('block2', 'k-arme-drehen', 'Heb beide Arme hoch! Dann dreht sich der Stein.');
add('block', 'k-ueb-gut', 'Genau so!');
add('block', 'k-los', "Und wenn du in die Hocke gehst, fällt der Stein schneller. Los geht's!");
add('block', 'k-los-tasten', "Los geht's! Mit den Pfeiltasten schiebst und drehst du die Klötzchen.");
add('block', 'k-anfangen', 'Macht nichts, wir fangen einfach an!');
add('block', 'k-reihe1', 'Super, eine ganze Reihe!');
add('block', 'k-reihe2', 'Prima, noch eine Reihe!');
add('block', 'k-reihe3', 'Klasse gebaut!');
add('block', 'k-doppel', 'Wow, zwei Reihen auf einmal!');
add('block', 'k-dreifach', 'Drei Reihen auf einmal, super!');
add('block', 'k-vierfach', 'Vier Reihen auf einmal! Unglaublich!');
add('block', 'k-halb', 'Schon die Hälfte! Dein Turm wird richtig hoch.');
add('block', 'k-noch-4', 'Noch vier Reihen!');
add('block', 'k-noch-3', 'Noch drei Reihen!');
add('block', 'k-noch-2', 'Noch zwei Reihen!');
add('block', 'k-noch-1', 'Nur noch eine Reihe bis zur Fahne!');
add('block', 'k-voll', 'Oh, das Feld ist voll! Ich räume ein bisschen auf.');
add('block', 'k-ende', 'Geschafft! Dein Turm ist fertig. Super gebaut!');

// ---- torwart (goalkeeper) ----
add('goal', 't-tiere', 'Halte alle Tiere!');
add('goal', 't-obst', 'Halte alles Obst!');
add('goal', 't-b', 'Halte alles, was mit B beginnt!');
add('goal', 't-h', 'Halte alles, was mit H beginnt!');
add('goal', 't-gehalten1', 'Gehalten!');
add('goal', 't-gehalten2', 'Super gehalten!');
add('goal', 't-gehalten3', 'Klasse Parade!');
add('goal', 't-falsch', 'Das passt nicht. Lass den Ball durch!');
add('goal', 't-tor', 'Tor! Den Ball musst du halten.');
add('goal', 't-durch', 'Richtig durchgelassen!');
add('goal', 't-ende', 'Abpfiff! Toll gemacht!');

// ---- zauber (magic wand) ----
add('wand', 'b-hallo', 'Hallo! Nimm deinen Zauberstab und schreib den Buchstaben in die Luft.');
add('wand', 'b-stern', 'Fahr zum leuchtenden Stern!');
add('wand', 'b-ende', 'Du bist ein echter Schreib-Zauberer!');
const LETTERS = { L: 'Lampe', I: 'Igel', T: 'Tiger', H: 'Hut', O: 'Ohr', E: 'Esel', U: 'Uhr', A: 'Apfel', M: 'Mond', F: 'Fisch', N: 'Nase',
  W: 'Wolke', S: 'Sonne', K: 'Kuh', V: 'Vogel', Z: 'Zug' };
for (const [l, w] of Object.entries(LETTERS)) add('wand', `b-schreib-${l.toLowerCase()}`, `Schreib ein ${l}, wie ${w}!`);
for (const [l, w] of Object.entries(LETTERS)) add('wand2', `b-fertig-${l.toLowerCase()}`, `${l} wie ${w}! Zauberhaft!`);

// ---- roboter (robot mirror) ----
add('robot', 'm-hallo', 'Hallo, ich bin Robo, der Roboter! Mach mir alles nach.');
['Beide Arme hoch!', 'Arme zur Seite, wie ein Flugzeug!', 'Linken Arm hoch!', 'Rechten Arm hoch!', 'Linken Arm zur Seite!', 'Rechten Arm zur Seite!',
  'Links hoch, rechts zur Seite!', 'Links zur Seite, rechts hoch!', 'Beide Hände auf den Kopf!', 'Arme runter!'].forEach((t, i) => add('robot', `m-pose${i}`, t));
add('robot', 'm-gut1', 'Genau so!');
add('robot', 'm-gut2', 'Super gemacht!');
add('robot', 'm-langsam', "Zu langsam! Weiter geht's.");
add('robot', 'm-ende', 'Super! Du bist schneller als jeder Roboter!');
for (let n = 3; n <= 15; n++) add('robot', `m-serie${n}`, `${Cap(NUM[n])} richtig hintereinander!`);

// ---- flugzeug (plane) ----
for (const [key, text] of [
  ['hallo', 'Hallo! Streck die Arme aus wie Flügel, dann fliegen wir los!'],
  ['lenken', 'Linker Arm runter, dann fliegst du nach links. Rechter Arm runter, dann fliegst du nach rechts.'],
  ['tor', 'Flieg durch das Tor!'], ['rot', 'Flieg durch das rote Tor!'], ['blau', 'Flieg durch das blaue Tor!'],
  ['gruen', 'Flieg durch das grüne Tor!'], ['gelb', 'Flieg durch das gelbe Tor!'],
  ['groesser', 'Flieg durch die größere Zahl!'], ['kleiner', 'Flieg durch die kleinere Zahl!'],
  ['ja1', 'Super geflogen!'], ['ja2', 'Mitten durch!'], ['ja3', 'Toll gelenkt!'],
  ['falsch', 'Fast! Das andere Tor war richtig.'], ['daneben', 'Daneben! Beim nächsten Tor klappt es.'],
  ['arme', 'Streck die Arme weit aus!'], ['ende', 'Gelandet! Das war ein toller Flug!'],
]) add('plane', `f-${key}`, text);

export default list;
