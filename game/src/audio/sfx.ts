export type Sound = 'paper' | 'stamp' | 'hire' | 'stage' | 'boxes';

/** 코드로 만든 짧은 효과음. 첫 입력 뒤에만 소리 장치를 연다. */
export function createSfx() {
  let enabled = true;
  let context: AudioContext | null = null;
  let broken = false;

  function open(): AudioContext | null {
    if (broken) return null;
    try {
      context ??= new AudioContext();
      if (context.state === 'suspended') void context.resume().catch(() => {});
      return context;
    } catch {
      broken = true;
      return null;
    }
  }
  function tone(ac: AudioContext, type: OscillatorType, from: number, to: number, at: number, length: number, volume: number): void {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t = ac.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + length);
  }
  function rustle(ac: AudioContext): void {
    const length = 0.07;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    source.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = 2200;
    gain.gain.value = 0.16;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start();
  }

  return {
    setEnabled(on: boolean): void { enabled = on; },
    play(name: Sound): void {
      if (!enabled || !navigator.userActivation?.hasBeenActive) return;
      const ac = open();
      if (!ac) return;
      if (name === 'paper') rustle(ac);
      if (name === 'stamp') { tone(ac, 'square', 190, 60, 0, 0.09, 0.09); tone(ac, 'square', 1200, 900, 0.09, 0.1, 0.04); }
      if (name === 'boxes') [0, 0.16, 0.3].forEach((at) => tone(ac, 'square', 130, 45, at, 0.1, 0.07));
      if (name === 'hire') { tone(ac, 'square', 392, 392, 0, 0.08, 0.05); tone(ac, 'square', 587, 587, 0.08, 0.12, 0.05); }
      if (name === 'stage') [392, 494, 587, 784].forEach((f, i) => tone(ac, 'square', f, f, i * 0.12, i === 3 ? 0.4 : 0.12, 0.05));
    },
  };
}
