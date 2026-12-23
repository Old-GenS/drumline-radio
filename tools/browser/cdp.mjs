// The browser checks' shared helper is Toneweft's; this adds only the radio's default address.
export { EDGE, openEdge, sleep } from '../../node_modules/toneweft/tools/browser/cdp.mjs';
export const DEFAULT_URL = process.env.RADIO_URL ?? 'http://localhost:4173/drumline-radio/';
