import { describe, expect, it } from 'vitest';
import { instrumentCatalog, parseSong, STYLES } from 'toneweft';
import everyday from 'toneweft/library/sounds/everyday.sfx?raw';
import starter from 'toneweft/starter.sfx?raw';
import { auditionSongText, defaultStyle, soundGroups } from '../src/ui/audition';

describe('the instrument page', () => {
  it('gives every instrument an audition song that parses in every style', () => {
    for (const audition of instrumentCatalog()) {
      for (const style of STYLES) {
        const result = parseSong(auditionSongText(audition, style));
        expect(result.ok, `${audition.id} in ${style}`).toBe(true);
      }
    }
  });

  it('hears an instrument in a style that plays it in a role', () => {
    const harp = instrumentCatalog().find((audition) => audition.id === 'concert-harp');
    expect(harp && defaultStyle(harp)).toBe('orchestral');
    const unused = instrumentCatalog().find((audition) => audition.uses.length === 0);
    if (unused) expect(defaultStyle(unused)).toBe('synthwave');
  });

  it('shows every sound of both files once, under a heading', () => {
    const names = [...soundGroups(everyday), ...soundGroups(starter)].flatMap((group) => group.names);
    expect(names).toEqual([...`${everyday}\n${starter}`.matchAll(/^sfx (\S+)/gm)].map((match) => match[1]));
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(['pistol', 'doorbell', 'coin']));
  });
});
