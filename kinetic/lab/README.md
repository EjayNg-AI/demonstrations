# How far can Kinetic go?

[Open the offline lab](../../Kinetic%20Lab.html) · [Original sandbox](../../Rotating%20Hexagons.html) · [Chrome trials](trials-chrome.csv) · [Node trials](trials.csv)

**Build a rotating maze that can also explain its own behaviour.** Give the player twelve balls, three adjustable gates and fifteen seconds. Let them aim for the earliest sixth arrival or for a clean sweep. Keep a graph of their last attempt. The winning design changes with the objective, which gives the same scene a purpose as a puzzle, a physics experiment and a short film.

The strongest result came from changing just the starting angles. With one opening per inner wall, stationary walls trapped every ball in the original orientation. Aiming the three openings down let **all twelve through in all 24 launches**, in both tested runtimes. Any design challenge needs to specify which angles and speeds are allowed.

## Five things to try now

Open **Kinetic Lab.html** directly. Each experiment has a short guide. Click the graph or drag the timeline to pause. **Pin run** keeps the old curve and readout while you change a setting. Paused changes keep the same time. Changes during playback restart the launch, except for exposure. Click the scene to resume.

| Experiment | Try this | Watch for |
| --- | --- | --- |
| Twin paths | Set the offset to 0°, pin, then try 0.1°. Compare seeds 17 and 42. | A change to one ball spreads through later impacts. At 0.1°, the RMS gap first reaches 1 m at 1.15 s and 4.22 s respectively. |
| Flywheels | Set initial wall spin to zero. Keep launch speed above zero. | An off-centre impact starts a wall turning. The ball and wall energy readings trade places in the energy budget. |
| Gate race | Pause at 15 s. Set speed to 0×, pin, then enable **Start with gaps facing down**. Open **Guide** for a clickable table of 360 rotating and stationary trials. | The dashed ring scores a ball once, even if it later returns. Disable alignment and compare 0.5× with 1× to see the two objectives diverge. |
| Mixing | With 144 balls, pause at 3 s, pin, and disable ball collisions. Scrub to 15 s. | The rim strips show local proportions. More impacts can delay early mixing. |
| Light trails | Try spring strength 0 and 8, stop the walls, then vary exposure on a paused frame. | Straight legs become arcs. The same trajectory can make several prints. Export captures a 2160 × 2160 PNG. |

The speaker turns impacts into pitched notes with an onset limit. The notes encode impact counts. They do not model physical acoustics. CSV export writes all 901 samples of the active trial, including time zero. A copied link includes the active settings, seed and frame. A local file link depends on the same file path. A pinned comparison is temporary.

## What the measurements support

The study used 26 settings × 24 matched seeds, repeated in Chrome 159.0.8154.58 and Node 24.15.0 on this computer. That gives **624 cases and 1,248 executions**. The second runtime checks reproducibility and uses the same seeds. Runs last 15 simulated seconds at 360 ticks per second, with extra substeps for fast motion. The results describe these starts, angles, physical parameters and scoring rules.

### A faster motor can lose a race

With gravity at 6 m/s² and one side missing from each inner hexagon, every launch uses the same disk positions and velocities across motor and alignment settings for its seed. A disk has to pass entirely beyond the third wall’s outer radius. The outside wall remains closed.

| Setup | Median sixth arrival, Chrome | All 12 by 15 s, Chrome | All 12 by 15 s, Node |
| --- | ---: | ---: | ---: |
| Original angles, 0× | Never | 0/24 | 0/24 |
| Original angles, 0.5× | 10.29 s | 22/24 | 21/24 |
| Original angles, 1× | 5.99 s | 4/24 | 2/24 |
| Original angles, 1.5× | 8.87 s | 0/24 | 1/24 |
| Original angles, 2× | 9.09 s | 0/24 | 0/24 |
| Gaps down, 0× | 1.55 s | 24/24 | 24/24 |

Arrival medians use runs in which the sixth ball crossed. The clearance columns include every launch. At the original angles, removing a second side at 0.5× produced 24/24 full clearances in each runtime. Removing a third side at 1× also produced 24/24, with a median sixth arrival of 3.21 s in Chrome. **Opening width changes the speed trade-off.** Keep width fixed or give it a cost in a puzzle.

### Three other findings

