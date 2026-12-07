# Benchmarks

The same table app in Spar, Solid 1.9.19 (solid), Solid 2.0.3 (solid2), React 19.3.1, Foldkit 0.170.0 and Effect UI (snapshot 6f86af8), built with Vite and
driven in headless Chromium 159.0.8154.6 on the CI box box-node-2111c4eb56fb61d1 (AMD EPYC, 8 cores), with nothing else running on it. Each number is the median of 10 runs
after 2 warm-up runs, from the click until the next frame after the DOM reached its final state.
Each timed click comes 100 ms after the steps that set it up, so that it does not land in the frame those steps are still drawing.
Lower is better. Rerun with `bun run bench` at the repo root, which also writes docs/benchmarks.html with the graphs.

Each cell leads with the result against Solid's in the same run (Solid is 1.00×), with the measurement under it. The CI pool hands out different machines from week to week, so compare the ratios across weeks, not the milliseconds.

Change one row among 10,000 is the suite chosen for Spar's model, where one store action should end in one text node changing. It is timed twice: to the next frame like the rest, and until the DOM changed, which leaves out the browser's own layout and paint of 10,000 rows. Solid sets one signal. In Spar the store action replaces the row with `Store.withRow`, so the keyed list rewrites that row without walking the other 9,999; what is left is the command itself (its span, its journal entry, the fiber that runs it). Startup is the time from the start of navigation until the app's first button is in the page, from a local server, the median of 40 loads, each in a fresh page, after 2 warm-up loads.

