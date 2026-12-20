import { crackleDelay } from './fireplace-view';

/**
 * A faint fire crackle synthesised in the browser with no audio file: small noise bursts spaced by
 * `crackleDelay()`, and a louder crack for each log pop. Web Audio only, no DOM.
 */

export interface Crackle {
  setActive(on: boolean): void;
  pop(): void;
}

export function createCrackle(ctx: AudioContext, destination: AudioNode): Crackle {
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.25), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;

  const master = ctx.createGain();
  master.gain.value = 0.06;
  master.connect(destination);

  let active = false;
  let timer: number | null = null;

  function playCrack(
    type: BiquadFilterType,
    frequency: number,
    peak: number,
    decaySeconds: number,
  ): void {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const envelope = ctx.createGain();
    const now = ctx.currentTime;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(peak, now + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.002 + decaySeconds);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    const stopAfter = Math.max(0.06, 0.002 + decaySeconds + 0.01);
    const offset = Math.random() * Math.max(0, noise.duration - stopAfter);
    source.start(now, offset);
    source.stop(now + stopAfter);
  }

  function schedule(): void {
    if (!active) return;
    timer = setTimeout(() => {
      timer = null;
      if (!active) return;
      playCrack(
        'highpass',
        1500 + Math.random() * 3000,
        0.2 + Math.random() * 0.8,
        0.015 + Math.random() * 0.03,
      );
      schedule();
    }, crackleDelay(Math.random) * 1000);
  }

  return {
    setActive(on: boolean): void {
      if (on === active) return;
      active = on;
      if (on) {
        schedule();
      } else if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },

    pop(): void {
      if (!active) return;
      playCrack('bandpass', 900, 2.5, 0.12);
    },
  };
}
