// A quiet instrumental loop with effects tied to visible shots. Start only on request.
function createSoundscape(button) {
  let enabled = false, ctx, bus, air, timer, beat = 0, cue = '', effects;
  const chords = [[38,57,64,65,69],[34,53,60,62,69],[41,57,60,64,67],[36,55,62,64,69]];
  function tone(hz, level, duration, delay = 0, soft = false, output = bus) {
    const at = ctx.currentTime + delay;
    const note = ctx.createOscillator(), volume = ctx.createGain();
    note.frequency.value = hz;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(level, at + (soft ? .28 : .007));
    volume.gain.exponentialRampToValueAtTime(.00001, at + duration);
    note.connect(volume).connect(output);
    note.start(at); note.stop(at + duration);
  }
  function measure() {
    const chord = chords[beat++ % 4];
    chord.forEach((n,i) => {
      const f = 440 * 2 ** ((n - 69) / 12);
      tone(f, i === 0 ? .1 : .052, 6.5, i * .085, true);
      tone(f * 1.003, .02, 5, i * .08, true);
    });
    [3,4,2,1].forEach((id,i) => {
      const f = 880 * 2 ** ((chord[id] - 69) / 12);
      tone(f, .042, 3.1, i * .78);
      tone(f * 2.002, .009, 1, i * .78);
    });
  }
  function noise(freq, level, duration, delay = 0) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = air;
    filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = .65;
    const at = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + duration * .22);
    gain.gain.linearRampToValueAtTime(0, at + duration);
    source.connect(filter).connect(gain).connect(effects);
    source.start(at); source.stop(at + duration);
  }
  function sync(index, time) {
    let next = '';
    if (enabled && Number.isFinite(time)) {
      if (index === 2 && time >= 3.15 && time < 4.2) next = 'ice';
      if (index === 2 && time >= 4.2 && time < 6.25) next = 'fizz';
      if (index === 3 && time >= 1.85 && time < 6.15) next = 'sizzle';
      if (index === 4 && time >= 2.5 && time < 3.6) next = 'plate';
      if (index === 6) next = 'club';
    }
    if (next === cue) return;
    // Fade any scheduled effects as soon as their shot leaves the screen.
    if (effects) effects.gain.setTargetAtTime(0,ctx.currentTime,.012);
    cue = next;
    if (!cue) return;
    effects = ctx.createGain();
    effects.connect(bus);
    const accent = (hz, level, duration, delay) => tone(hz,level,duration,delay,false,effects);
    if (cue === 'ice') {
      [1860,2430,1430,3270].forEach((hz,i) => accent(hz,.038,.32,i*.123));
    }
    if (cue === 'fizz') {
      for (let n=0;n<40;n++) accent(480+Math.random()*840,.012,.036,n*.034);
    }
    if (cue === 'sizzle') {
      noise(5100,.025,1.8);
      for (let n=0;n<40;n++) noise(4300,.084,.04,Math.random()*1.7);
    }
    if (cue === 'plate') accent(2040,.016,.55,0);
    if (cue === 'club') {
      const root = chords[(beat-1)%chords.length][0];
      for (let i=0;i<8;i++) accent(440*2**((root-69)/12),.095,.38,i*.585);
    }
  }
  function start() {
    ctx = new AudioContext();
    bus = ctx.createGain(); bus.gain.value = .38; bus.connect(ctx.destination);
    air = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const samples = air.getChannelData(0);
    for (let j=0;j<samples.length;j++) samples[j] = 2*Math.random()-1;
    measure();
  }
  async function toggle() {
    if (!ctx) start();
    if (enabled) {clearInterval(timer);sync(-1);await ctx.suspend();}
    else {
      await ctx.resume();
      timer=setInterval(measure,4680);
    }
    enabled=!enabled;
    button.setAttribute('aria-pressed',enabled);
    button.lastElementChild.textContent=enabled?'Sound on':'Sound off';
  }
  button.addEventListener('click',toggle);
  return {sync, get enabled(){return enabled}, toggle};
}