| Operation | spar | spar-composed | spar-plain | solid | solid2 | react | foldkit | effect-ui |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Create 1,000 rows | 1.45× Solid<br>47.0 ms | 1.87× Solid<br>60.8 ms | 1.53× Solid<br>49.8 ms | 1.00× Solid<br>32.5 ms | 1.26× Solid<br>40.8 ms | 1.36× Solid<br>44.3 ms | 1.62× Solid<br>52.6 ms | 1.13× Solid<br>36.7 ms |
| Replace all 1,000 rows | 1.22× Solid<br>43.9 ms | 1.43× Solid<br>51.4 ms | 1.25× Solid<br>45.0 ms | 1.00× Solid<br>35.9 ms | 1.14× Solid<br>40.8 ms | 1.20× Solid<br>43.1 ms | 1.43× Solid<br>51.3 ms | 0.95× Solid<br>34.1 ms |
| Update every 10th row of 1,000 | 0.72× Solid<br>5.7 ms | 1.16× Solid<br>9.2 ms | 0.95× Solid<br>7.5 ms | 1.00× Solid<br>7.9 ms | 1.18× Solid<br>9.3 ms | 1.15× Solid<br>9.1 ms | 1.54× Solid<br>12.2 ms | 1.71× Solid<br>13.5 ms |
| Select a row among 1,000 | 1.11× Solid<br>1.0 ms | 1.56× Solid<br>1.4 ms | 1.44× Solid<br>1.3 ms | 1.00× Solid<br>0.9 ms | 1.22× Solid<br>1.1 ms | 2.33× Solid<br>2.1 ms | 16.44× Solid<br>14.8 ms | 2.11× Solid<br>1.9 ms |
| Swap two rows of 1,000 | 1.47× Solid<br>9.7 ms | 1.91× Solid<br>12.6 ms | 1.52× Solid<br>10.0 ms | 1.00× Solid<br>6.6 ms | 0.91× Solid<br>6.0 ms | 5.41× Solid<br>35.7 ms | 2.27× Solid<br>15.0 ms | 1.80× Solid<br>11.9 ms |
| Remove one row of 1,000 | 0.93× Solid<br>8.2 ms | 1.00× Solid<br>8.8 ms | 1.15× Solid<br>10.1 ms | 1.00× Solid<br>8.8 ms | 1.08× Solid<br>9.5 ms | 1.06× Solid<br>9.3 ms | 1.55× Solid<br>13.6 ms | 1.19× Solid<br>10.5 ms |
| Create 10,000 rows | 1.30× Solid<br>429.8 ms | 1.61× Solid<br>534.3 ms | 1.28× Solid<br>423.0 ms | 1.00× Solid<br>331.0 ms | 1.10× Solid<br>362.9 ms | 1.91× Solid<br>631.3 ms | 1.65× Solid<br>547.2 ms | 1.28× Solid<br>422.3 ms |
| Append 1,000 rows to 1,000 | 1.13× Solid<br>51.0 ms | 1.65× Solid<br>74.9 ms | 1.12× Solid<br>50.7 ms | 1.00× Solid<br>45.3 ms | 1.08× Solid<br>48.7 ms | 1.01× Solid<br>45.9 ms | 2.34× Solid<br>106.0 ms | 1.04× Solid<br>47.2 ms |
| Clear 1,000 rows | 0.88× Solid<br>5.0 ms | 1.05× Solid<br>6.0 ms | 1.11× Solid<br>6.3 ms | 1.00× Solid<br>5.7 ms | 1.02× Solid<br>5.8 ms | 1.54× Solid<br>8.8 ms | 3.11× Solid<br>17.7 ms | 1.14× Solid<br>6.5 ms |
| Change one row among 10,000, to the next frame | 1.04× Solid<br>53.3 ms | 1.06× Solid<br>54.5 ms | 1.00× Solid<br>51.2 ms | 1.00× Solid<br>51.4 ms | 0.99× Solid<br>51.1 ms | 1.13× Solid<br>58.1 ms | 1.55× Solid<br>79.7 ms | 1.69× Solid<br>87.1 ms |
| Change one row among 10,000, until the DOM changed | 1.40× Solid<br>1.4 ms | 1.20× Solid<br>1.2 ms | 1.30× Solid<br>1.3 ms | 1.00× Solid<br>1.0 ms | 1.10× Solid<br>1.1 ms | 6.90× Solid<br>6.9 ms | 5.00× Solid<br>5.0 ms | 7.20× Solid<br>7.2 ms |
| Heap after 1,000 rows | 1.43× Solid<br>4.8 MB | 1.41× Solid<br>4.7 MB | 1.43× Solid<br>4.8 MB | 1.00× Solid<br>3.3 MB | 1.12× Solid<br>3.7 MB | 1.29× Solid<br>4.3 MB | 1.75× Solid<br>5.8 MB | 1.26× Solid<br>4.2 MB |
| Heap after 10,000 rows | 1.24× Solid<br>17.7 MB | 1.24× Solid<br>17.7 MB | 1.24× Solid<br>17.7 MB | 1.00× Solid<br>14.3 MB | 1.09× Solid<br>15.5 MB | 1.29× Solid<br>18.5 MB | 1.87× Solid<br>26.7 MB | 1.28× Solid<br>18.2 MB |
| Typical frame while scrolling 10,000 rows | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms | 1.00× Solid<br>16.7 ms |
| Slowest frame while scrolling 10,000 rows | 1.00× Solid<br>16.8 ms | 0.99× Solid<br>16.7 ms | 1.00× Solid<br>16.8 ms | 1.00× Solid<br>16.8 ms | 1.00× Solid<br>16.8 ms | 0.99× Solid<br>16.7 ms | 1.00× Solid<br>16.8 ms | 1.00× Solid<br>16.8 ms |
| Startup, until the app is in the page | 3.99× Solid<br>35.9 ms | 3.56× Solid<br>32.0 ms | 3.64× Solid<br>32.8 ms | 1.00× Solid<br>9.0 ms | 1.18× Solid<br>10.6 ms | 2.88× Solid<br>25.9 ms | 4.98× Solid<br>44.8 ms | 3.08× Solid<br>27.7 ms |
| JavaScript shipped (gzip) | 11.35× Solid<br>69.5 kB | 11.34× Solid<br>69.5 kB | 11.34× Solid<br>69.4 kB | 1.00× Solid<br>6.1 kB | 3.86× Solid<br>23.7 kB | 11.10× Solid<br>68.0 kB | 16.33× Solid<br>100.0 kB | 9.79× Solid<br>60.0 kB |