- **Sensitivity.** Start two copies with nine matching disks and rotate only the first disk’s launch velocity. The median time for root mean square separation to reach 1 m was 4.69 s at 0.001°, 3.30 s at 0.01°, 2.82 s at 0.1°, 2.31 s at 1° and 1.58 s at 5° in both runtimes. Identical copies stayed together. This is evidence of sensitivity over a finite run. A claim about a Lyapunov exponent would require a different analysis.
- **Mixing.** The score sums twice the minority colour count in each of twelve angular sectors, divided by the total number of disks. At 3 s, 144 disks averaged 58.2% with collisions and 77.0% without in Chrome. Every paired seed favoured passing through. At 15 s the averages were 76.6% and 77.4%. Node gave 78.6% and 78.2% at 15 s. There is no consistent late winner. A radial split could be invisible to this score. Repeat with equal-area cells before claiming complete mixing.
- **Energy.** The flywheels coast on fixed axles. Each has inertia equal to a rim mass times the square of its vertex radius. Equal and opposite contact impulses change disk velocity and wall angular speed. At default settings the largest sampled change in combined kinetic energy was 0.00133% in Chrome and 0.00055% in Node. The original solver suppresses very slow disk rebounds. Position correction can also introduce angular momentum error. The energy check alone cannot certify all contacts.

### How far the present engine scales

The [original engine](../dist/physics.js) models planar disks with spin, friction, rounded wall tips and prescribed wall speeds. The [controls](../dist/app.js) limit the scene to 24 balls, one to four concentric polygons and 6–12 sides. The fourth wall slot is always the closed boundary. The wall spacing checks assume a maximum disk diameter of 30 drawing units and a minimum of six sides. Lifting those limits blindly can create impossible gaps.

The mixing prototype uses a grid of 10-unit cells for equal disks of diameter 10. Each disk searches its own cell and eight neighbours. A fresh grid is built on every contact pass. At 240 disks the original loop considers 28,680 pairs per pass, before any repeat passes.

| Disks | Original loop | Mixing solver | Ratio |
| ---: | ---: | ---: | ---: |
| 24 | 1.19 ms | 0.92 ms | 1.3× |
| 64 | 9.16 ms | 3.37 ms | 2.7× |
| 144 | 55.38 ms | 9.23 ms | 6.0× |
| 240 | 165.05 ms | 16.14 ms | 10.2× |

Times are milliseconds of CPU-side computation per simulated second, measured with a wall clock. Median of five warmed three-second runs, seed 42, Node 24.15.0, Intel Core i7-13700H. Drawing, UI and startup are excluded. This compares whole solver paths. The mixing version also specialises the integration to zero drag and gravity and resolves contacts in a different order. Browser frame rate needs a separate test. For mixed sizes, widen the search by radius or insert disks in all overlapping cells.

### A seed has limits

Seed 17 at 0.1° reached the first 1 m gap at 1.15 s in both runtimes. Its final gap was 5.94 m in Node and 4.55 m in Chrome. Small numerical differences can affect which collision happens next. Save settings for exploration, sampled positions for exact visual playback and full solver state plus input events for branching. For competitions, score submissions in one versioned runtime or share recorded results.

## Where to take the project next

The following are proposals. The five experiments above are playable now. The order favours ideas that reuse the current offline engine and give the viewer a question they can answer.

