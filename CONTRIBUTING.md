# Contributing to PhaseLab

For a bug report, include your browser, preset, frequencies, noise level, filter mode, cutoff and the expected and observed results. Include a plot if the issue is visual.

For a change, fork the project, create a branch and keep the pull request focused on one behavior. Explain why the change helps and how to reproduce it.

- Run `node --test`. For numerical changes include an independent reference value or a signal with a known analytic response.
- For UI changes check keyboard controls, narrow layouts, reset, playback and export. Include before and after screenshots.
- If the default signal changes, update the preset in preview.js and regenerate preview.svg with `node preview.js`.

## Ideas to pick up

- Add a selectable rectangular window and compare off-bin leakage with the Hann window.
- Add CSV export with columns for frequency and single-sided linear amplitude.
- Add a notch filter with regression tests at the center frequency and in both passbands.
