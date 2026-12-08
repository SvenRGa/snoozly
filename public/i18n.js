// UI texts. To add a language: copy the `en` block, translate it, and add it to LANGS.
// Strings are plain text or functions for texts with values in them.
export const LANGS = { de: 'Deutsch', en: 'English' };

const de = {
  locale: 'de-DE',
  child: 'Kind', editChild: 'Kind bearbeiten', addChild: 'Kind hinzufügen', language: 'Sprache',
  ring: '24-Stunden-Schlafuhr',
  napBtn: 'Tagschlaf', nightBtn: 'Nachtschlaf', wokeBtn: 'Aufgewacht',
  editTimes: 'Zeiten ändern', addPast: 'Nachtragen', prevDay: 'Vorheriger Tag', nextDay: 'Nächster Tag',
  today: 'Heute', remind: '10 Min. vorher erinnern',
  exportAll: 'Alle Daten exportieren (JSON)',
  last: 'Letzte', days: 'Tage', night: 'Nacht', nap: 'Tagschlaf',
  soundsTitle: 'Einschlafgeräusche', white: 'Weißes Rauschen', pink: 'Rosa Rauschen', brown: 'Braunes Rauschen',
  volume: 'Lautstärke', stopAfter: 'Stopp nach', never: 'nie', stop: 'Stopp',
  tabToday: 'Heute', tabLog: 'Verlauf', tabStats: 'Statistik', tabSounds: 'Geräusche',
  cancel: 'Abbrechen', segNight: 'Nacht', fellAsleep: 'Eingeschlafen', wokeUp: 'Aufgewacht',
  stillAsleep: 'Schläft noch', wakeNow: 'Jetzt aufgewacht', note: 'Notiz (optional)',
  delete: 'Löschen', save: 'Speichern', name: 'Name', birthdate: 'Geburtsdatum',
  notBorn: 'noch nicht geboren',
  age: (w, m) => m == null ? `${w} Wochen` : m < 24 ? `${m} Monate` : `${Math.floor(m / 12)} J. ${m % 12} M.`,
  kinds: { night: 'Nachtschlaf', nap: 'Tagschlaf', bedtime: 'Schlafenszeit' },
  sleepingLbl: night => night ? 'Nachtschlaf seit' : 'Tagschlaf seit',
  awakeLbl: 'Wach seit', noSleepYet: 'Noch kein Schlaf eingetragen',
  expectedWake: t => `Aufwachen voraussichtlich gegen ${t}`,
  nextUp: (nap, t, inD) => `${nap ? 'Nächster Tagschlaf' : 'Schlafenszeit'} ~${t} (${inD ? 'in ' + inD : 'jetzt'})`,
  now: 'jetzt', predicted: 'Vorhersage',
  learned: (n, ww) => `Aus deinen Einträgen gelernt: ${n}× Tagschlaf, Wachfenster ${ww}.`,
  byAge: n => `Nach Alter (${n}× Tagschlaf). Trage 3 volle Tage (Nacht, Tagschläfe, Nacht) ein, dann lernt die Vorhersage dein Kind kennen.`,
  reminder: (name, nap) => `${name}: ${nap ? 'Tagschlaf' : 'Schlafenszeit'} in etwa 10 Minuten`,
  nothing: 'Nichts eingetragen.',
  barTitle: (n, d) => `Nacht ${n}, Tagschlaf ${d}`,
  avg: (all, n, d) => `Durchschnitt pro vollem Tag: ${all} Schlaf (${n} Nacht, ${d} Tagschlaf).`,
  todayLc: 'heute', yesterday: 'gestern',
  errFutureStart: 'Einschlafen kann nicht in der Zukunft liegen.',
  errOtherRunning: 'Ein anderer Schlaf läuft noch.',
  errFutureEnd: 'Aufwachen kann nicht in der Zukunft liegen.',
  errTooShort: 'Aufwachen muss mindestens 1 Minute nach dem Einschlafen sein.',
  errOverlap: (night, when) => `Überschneidet sich mit ${night ? 'dem Nachtschlaf' : 'dem Tagschlaf'} ${when}.`,
  stillSleeping: 'schläft noch',
  sheetNew: 'Schlaf nachtragen', sheetEdit: 'Schlaf bearbeiten', sheetCurrent: 'Aktueller Schlaf',
  confirmDelete: 'Diesen Eintrag löschen?',
  auto: 'automatisch', confirm: 'Bestätigen', autoHint: 'automatisch eingetragen, bitte prüfen',
  confirmDeleteChild: name => `${name} und ALLE Einträge löschen?`,
};

