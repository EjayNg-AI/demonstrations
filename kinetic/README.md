# Kinetic

Open **dist/index.html** directly in a browser. The single-file **Rotating Hexagons.html** in the parent folder is an offline copy with the same features.

## Try a friction experiment

1. Pick **Original video** in the preset menu. This starts the five balls with both friction coefficients at zero.
2. Under **View**, enable spin markers, trails and live measurements.
3. Restart and observe the mean spin. All balls start at rest rotationally.
4. Raise **Physics → Friction → Ball to wall** to 0.30. Restart to see how a moving wall sets a ball spinning.
5. Raise **Ball to ball** to 0.30 and restart again to see how spin and linear motion change during collisions.

**Restart** repeats a launch with the current settings. **Reset all** restores the Balanced preset. Shape and launch changes restart the run. Friction, restitution, forces, colors and motor speeds can change during a run.

Click a ball to edit its properties. Drag from a ball in the desired direction to set its velocity. Longer drags give it more speed. Pause first for precise aiming.

Use **Save preset** for local browser storage. Export settings to move them between browsers or devices. Settings include the starting conditions and random seed. Manual throws and the current positions during a run are transient.

| Key | Action |
| --- | --- |
| Space | Play or pause |
| R | Restart |
| . | Pause and advance 1/60 second |
| M | Toggle live measurements |
| T | Toggle trails |
| F | Toggle full screen |
| ? | Open help |

## Physics

The engine models planar disks with mass in kilograms and radius in drawing units. The length scale is 515 / 9.81 units per meter. Gravity points down at 0° and right at 90°. Positive spin and angular velocity turn clockwise.

Each wall has its own prescribed angular velocity. It transfers momentum and energy to or from a ball without changing speed. The solver evaluates the moving surface at the contact point, including rounded wall tips. The normal impulse uses the selected restitution. The tangential impulse opposes slip, including the spin of both surfaces, and is bounded by the friction coefficient times the normal impulse. Each contact type uses the same coefficient for sticking and sliding. Disk inertia is m r² / 2.

The solver runs at 360 fixed ticks per simulated second and subdivides fast motion. It suppresses small rebounds at near-rest contacts. Very dense configurations can show small numerical contact errors. Kinetic energy includes translation and rotation. Motors, drag and inelastic impacts can change the measured energy. The impact counter excludes small settling contacts.

## Source

- **dist/physics.js** contains the physics engine and presets.
- **dist/view.js** draws the motion and measurements.
- **dist/app.js** manages controls, stored presets and playback.
- **dist/index.html** and **dist/style.css** define the interface.

With Node.js installed, run `node physics.test.cjs` in this directory for the regression tests. Run `node offline.cjs` to regenerate the single-file version from the source. The browser app has no external runtime dependencies.
