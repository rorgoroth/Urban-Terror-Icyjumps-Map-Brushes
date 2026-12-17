// Port of BowlGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter, ADJUST_FOR_OVERLAPPING_BOWL_CUTS, ADJUST_FOR_OVERLAPPING_PIPE_CUTS } from '../map.js';

export default {
  id: 'bowl',
  javaClass: 'BowlGenerator',
  title: 'Bowl',
  description: 'A quarter-pipe swept around a circle: a bowl / half-dome made of triangular brushes.',
  params: [
    { name: 'circumferenceRadius', type: 'int', default: 256 },
    { name: 'slopeRadius', type: 'int', default: 128 },
    { name: 'slicesCircumference', type: 'int', default: 8 },
    { name: 'slicesSlope', type: 'int', default: 8 },
    { name: 'crossSection', type: 'int', default: 64 },
    { name: 'offsetTopInsteadOfBottom', type: 'bool', default: false },
    { name: 'overlappingBrushes', type: 'bool', default: false },
    { name: 'extrudeTopNSlices', type: 'int', default: 0 },
    { name: 'extrudeRadiusFactor', type: 'float', default: 0 },
    { name: 'adjustForOverlappingPipeCuts', type: 'bool', default: false },
    { name: 'adjustForOverlappingBowlCuts', type: 'bool', default: false },
    { name: 'invertSlopeVertices', type: 'bool', default: false },
    { name: 'generateOnlySeam', type: 'bool', default: false },
    { name: 'adjustSeamForJoining', type: 'bool', default: false },
  ],
  run(p) {
    const w = new MapWriter();
    const nC = p.slicesCircumference;
    const nS = p.slicesSlope;
    let mask = 0;
    if (p.adjustForOverlappingBowlCuts) mask |= ADJUST_FOR_OVERLAPPING_BOWL_CUTS;
    if (p.adjustForOverlappingPipeCuts) mask |= ADJUST_FOR_OVERLAPPING_PIPE_CUTS;
    let curve = w.generatePipeCurve(p.slopeRadius, nS, p.extrudeTopNSlices, p.extrudeRadiusFactor, mask);
    if (p.invertSlopeVertices) {
      const nc = [];
      for (let i = 0; i < curve.length; i++) {
        nc[curve.length - i - 1] = new Point3D(-curve[i].z, curve[i].y, -curve[i].x);
      }
      curve = nc;
    }
    for (let i = 0; i < curve.length; i++) {
      curve[i] = new Point3D(curve[i].x + (p.circumferenceRadius - p.slopeRadius), curve[i].y, curve[i].z);
    }

    // `staggered(i)`: is slope row i one of the rows rotated half a step?
    const staggered = (i) => (!p.offsetTopInsteadOfBottom ? i % 2 === 1 : i % 2 === 0);

    const mesh = Array.from({ length: nC + 1 }, () => new Array(nS + 1));
    for (let i = 0; i <= nS; i++) mesh[0][i] = curve[i];
    let rot = axisRotation(Z_AXIS, Math.PI / (4 * nC));
    for (let i = 0; i <= nS; i++) {
      if (staggered(i)) mesh[0][i] = rot.transform(mesh[0][i]);
    }
    for (let i = 1; i <= nC; i++) {
      rot = axisRotation(Z_AXIS, (Math.PI * i) / (2 * nC));
      for (let j = 0; j <= nS; j++) mesh[i][j] = rot.transform(mesh[0][j]);
    }
    if (p.adjustSeamForJoining) {
      for (let i = 0; i < curve.length; i++) {
        if (staggered(i)) mesh[nC][i] = new Point3D(0, curve[i].x, curve[i].z);
      }
    }

    const extendXY = p.circumferenceRadius - p.slopeRadius + p.crossSection;
    const half = Math.floor((nS + 1) / 2);

    w.startMap();
    for (let i = 0; i < nC * 2; i++) {
      if (p.generateOnlySeam && i !== nC * 2 - 1) continue;
      for (let j = 0; j < nS; j++) {
        // Degenerate brush when circumferenceRadius == slopeRadius (as in the original).
        if (j === nS - 1 && p.circumferenceRadius === p.slopeRadius &&
            ((!p.offsetTopInsteadOfBottom && nS % 2 === i % 2) ||
             (p.offsetTopInsteadOfBottom && nS % 2 !== i % 2))) continue;
        const jEven = !p.offsetTopInsteadOfBottom ? j % 2 === 0 : j % 2 === 1;
        const h = Math.floor(i / 2);
        let pt1, pt2, pt3;
        if (i % 2 === 0) {
          if (jEven) { pt1 = mesh[h][j]; pt2 = mesh[h][j + 1]; pt3 = mesh[h + 1][j]; }
          else { pt1 = mesh[h][j]; pt2 = mesh[h][j + 1]; pt3 = mesh[h + 1][j + 1]; }
        } else if (jEven) {
          pt1 = mesh[h + 1][j]; pt2 = mesh[h][j + 1]; pt3 = mesh[h + 1][j + 1];
        } else {
          pt1 = mesh[h][j]; pt2 = mesh[h + 1][j + 1]; pt3 = mesh[h + 1][j];
        }

        // writeBrushExtendWrapper
        const pastCirc = i >= nC;
        const pastSlope = j >= half;
        if (!pastSlope) {
          w.triPrism(pastCirc ? 'y' : 'x', extendXY, pt1, pt2, pt3, p.overlappingBrushes);
        } else {
          w.triPrism('z', -p.crossSection, pt1, pt2, pt3, p.overlappingBrushes);
        }

        if (!p.overlappingBrushes) {
          if (i === nC && j < half) {
            w.quadPrism('y', extendXY, pt1,
              new Point3D(extendXY, pt1.y, pt1.z),
              new Point3D(extendXY, pt2.y, pt2.z), pt2);
            if (j === half - 1) {
              w.quadPrism('z', -p.crossSection, pt2,
                new Point3D(pt2.x, extendXY, pt2.z),
                new Point3D(extendXY, extendXY, pt2.z),
                new Point3D(extendXY, pt2.y, pt2.z));
            }
          }
          if (j === half - 1) {
            const cond = !p.offsetTopInsteadOfBottom ? i % 2 !== j % 2 : i % 2 === j % 2;
            if (cond) {
              w.quadPrism(i < nC ? 'x' : 'y', extendXY, pt2,
                new Point3D(pt2.x, pt2.y, -p.crossSection),
                new Point3D(pt3.x, pt3.y, -p.crossSection), pt3);
            }
          }
        }
      }
    }
    w.endMap();
    return w;
  },
};
