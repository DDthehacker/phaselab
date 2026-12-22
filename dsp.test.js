const test = require('node:test');
const assert = require('node:assert/strict');
const {synth, spectrum, filter, wav, rate} = require('./dsp');
const tone = hz => synth([[hz,1]],0);
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6, a+' vs '+b);

test('amplitude calibration and bin position', () => {
  const bins = spectrum(tone(440));
  close(bins[110],1);
  assert.equal(bins.indexOf(Math.max(...bins)),110);
});
test('DC is not doubled', () => close(spectrum(new Float64Array(64).fill(.5))[0],.5));
test('reject invalid FFT sizes', () => assert.throws(() => spectrum([1,2,3]),RangeError));
test('compare all FFT bins with a direct DFT', () => {
  const data = synth([[256,.8]],.3,64);
  spectrum(data).forEach((v,k) => {
    let a = 0, b = 0;
    data.forEach((s,i) => {
      const w = 2*Math.PI*i/data.length;
      const x = s*(1-Math.cos(w))/2;
      a += x*Math.cos(w*k); b -= x*Math.sin(w*k);
    });
    close(v, Math.hypot(a,b) / (k === 0 || k === 32 ? 32 : 16));
  });
});
for (const mode of ['High pass','Low pass']) {
  test(mode+' at the Butterworth cutoff', () => {
    close(spectrum(filter(tone(1024),1024,mode))[256],Math.SQRT1_2);
  });
  test(mode+' stopband', () => {
    const hz = mode === 'High pass' ? 100 : 4000;
    assert.ok(spectrum(filter(tone(hz),800,mode))[hz/4] < .04);
  });
}
test('bypass is transparent', () => assert.deepEqual(filter(tone(220),900,'Bypass'),tone(220)));
test('WAV sizes, rate and signed peaks', () => {
  const file = Buffer.from(wav([2,0,-2]));
  assert.equal(file.toString('ascii',0,4),'RIFF');
  assert.equal(file.readUInt32LE(4),file.length-8);
  assert.equal(file.readUInt32LE(24),rate);
  assert.equal(file.readUInt32LE(40),6);
  assert.equal(file.readInt16LE(44),30000);
  assert.equal(file.readInt16LE(48),-30000);
});