| Priority | Extension | First working version | Main constraint or test |
| --- | --- | --- | --- |
| 1 | Gate-design challenge | Fix the initial angles, give each motor a speed budget and let the player set two timed changes. Show sixth arrival and total clearances beside a personal best. | Keep training seeds separate from scoring seeds. Test a constant-speed baseline against each programme. |
| 2 | Motor timeline | Edit angular speed on a timeline, reverse or pause a ring, and synchronise gates. Preview the angles at any time. | Integrate the speed curve to angle at fixed ticks. A speed change must leave position continuous. |
| 3 | Collision microscope | Pause at the next impact. Show the local wall velocity, incoming velocity, normal impulse, friction impulse and outgoing spin. | Capture pre-impact state, separate contacts from solver iterations and test a moving rounded tip. |
| 4 | Energy accounting | Plot motor work, potential energy, translation, spin, drag losses and collision losses. Add a torque-limited drive between ideal motors and free bearings. | Test a closed, stationary elastic case and an unpowered rotor before adding drive losses. |
| 5 | Automated design search | Sweep speed, opening phase and gravity. Plot median and worst-case clearance alongside motor work. Click any cell to replay a representative failure. | Run batches in a worker, allow cancellation and retain failed runs. Optimising only the mean can hide jams. |
| 6 | Editable machinery | Give rings independent side counts, several gaps, rotating paddles, moving hubs, one-way gates and fixed pegs. | First support one offset ring. Reject swept shapes that can crush a disk between prescribed surfaces. |
| 7 | Sorting and granular flow | Mix two sizes or masses. Measure residence time, crossings in both directions, jam duration and segregation by radius. | Use a size-aware grid. Check backflow separately from first passage and compare with a shuffled-colour baseline. |
| 8 | New force laws | Add a rotating gravity vector, one draggable attractor, vortex flow and spring-linked pairs. Explore resonant forcing. | Bound accelerations near a source. Halve the step and compare trajectories and energy over short controlled cases. |
| 9 | New bodies and materials | Compare hollow hoops with solid disks, then try capsules, breakable links, soft rims and speed-dependent restitution. | Changing inertia is inexpensive. Non-circular objects need orientation, contact manifolds and stacking tests. |
| 10 | Replay and branching | Record throws and live edits. Rewind to just before a collision, change one input and keep both futures. | Save periodic full snapshots, including RNG and motor state. The lab’s display frames alone lack velocities. |
| 11 | Motion and sound studio | Assign timbres to walls, pitch to contact position and loudness to impulse. Render fixed-frame-rate loops, long exposures and clean vertical video. | Limit simultaneous voices, keep audio opt-in and render from simulation time. A loop needs matching endpoint states. |
| 12 | Teaching sequence | Ask for a prediction before revealing a run. Offer paired trials, annotated freeze frames, a projector mode and a student CSV with units. | Pilot one lesson on friction and one on optimisation. Check that a learner can name the variable held fixed. |
| 13 | Level editor and sharing | Save a maze, objective, allowed actions and seed list in versioned JSON. Share a compact challenge code and a ghost run. | Validate geometry, counts, ranges and payload size. Keep offline play functional without accounts. |
| 14 | Thousands of particles | Profile physics and drawing independently. Move batches to a worker, reuse typed arrays, then try instanced rendering. | Benchmark dense heaps as well as dilute motion on the slowest target device. Track frame-time percentiles and missed contacts. |
| 15 | Depth and true 3D | First extrude the existing paths into a lit glass sculpture with a moving camera. Then test one sphere in one rotating cage before nesting cages on different axes. | A spatial solver needs sphere spin in three axes, face, edge and corner contacts, and tests for fast tunnelling. Keep planar mode for exact comparisons. |
| 16 | A physical installation | Drive a projected version with a rotary controller, let two visitors steer separate gates and print their paths as a souvenir. | Prototype with keyboard input, then test latency, session reset and a quiet unattended mode. |

### A practical release sequence

1. **Turn Gate race into a challenge.** Lock width and launch conditions. Offer speed controls, two timed changes, a personal best and a second objective. Require a score on unseen seeds. An always-open path should be a deliberate introductory level.
2. **Make results explainable.** Add the collision inspector and motor-work ledger. Link each discontinuity on the chart to a freeze frame. Record input events and full snapshots so the player can branch at that event.
3. **Open the editor.** Introduce independent gaps and pegs, validate clearance, add a shareable schema and run parameter sweeps off the UI thread. Keep a regression collection of the worst jams and fastest impacts.
4. **Choose the large investment by audience.** A classroom benefits most from predictions and paired evidence. An exhibition benefits from long exposures, a camera and sound design. A game benefits from stable scoring and a level editor. Prototype true 3D separately when the question actually depends on depth.

## Reproduce or extend the work

The lab imports the original physics script. Its source and tests are in this directory. The original sandbox, offline page, source archive and hosting settings are untouched. The lab is a separate offline companion and has no runtime dependencies.

Run these commands from the repository root with Node installed.

```sh
node kinetic/physics.test.cjs
node kinetic/lab/experiments.test.cjs
node kinetic/lab/benchmark.cjs
node kinetic/lab/study.cjs
node kinetic/lab/build.cjs
```

- `study.cjs --csv` regenerates [trials.csv](trials.csv). The optional `node kinetic/lab/browser.test.cjs --csv` uses Playwright and installed Chrome to test the offline page and regenerate [trials-chrome.csv](trials-chrome.csv). Omit the flag to run browser checks without changing the data. The guide’s table shows the archived Chrome run and the test checks the counts against it.
- Each study row identifies the experiment, seed and varied settings. `value_3s` and `value_15s` mean RMS metres for twins, disk joules for flywheels, cumulative clears for gates and percent balance for mixing. Empty cells mean inapplicable or unreached. The study excludes the artistic mode. Chart samples occur at 60 Hz, gate crossings at 360 Hz. The solver’s drawing scale is 515 / 9.81 units per metre.
- [experiments.js](experiments.js) defines experimental worlds, measurements and frame history. [paint.js](paint.js) draws the scene and graph. [player.js](player.js) controls replay, comparison, audio and export. [build.cjs](build.cjs) packages them with the shared solver into the standalone page.
