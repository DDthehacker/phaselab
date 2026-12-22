// Render an SVG directly from the default preset. Run with node preview.js.
const {synth,filter,spectrum} = require('./dsp');
const input = synth([[220,.54],[660,.32],[1100,.22]],.04);
const output = filter(input,900,'Low pass');
const bins = spectrum(output);
const mint = '#9df6cb', blue = '#94aaff';
function line(series,color,x,y) {
  const vertices = Array.from(series,(v,i)=> x(i).toFixed(2)+','+y(v).toFixed(2));
  return '<polyline fill="none" stroke="'+color+'" stroke-width="1.8" points="'+vertices.join(' ')+'"/>';
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 440" width="1100" height="440">
<defs><pattern id="grid" width="50" height="28" patternUnits="userSpaceOnUse">
<path d="M0 28V0H50" fill="none" stroke="#263440"/></pattern></defs>
<rect width="1100" height="440" rx="18" fill="#101821"/>
<rect x="50" y="95" width="1000" height="305" fill="url(#grid)"/>
<g font-family="monospace" font-size="16" fill="#adc0d1">
<text x="50" y="54" fill="${mint}" font-size="30" font-weight="bold">PhaseLab</text>
<text x="310" y="51">HARMONIC STACK   /   LOW PASS 900 Hz</text>
<text x="855" y="51" fill="${blue}">● Input</text>
<text x="955" y="51" fill="${mint}">● Output</text>
<text x="50" y="89">01    WAVEFORM</text><text x="990" y="89">32 ms</text>
${line(input.slice(0,525),blue,i=>50+1000*i/524,v=>167-v*66)}
${line(output.slice(0,525),mint,i=>50+1000*i/524,v=>167-v*66)}
<text x="50" y="266">02    OUTPUT SPECTRUM   /   dB</text>
<text x="958" y="266">4096 FFT</text>
${line(bins.slice(0,1025),mint,i=>50+1000*i/1024,v=>275-24*Math.log10(Math.max(1e-5,v)))}
<text x="50" y="421">0 Hz</text><text x="519" y="421">2048 Hz</text><text x="980" y="421">4096 Hz</text>
</g></svg>`;
require('node:fs').writeFileSync('preview.svg',svg);
