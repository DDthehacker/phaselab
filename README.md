# PhaseLab

An interactive digital signal processing lab for exploring how a filter changes what you hear. Mix three sine waves with seeded noise, compare the input and output, and inspect individual Fourier bins. Everything runs locally.

![Default preset plotted by the DSP engine. The 900 Hz low-pass filter attenuates upper harmonics.](preview.svg)

## Run in a browser

Download and unzip the repository, then open [index.html](index.html) from the extracted folder. No package installation, server, microphone permission or account required. Start with low speaker volume.

| Experiment | What to try | What to look for |
| --- | --- | --- |
| Harmonic stack | Lower the cutoff from 900 to 300 Hz | The 660 and 1100 Hz peaks shrink before the 220 Hz fundamental. |
| Beat frequencies | Listen to 440 and 452 Hz together | The amplitude rises and falls 12 times per second. |
| Noisy carrier | Slide white noise toward zero | The noise floor drops around the 800 Hz peak. |
| Filter isolation | Switch from high pass to low pass | The dominant tone moves from 1600 to 120 Hz. |

Move the pointer across a graph to read the filtered sample or spectrum bin. Set tone B or C to zero to mute it. **Export WAV** renders three seconds of filtered audio, with peak protection for the PCM conversion.

## How it works

1. **Synthesis** combines three fixed amplitudes (0.54, 0.32, 0.22) with a repeatable sequence of uniform noise samples. Resetting the seed makes filter comparisons reproducible.
2. **Filtering** uses a second-order Butterworth biquad. Both modes have a gain of approximately −3.01 dB at cutoff. Bypass preserves the samples.
3. **Analysis** takes 4096 samples at 16384 Hz, applies a periodic Hann window, and runs an iterative radix-2 FFT in O(N log N) time and O(N) space. Bin spacing is 4 Hz. Single-sided amplitudes compensate for window gain and handle DC and Nyquist separately.
4. **Rendering** draws the first 32 ms (128 ms for beats) and the lower half of the positive spectrum, 0–4096 Hz. The readouts use the entire 250 ms frame. Spectrum values are relative to a unit-amplitude sine. The chart clips below −100 dB.

The source is synthetic. There is no live audio capture. A peak bin estimates the strongest component and cannot reliably separate very close tones. WAV scaling may change absolute playback levels.

## Verify the math

With Node.js 20 or newer, run the following from the repository root.

```sh
node --test
node preview.js
```

The tests compare every FFT bin against a direct discrete Fourier transform on a small input, check both filter responses and verify PCM encoding. The second command regenerates the chart above.

| File | Responsibility |
| --- | --- |
| [dsp.js](dsp.js) | Pure signal processing and WAV encoding |
| [app.js](app.js) | Controls, canvas plots, playback and downloads |
| [dsp.test.js](dsp.test.js) | Numerical regression tests |
| [preview.js](preview.js) | Reproducible README graphic |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for reproducible checks and small extensions. Released under the [MIT license](LICENSE).
