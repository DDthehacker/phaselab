// All frequencies in Hz. Keep the analysis and audio paths at the same rate.
const DSP = (() => {
  const rate = 16384, size = 4096, tau = 2 * Math.PI;

  function synth(tones, noise, length = size, seed = 42) {
    return Float64Array.from({length}, (_, i) => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const random = noise * (seed / 2 ** 31 - 1);
      return tones.reduce((sum, [hz, amp]) =>
        sum + amp * Math.sin(tau * hz * i / rate), random);
    });
  }

  // Second-order Butterworth biquad, direct form II transposed.
  function filter(input, cutoff, mode) {
    if (mode === 'Bypass') return input.slice();
    const w = tau * cutoff / rate;
    const c = Math.cos(w), alpha = Math.sin(w) / Math.SQRT2;
    const sign = mode === 'Low pass' ? 1 : -1;
    const b0 = (1 - sign * c) / (2 * (1 + alpha));
    const b1 = 2 * sign * b0;
    const a1 = -2 * c / (1 + alpha), a2 = (1 - alpha) / (1 + alpha);
    let z1 = 0, z2 = 0;
    return Float64Array.from(input, x => {
      const y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b0 * x - a2 * y;
      return y;
    });
  }

  function spectrum(input) {
    const n = input.length;
    if (n < 4 || (n & (n - 1))) throw RangeError('Expected a power of two >= 4');
    const re = new Float64Array(n), im = new Float64Array(n);
    // Periodic Hann window and bit-reversed placement.
    for (let i = 0, j = 0; i < n; i++) {
      re[j] = input[i] * (1 - Math.cos(tau * i / n)) / 2;
      let bit = n >> 1;
      while (j & bit) { j ^= bit; bit >>= 1; }
      j ^= bit;
    }
    for (let span = 2; span <= n; span *= 2) {
      for (let k = 0; k < span / 2; k++) {
        const cos = Math.cos(tau * k / span), sin = -Math.sin(tau * k / span);
        for (let a = k; a < n; a += span) {
          const b = a + span / 2;
          const x = cos * re[b] - sin * im[b], y = cos * im[b] + sin * re[b];
          re[b] = re[a] - x; im[b] = im[a] - y;
          re[a] += x; im[a] += y;
        }
      }
    }
    // Single-sided amplitude, corrected for the Hann coherent gain of 0.5.
    return Float64Array.from({length: n / 2 + 1}, (_, i) =>
      Math.hypot(re[i], im[i]) * (i === 0 || i === n / 2 ? 2 : 4) / n);
  }

  function wav(samples) {
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    function label(offset, text) {
      [...text].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
    }
    label(0, 'RIFF'); label(8, 'WAVEfmt '); label(36, 'data');
    for (const [offset, value] of [[4, view.byteLength - 8], [16, 16],
      [24, rate], [28, rate * 2], [40, samples.length * 2]]) {
      view.setUint32(offset, value, true);
    }
    for (const [offset, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) {
      view.setUint16(offset, value, true);
    }
    const scale = 30000 / Math.max(1, samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0));
    samples.forEach((x, i) => view.setInt16(44 + 2 * i, Math.round(x * scale), true));
    return view.buffer;
  }
  return {rate, size, synth, filter, spectrum, wav};
})();
if (typeof module !== 'undefined') module.exports = DSP;
