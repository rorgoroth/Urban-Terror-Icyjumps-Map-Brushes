# Urban Terror brush generators

Generators for Quake 3 / Urban Terror `.map` geometry (cylinders, gears, bowls, volcanoes,
corkscrews, sine-wave terrain and more), ported from the original Java programs by
Nerius Landys (2009). Output is the same text the Java programs printed, byte for byte.
Paste it into GtkRadiant / NetRadiant, or save it as a `.map` file.

There are two ways to use it, and neither needs Java.

## Web page

Open `docs/index.html` in any browser. It is one self-contained file (no server, no network
needed apart from optional web fonts), so it works from a USB stick, or publish the `docs/`
folder with GitHub Pages (Settings, Pages, deploy from branch, `/docs`) to get a link people
can open. Pick a shape on the left, change the numbers, and the output updates as you type.
Your last values for each shape are remembered in the browser. Each shape also has a hash
link, e.g. `index.html#bowl`.

To rebuild the page after changing anything in `src/` or `web/`:

    npm install
    npm run build

## Command line

Needs Node 18+ (no packages required to run it).

    node cli.js --list
    node cli.js cylinder --help
    node cli.js cylinder 128 64 8 64 false true 0 > cylinder.map

Arguments are positional and in the same order as the old Java `main(String[] args)`, so an
existing script only needs `java CylinderGenerator` swapped for `node cli.js cylinder`.
Warnings (such as "Wrote 16 brushes.") go to stderr and the map goes to stdout. The web page's
"Copy CLI command" button gives you the exact command for the values on screen.

## Generators

| Generator | id | Arguments |
|---|---|---|
| Cylinder | `cylinder` | outerRadius, innerRadius, slices, height, overlappingBrushes, adjustForOverlappingCylinderCuts, offsetAngle |
| Cylinder cap | `cylinder-cap` | outerRadius, slices, height, adjustForOverlappingCylinderCuts |
| Disc | `disc` | radius, faces, height, adjustForOverlappingCylinderCuts, offsetAngle |
| Gear | `gear` | outerRadius, innerRadius, centerRadius, outerThickness, innerThickness, centerThickness, teeth, outerToothLengthRatio, innerToothLengthRatio, offsetAngle |
| Pipe | `pipe` | radius, slices, crossSection, length, overlappingBrushes, extrudeTopNSlices, extrudeRadiusFactor, adjustForOverlappingPipeCuts, adjustForOverlappingBowlCuts |
| Offset pipe | `offset-pipe` | radius, slices, crossSection, length, overlappingBrushes, generateOnlySeam, adjustSeamForJoining |
| Pipe shingles | `pipe-shingles` | radius, slices, length, extrudeTopNSlices, extrudeRadiusFactor, adjustForOverlappingPipeCuts, adjustForOverlappingBowlCuts, shinglesType |
| Cylinder shingles | `cylinder-shingles` | radius, slices, height, adjustForOverlappingCylinderCuts, shinglesType |
| Bowl | `bowl` | circumferenceRadius, slopeRadius, slicesCircumference, slicesSlope, crossSection, offsetTopInsteadOfBottom, overlappingBrushes, extrudeTopNSlices, extrudeRadiusFactor, adjustForOverlappingPipeCuts, adjustForOverlappingBowlCuts, invertSlopeVertices, generateOnlySeam, adjustSeamForJoining |
| Volcano | `volcano` | topCircumferenceRadius, slopeRadius, slicesCircumference, slicesSlope, crossSection, offsetTopInsteadOfBottom, extrudeTopNSlices, extrudeRadiusFactor, adjustForOverlappingPipeCuts, adjustForOverlappingBowlCuts, invertSlopeVertices, generateOnlySeam, adjustSeamForJoining |
| Overlapping volcano | `overlapping-volcano` | topCircumferenceRadius, slopeRadius, slicesCircumference, slicesSlope, crossSection, offsetTopInsteadOfBottom, extrudeTopNSlices, extrudeRadiusFactor, adjustForOverlappingPipeCuts, adjustForOverlappingBowlCuts, invertSlopeVertices, generateOnlySeam, adjustSeamForJoining, cutTop, cutBottom |
| Funnel | `funnel` | topRadius, bottomRadius, height, slices, crossSection, offsetTopInsteadOfBottom, extendDownInsteadOfSquare, overlappingBrushes, generateOnlySeam, adjustSeamForJoining, offsetAngle |
| Offset cylinder | `offset-cylinder` | outerRadius, innerRadius, slices, height, overlappingBrushes, generateOnlySeam, adjustSeamForJoining |
| Corkscrew | `corkscrew` | outerRadius, innerRadius, altitude, lip, slices, outerThickness, innerThickness, adjustForOverlappingCylinderCuts, offsetAngle |
| Corkscrew cap | `corkscrew-cap` | outerRadius, altitude, slices, outerThickness, adjustForOverlappingCylinderCuts |
| Corkscrew tiles | `corkscrew-tiles` | outerRadius, innerRadius, altitude, lip, slices, adjustForOverlappingCylinderCuts, reverseTileDirection, offsetAngle |
| Corkscrew shingles | `corkscrew-shingles` | innerRadius, altitude, lip, slices, innerThickness, adjustForOverlappingCylinderCuts, shinglesType |
| Sine wave surface | `sine-wave` | surfaceLength, surfaceWidth, slicesLength, slicesWidth, leftHeight, leftAmplitude, leftWavelength, leftPhase, rightHeight, rightAmplitude, rightWavelength, rightPhase |
| Extrude radius factor | `extrude-radius-factor` | radius, slices, extrudeTopNSlices, lipOffset |

