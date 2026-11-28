// Sound, synthesized with the Web Audio API: no audio files to ship, nothing to load
// over the network. Every effect is a short oscillator or noise burst shaped by an
// envelope. The context is created on the first user gesture (browsers block audio
// before one), and M toggles mute. In screenshot mode the sound is never started.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** A tone that slides from one frequency to another over `seconds`. */
  function tone(from, to, seconds, kind, volume, when = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  /** A short burst of filtered noise (a thud or a whoosh). */
  function noise(seconds, volume, frequency, when = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call on the first gesture so the browser allows sound. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume();
    },
    /** True while sound is muted. */
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    jump() {
      tone(320, 640, 0.14, 'square', 0.12);
    },
    corn() {
      tone(880, 880, 0.09, 'sine', 0.18);
      tone(1318, 1318, 0.12, 'sine', 0.14, 0.07);
    },
    feather() {
      tone(1046, 1046, 0.08, 'sine', 0.16);
      tone(1318, 1318, 0.08, 'sine', 0.16, 0.06);
      tone(1568, 1568, 0.14, 'sine', 0.16, 0.12);
    },
    hit() {
      noise(0.18, 0.3, 420);
      tone(180, 60, 0.2, 'sawtooth', 0.16);
    },
    caught() {
      tone(392, 392, 0.16, 'sawtooth', 0.16);
      tone(311, 311, 0.16, 'sawtooth', 0.16, 0.15);
      tone(233, 155, 0.4, 'sawtooth', 0.18, 0.3);
    },
    escape() {
      tone(523, 523, 0.12, 'triangle', 0.2);
      tone(659, 659, 0.12, 'triangle', 0.2, 0.11);
      tone(784, 784, 0.12, 'triangle', 0.2, 0.22);
      tone(1046, 1046, 0.28, 'triangle', 0.22, 0.33);
    },
    stage() {
      noise(0.35, 0.12, 1200);
      tone(440, 880, 0.3, 'sine', 0.1);
    },
    click() {
      tone(660, 660, 0.05, 'square', 0.08);
    },
  };
}
