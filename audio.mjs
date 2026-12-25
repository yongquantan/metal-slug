let audio, master, noise;
export let muted = false;

export function enableAudio() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = muted ? 0 : .32;
    master.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  }
  if (audio.state === 'suspended') audio.resume();
}

export function toggleSound() {
  enableAudio();
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : .32;
  if (!muted) sound('load');
}

function note(type, from, to, length, vol, delay = 0) {
  const start = audio.currentTime + delay;
  const end = start + length;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(.001, end);
  gain.connect(master);
  let source, pitch;
  if (type === 'noise') {
    source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    pitch = filter.frequency;
    source.connect(filter).connect(gain);
  } else {
    source = audio.createOscillator();
    source.type = type;
    pitch = source.frequency;
    source.connect(gain);
  }
  pitch.setValueAtTime(from, start);
  pitch.exponentialRampToValueAtTime(to, end);
  source.start(start);
  source.stop(end);
}

export function sound(id) {
  if (muted || !audio) return;
  switch (id) {
    case 'land':
      note('sine', 106, 33, .29, .62);
      note('noise', 950, 120, .36, .5);
      break;
    case 'pistol':
      note('square', 420, 72, .095, .19);
      note('noise', 4200, 820, .07, .26);
      break;
    case 'gun':
      note('noise', 5600, 750, .08, .38);
      note('triangle', 235, 48, .08, .42);
      break;
    case 'cannon':
    case 'boom':
      note('noise', 2800, 120, .48, .7);
      note('sine', id === 'boom' ? 130 : 240, 33, .36, .7);
      break;
    case 'rocket':
      note('sawtooth', 150, 970, .25, .13);
      note('noise', 500, 4400, .32, .5);
      break;
    case 'jump':
      note('square', 220, 640, .16, .12);
      break;
    case 'hit':
      note('sawtooth', 360, 55, .32, .37);
      break;
    case 'load':
      note('square', 480, 480, .12, .13);
      note('square', 720, 720, .17, .14, .07);
      break;
    case 'alert':
      for (let i = 0; i < 3; i++) note('sawtooth', 360, 720, .26, .23, i * .3);
      break;
    case 'clear':
      [330, 440, 550, 660, 880].forEach((f, i) => note('square', f, f, .3, .13, i * .11));
  }
}
