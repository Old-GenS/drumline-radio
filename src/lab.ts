// The instrument page (instruments.html): every bank instrument as a card that plays a short phrase, and
// Toneweft's ready-made sound effects as cards that play the sound.
import './ui/style.css';
import './ui/lab.css';
import { Engine, instrumentCatalog, parseSong, STYLE_DEFS, STYLES } from 'toneweft';
import type { CatalogEntry, Family, StyleId } from 'toneweft';
import { GameAudio } from 'toneweft/game';
import everydaySounds from 'toneweft/library/sounds/everyday.sfx?raw';
import starterSounds from 'toneweft/starter.sfx?raw';
import { auditionSongText, defaultStyle, soundGroups } from './ui/audition';
import { required } from './ui/dom';

const FAMILY_NAMES: Record<Family, string> = {
  leads: 'Leads',
  keys: 'Keys and plucks',
  pads: 'Pads',
  basses: 'Basses',
  kits: 'Drum kits',
};

const AUTO = 'auto';
const root = document.documentElement;
const styleSelect = required<HTMLSelectElement>('#lab-style');
const filterInput = required<HTMLInputElement>('#lab-filter');
const familiesEl = required<HTMLDivElement>('#lab-families');

let engine: Engine | null = null;
let playingCard: HTMLButtonElement | null = null;

styleSelect.append(new Option('Auto: a style that uses it', AUTO));
for (const id of STYLES) styleSelect.append(new Option(STYLE_DEFS[id].name, id));

function styleFor(audition: CatalogEntry): StyleId {
  return styleSelect.value === AUTO ? defaultStyle(audition) : (styleSelect.value as StyleId);
}

function setPlaying(card: HTMLButtonElement | null): void {
  playingCard?.classList.remove('playing');
  playingCard?.setAttribute('aria-pressed', 'false');
  playingCard = card;
  card?.classList.add('playing');
  card?.setAttribute('aria-pressed', 'true');
}

function play(audition: CatalogEntry, card: HTMLButtonElement): void {
  if (playingCard === card) {
    engine?.pause();
    setPlaying(null);
    return;
  }
  const style = styleFor(audition);
  const parsed = parseSong(auditionSongText(audition, style));
  if (!parsed.ok) {
    console.error(parsed.errors);
    return;
  }
  if (!engine) {
    engine = new Engine(new AudioContext());
    engine.onEnded = () => setPlaying(null);
  }
  engine.load(parsed.song);
  engine.play();
  root.dataset.style = style;
  setPlaying(card);
}

function card(audition: CatalogEntry): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lab-card';
  button.setAttribute('aria-pressed', 'false');
  button.dataset.search = [audition.name, audition.id, ...audition.techniques].join(' ').toLowerCase();

  const name = document.createElement('span');
  name.className = 'lab-name';
  name.textContent = audition.name;
  const id = document.createElement('code');
  id.className = 'lab-id';
  id.textContent = `bank:${audition.id}`;
  const tags = document.createElement('span');
  tags.className = 'lab-tags';
  for (const technique of audition.techniques) {
    const tag = document.createElement('span');
    tag.className = 'lab-tag';
    tag.textContent = technique;
    tags.append(tag);
  }
  const uses = document.createElement('span');
  uses.className = 'lab-uses';
  uses.textContent =
    audition.uses.length === 0
      ? 'Not in a style yet'
      : audition.uses
          .map((use) => {
            const where = use.roles.length > 0 ? use.roles.join(', ') : `inst=${use.local}`;
            return `${STYLE_DEFS[use.style].name}: ${where}`;
          })
          .join(' · ');

  button.append(name, id, tags, uses);
  button.addEventListener('click', () => play(audition, button));
  return button;
}

// Both files hold different names, so they play as one bank. It is rendered at the first tap on a sound.
const sounds = new GameAudio({ sfx: URL.createObjectURL(new Blob([`${starterSounds}\n${everydaySounds}`])), sfxGain: 1 });

function soundCard(name: string, group: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lab-card';
  button.dataset.sound = name;
  button.dataset.search = `${name} ${group} sound effect`.toLowerCase();
  const title = document.createElement('span');
  title.className = 'lab-name';
  title.textContent = name.replaceAll('-', ' ');
  const id = document.createElement('code');
  id.className = 'lab-id';
  id.textContent = `sfx ${name}`;
  button.append(title, id);
  button.addEventListener('click', () => {
    engine?.pause();
    setPlaying(null);
    void sounds.init();
    sounds.sfx(name);
  });
  return button;
}

function addSection(title: string, cards: HTMLButtonElement[]): HTMLElement {
  const section = document.createElement('section');
  section.className = 'lab-family';
  const heading = document.createElement('h2');
  heading.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'lab-grid';
  grid.append(...cards);
  section.append(heading, grid);
  familiesEl.append(section);
  return section;
}

const all = instrumentCatalog();
for (const family of Object.keys(FAMILY_NAMES) as Family[]) {
  addSection(FAMILY_NAMES[family], all.filter((item) => item.family === family).map(card));
}
[...soundGroups(everydaySounds), ...soundGroups(starterSounds)].forEach(({ title, names }, i) => {
  const section = addSection(`Sounds: ${title}`, names.map((name) => soundCard(name, title)));
  if (i === 0) section.id = 'sounds';
});

filterInput.addEventListener('input', () => {
  const query = filterInput.value.trim().toLowerCase();
  for (const section of familiesEl.querySelectorAll<HTMLElement>('.lab-family')) {
    let shown = 0;
    for (const item of section.querySelectorAll<HTMLButtonElement>('.lab-card')) {
      const match = query === '' || (item.dataset.search ?? '').includes(query);
      item.hidden = !match;
      if (match) shown += 1;
    }
    section.hidden = shown === 0;
  }
});