const en = {
  locale: 'en-GB',
  child: 'Child', editChild: 'Edit child', addChild: 'Add child', language: 'Language',
  ring: '24-hour sleep clock',
  napBtn: 'Nap', nightBtn: 'Night sleep', wokeBtn: 'Woke up',
  editTimes: 'Edit times', addPast: 'Add past sleep', prevDay: 'Previous day', nextDay: 'Next day',
  today: 'Today', remind: 'Remind me 10 min before',
  exportAll: 'Export all data (JSON)',
  last: 'Last', days: 'days', night: 'Night', nap: 'Nap',
  soundsTitle: 'Sleep sounds', white: 'White noise', pink: 'Pink noise', brown: 'Brown noise',
  volume: 'Volume', stopAfter: 'Stop after', never: 'never', stop: 'Stop',
  tabToday: 'Today', tabLog: 'Log', tabStats: 'Stats', tabSounds: 'Sounds',
  cancel: 'Cancel', segNight: 'Night', fellAsleep: 'Fell asleep', wokeUp: 'Woke up',
  stillAsleep: 'Still asleep', wakeNow: 'Woke up now', note: 'Note (optional)',
  delete: 'Delete', save: 'Save', name: 'Name', birthdate: 'Date of birth',
  notBorn: 'not born yet',
  age: (w, m) => m == null ? `${w} weeks` : m < 24 ? `${m} months` : `${Math.floor(m / 12)} y ${m % 12} m`,
  kinds: { night: 'Night sleep', nap: 'Nap', bedtime: 'Bedtime' },
  sleepingLbl: night => night ? 'Night sleep for' : 'Napping for',
  awakeLbl: 'Awake for', noSleepYet: 'No sleep logged yet',
  expectedWake: t => `Expected to wake around ${t}`,
  nextUp: (nap, t, inD) => `${nap ? 'Next nap' : 'Bedtime'} ~${t} (${inD ? 'in ' + inD : 'now'})`,
  now: 'now', predicted: 'predicted',
  learned: (n, ww) => `Learned from your logs: ${n} naps, wake windows ${ww}.`,
  byAge: n => `Based on age (${n} naps). Log 3 full days (night, naps, night) and the prediction learns your baby's rhythm.`,
  reminder: (name, nap) => `${name}: ${nap ? 'nap' : 'bedtime'} in about 10 minutes`,
  nothing: 'Nothing logged.',
  barTitle: (n, d) => `Night ${n}, naps ${d}`,
  avg: (all, n, d) => `Average per full day: ${all} sleep (${n} night, ${d} naps).`,
  todayLc: 'today', yesterday: 'yesterday',
  errFutureStart: 'Fell asleep can’t be in the future.',
  errOtherRunning: 'Another sleep is still running.',
  errFutureEnd: 'Woke up can’t be in the future.',
  errTooShort: 'Woke up must be at least 1 minute after falling asleep.',
  errOverlap: (night, when) => `Overlaps with the ${night ? 'night sleep' : 'nap'} ${when}.`,
  stillSleeping: 'still asleep',
  sheetNew: 'Add past sleep', sheetEdit: 'Edit sleep', sheetCurrent: 'Current sleep',
  confirmDelete: 'Delete this entry?',
  auto: 'auto', confirm: 'Confirm', autoHint: 'filled in automatically, please check',
  confirmDeleteChild: name => `Delete ${name} and ALL entries?`,
};

const ALL = { de, en };
export let lang = ALL[localStorage.lang] ? localStorage.lang : navigator.language.startsWith('de') ? 'de' : 'en';
export let t = ALL[lang];

// Sets the language and fills every element marked with data-i18n (text) or data-i18n-<attr> (attribute).
export function setLang(l) {
  lang = localStorage.lang = l;
  t = ALL[l];
  document.documentElement.lang = l;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t[el.dataset.i18n];
  for (const attr of ['title', 'aria-label', 'placeholder'])
    for (const el of document.querySelectorAll(`[data-i18n-${attr}]`)) el.setAttribute(attr, t[el.getAttribute('data-i18n-' + attr)]);
}