Booleans are `true` or `false` (anything other than `true` counts as false, as in Java).
`extrude-radius-factor` is a helper that prints a number instead of a map.

## Verifying against the original Java

`test/parity.mjs` compiles the original Java, runs both versions on random parameters and
requires identical stdout and warnings. It needs a JDK and the original `.java` files:

    node test/parity.mjs path/to/original/java/files 200            # every generator
    node test/parity.mjs path/to/original/java/files 200 bowl,gear   # just some

Each generator has a recipe for random parameters in `test/fuzz/`. Last full run: 2,239 cases
across all 19 generators, all identical. Another 41 were inputs both versions refuse.

## Layout

    src/math.js        points, matrices, rotations (port of com.nerius.math)
    src/map.js         MapWriter: brush/face output and the pipe-curve helper (GenerationUtils)
    src/generators/    one file per generator
    src/index.js       registry used by the CLI and the web page
    web/               page source (page.html, main.js)
    build.mjs          bundles the page into docs/index.html
    test/              parity test and fuzz recipes

The code in `src/` has no Node-specific parts, so it also runs in a browser (that is how the page works).

## Differences from the Java

* Output is collected in a `MapWriter` instead of printed to a static `System.out`.
* The 4 second `Shutdown` watchdog is replaced by iteration caps in the vertex adjustment
  loops, which throw a clear error instead of hanging.
* Parameters that produce NaN (for example a zero wavelength) are rejected with an error. The
  Java printed zeros for them, which gave a broken map.
* `generatePipeCurve` keeps one apparent bug on purpose (see the comment in `src/map.js`),
  and `overlapping-volcano` keeps another (see its file), so output matches the original.
* Trig: JavaScript (fdlibm) matches Java's `StrictMath` exactly. HotSpot's `Math.sin/cos` can
  differ by 1 ulp at some angles, so the original Java could print a coordinate 1 unit different
  on another JVM or CPU when a value falls exactly on a .5 rounding tie. This port is
  deterministic. The parity test builds the Java with `StrictMath` for that reason.

## Licence

BSD-style, copyright Nerius Landys; see `LICENSE`. The notice must stay with any copy.
