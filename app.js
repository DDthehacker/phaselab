const $ = id => document.getElementById(id);
const presets = [
  [220, 660, 1100, 900, 4, 'Low pass'],
  [440, 452, 0, 1200, 0, 'Bypass'],
  [800, 0, 0, 1300, 85, 'Low pass'],
  [120, 400, 1600, 1000, 8, 'High pass']
];
const controls = ['Fundamental', 'Tone B', 'Tone C', 'Cutoff', 'White noise'];
const inputs = controls.map((title, i) => {
  const group = i === 3 ? $('filter') : $('knobs');
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.id = label.htmlFor = 'control' + i;
  label.textContent = title;
  label.append(document.createElement('output'));
  input.type = 'range';
  input.min = i === 3 || i === 0 ? 20 : 0;
  input.max = i === 4 ? 100 : 4000;
  input.step = i === 4 ? 1 : 4;
  input.oninput = refresh;
  group.append(label, input);
  return input;
});

function generate(n) {
  const [a,b,c,cutoff,noise] = inputs.map(x => Number(x.value));
  const raw = DSP.synth([[a,.54],[b,.32],[c,.22]], noise / 100, n);
  return [raw, DSP.filter(raw, cutoff, $('mode').value)];
}

let raw, signal, bins, cursor, audio;
function refresh() {
  if (audio) audio.pause();
  inputs.forEach((el, i) => {
    el.previousSibling.lastChild.value = el.value === '0' && i !== 4 ?
      'Off' : el.value + (i === 4 ? ' %' : ' Hz');
  });
  inputs[3].disabled = $('mode').value === 'Bypass';
  [raw, signal] = generate(DSP.size);
  bins = DSP.spectrum(signal);
  $('peak').innerHTML = bins.indexOf(Math.max(...bins)) * 4 + ' <small>Hz</small>';
  $('max').textContent = Math.max(...signal.map(Math.abs)).toFixed(3);
  $('rms').textContent = Math.sqrt(signal.reduce((s,x) => s+x*x,0)/signal.length).toFixed(3);
  render();
}

function plot(canvas, series, floor, ceiling, range, unit, step) {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth, h = canvas.clientHeight, scale = devicePixelRatio;
  canvas.width = w * scale; canvas.height = h * scale;
  ctx.scale(scale,scale);
  const x = v => 40 + v / range * (w - 66);
  const y = v => 10 + (ceiling - v) / (ceiling - floor) * (h - 36);
  ctx.font = '11px monospace'; ctx.fillStyle = '#96a6b7';
  ctx.strokeStyle = '#26323f'; ctx.textAlign = 'center';
  const ticks = w < 510 ? 4 : 8;
  for (let i = 0; i <= ticks; i++) {
    const t = range * i / ticks;
    ctx.fillText(t + (i === ticks ? unit : ''), x(t), h-4);
    ctx.beginPath(); ctx.moveTo(x(t),10); ctx.lineTo(x(t),h-26); ctx.stroke();
  }
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = floor + i * (ceiling - floor) / 4;
    ctx.fillText(Number(v.toFixed(2)),34,y(v)+4);
    ctx.beginPath(); ctx.moveTo(40,y(v)); ctx.lineTo(w-26,y(v)); ctx.stroke();
  }
  const last = Math.floor(range / step);
  for (const [data, color] of series) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 1.6;
    for (let i = 0; i <= last; i++) ctx.lineTo(x(i*step),y(Math.max(floor,data[i])));
    ctx.stroke();
    if (unit === ' Hz') {
      ctx.lineTo(x(range),y(floor)); ctx.lineTo(40,y(floor));
      const fill = ctx.createLinearGradient(0,0,0,h);
      fill.addColorStop(0,'#66efbc70'); fill.addColorStop(1,'#66efbc04');
      ctx.fillStyle = fill; ctx.fill();
    }
  }
  if (cursor?.canvas === canvas) {
    const i = Math.round((cursor.pos-40)/(w-66)*last);
    if (i < 0 || i > last) return;
    const pos = x(i*step);
    ctx.fillStyle = '#edf5ff'; ctx.fillRect(pos,10,1,h-36);
    const box = Math.min(pos+5,w-152);
    ctx.fillStyle = '#263749'; ctx.fillRect(box,10,150,25);
    ctx.fillStyle = 'white';
    ctx.fillText(Number((i*step).toFixed(2)) + unit + '  ' +
      series.at(-1)[0][i].toFixed(3) + (unit === ' Hz' ? ' dB' : ''),box+144,27);
  }
}

function render() {
  const span = Math.max(1.5, Math.ceil(Math.max(...raw.map(Math.abs), ...signal.map(Math.abs))*2)/2);
  plot($('scope'), [[raw,'#91a4f4'],[signal,'#91f7c6']], -span, span,
    $('preset').selectedIndex === 1 ? 128 : 32, ' ms', 1000/DSP.rate);
  plot($('fft'), [[bins.map(v => 20*Math.log10(Math.max(v,1e-6))),'#91f7c6']],
    -100,0,4096,' Hz',4);
}

for (const canvas of document.querySelectorAll('canvas')) {
  canvas.onpointermove = e => { cursor = {canvas,pos:e.offsetX}; render(); };
  canvas.onpointerleave = () => { cursor = null; render(); };
}
function reset() {
  const p = presets[$('preset').selectedIndex];
  inputs.forEach((el,i) => el.value = p[i]);
  $('mode').value = p[5];
  refresh();
}
$('mode').onchange = refresh;
$('preset').onchange = $('reset').onclick = reset;
window.onresize = render;

function fileURL() {
  return URL.createObjectURL(new Blob([DSP.wav(generate(3*DSP.rate)[1])], {type:'audio/wav'}));
}
$('save').onclick = () => {
  const link = document.createElement('a');
  link.href = fileURL(); link.download = 'phaselab.wav'; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};
$('play').onclick = async () => {
  if (audio && !audio.paused) return audio.pause();
  const url = fileURL();
  const track = audio = new Audio(url);
  track.volume = .14;
  track.onpause = track.onended = track.onerror = () => {
    URL.revokeObjectURL(url);
    if (audio === track) $('play').textContent = '▶  Listen to output';
  };
  $('play').textContent = '■  Stop playback';
  try { await track.play(); } catch { track.onerror(); }
};
reset();
