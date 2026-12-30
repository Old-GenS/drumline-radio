// The instrument page's choices on top of Toneweft's instrument catalogue: which style to hear an
// instrument in, and the short song that plays it; and the groups of a sound-effect file. Pure: no DOM, no audio.

import { AUDITION_PHRASES } from 'toneweft';
import type { CatalogEntry, StyleId } from 'toneweft';

/** The style an instrument is heard in by default: the first style that plays it in a role, else
 * the first that lists it, else Synthwave. */
export function defaultStyle(audition: CatalogEntry): StyleId {
  return (audition.uses.find((use) => use.roles.length > 0) ?? audition.uses[0])?.style ?? 'synthwave';
}

/** A one-track song that plays the instrument's audition phrase twice, in the given style. */
export function auditionSongText(audition: CatalogEntry, style: StyleId): string {
  const phrase = AUDITION_PHRASES[audition.family];
  return [
    `title: ${audition.name}`,
    'composer: Drumline Radio',
    'year: 2026',
    'source: original',
    'category: originals',
    'hidden: true',
    `style: ${style}`,
    'key: C major',
    'tempo: 100',
    'time: 4/4',
    '',
    `track audition role=${phrase.role} inst=bank:${audition.id}`,
    phrase.bars,
    phrase.bars,
    '',
  ].join('\n');
}

/** The sounds of a `.sfx` file under its comment headings, such as `# Bells and dings`. */
export function soundGroups(text: string): { title: string; names: string[] }[] {
  const groups: { title: string; names: string[] }[] = [];
  for (const line of text.split('\n')) {
    const name = /^sfx (\S+)/.exec(line)?.[1];
    if (name) groups[groups.length - 1]?.names.push(name);
    else if (line.startsWith('# ')) groups.push({ title: line.slice(2), names: [] });
  }
  return groups.filter((group) => group.names.length > 0);
}
