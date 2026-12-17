// Port of GenerationUtils.java (c) 2009 Nerius Landys, BSD-style licence; see LICENSE.
// The Java version printed straight to stdout and kept a static brush counter.
// Here an MapWriter instance collects the text and warnings so the same code can
// run in a browser, in Node, or under test.

import { Point3D, X_AXIS, Y_AXIS, Z_AXIS, axisRotation, translation } from './math.js';

export const SHINGLES_TYPE_CYL = 0;
export const SHINGLES_TYPE_RAMP_SQTOP = 1;
export const SHINGLES_TYPE_RAMP_TRITOP = 2;

export const ADJUST_NONE = 0;
export const ADJUST_FOR_OVERLAPPING_PIPE_CUTS = 1;
export const ADJUST_FOR_OVERLAPPING_BOWL_CUTS = 2;

const FUDGE_DIVISIONS_QUARTER = 1000000;
const FUDGE_ANGLE_INCR = Math.PI / 2 / FUDGE_DIVISIONS_QUARTER;
// The Java had a 4 second watchdog thread (Shutdown.java) because the "fudge"
// loops below can overshoot and never terminate. A bounded loop replaces it.
const MAX_FUDGE_ITERATIONS = 2 * FUDGE_DIVISIONS_QUARTER;

const rnd = Math.round; // same tie-breaking as Java's Math.round (ties toward +inf)

export class MapWriter {
  constructor() {
    this.lines = [];
    this.warnings = [];
    this.brushCount = 0;
  }

  startMap() {
    this.lines.push('{', '"classname" "worldspawn"');
  }
  endMap() {
    this.lines.push('}');
    this.warnings.push(`Wrote ${this.brushCount} brushes.`);
  }
  startBrush() {
    this.brushCount++;
    this.lines.push('{');
  }
  endBrush() {
    this.lines.push('}');
  }
  toString() {
    return this.lines.join('\n') + '\n';
  }

  writeFace(p1, p2, p3) {
    const pt = (p) => `( ${rnd(p.x)} ${rnd(p.y)} ${rnd(p.z)} )`;
    this.lines.push(`${pt(p1)} ${pt(p2)} ${pt(p3)} radiant/notex 0 0 0 0.500000 0.500000 0 0 0`);
  }

  // Triangular prism: front face (pt1..pt3) projected onto the plane where
  // `axis` ('x' | 'y' | 'z') equals `c`. With `extrude`, the triangle is first
  // rounded and then grown so neighbouring brushes overlap.
  triPrism(axis, c, pt1, pt2, pt3, extrude) {
    if (extrude) {
      const r = (p) => new Point3D(rnd(p.x), rnd(p.y), rnd(p.z));
      pt1 = r(pt1); pt2 = r(pt2); pt3 = r(pt3);
      const grow = (a, b, d) =>
        new Point3D(a.x + (a.x - b.x) + (a.x - d.x),
                    a.y + (a.y - b.y) + (a.y - d.y),
                    a.z + (a.z - b.z) + (a.z - d.z));
      [pt1, pt2, pt3] = [grow(pt1, pt2, pt3), grow(pt2, pt1, pt3), grow(pt3, pt1, pt2)];
    }
    const proj = (p) => (axis === 'x' ? new Point3D(c, p.y, p.z)
      : axis === 'y' ? new Point3D(p.x, c, p.z) : new Point3D(p.x, p.y, c));
    this.startBrush();
    this.writeFace(pt1, pt2, pt3);
    this.writeFace(pt1, proj(pt1), pt2);
    this.writeFace(pt2, proj(pt2), pt3);
    this.writeFace(pt3, proj(pt3), pt1);
    this.writeFace(proj(pt3), proj(pt2), proj(pt1));
    this.endBrush();
  }

  // Quadrilateral prism. The four points must be coplanar, no three collinear.
  quadPrism(axis, c, pt1, pt2, pt3, pt4) {
    const proj = (p) => (axis === 'x' ? new Point3D(c, p.y, p.z)
      : axis === 'y' ? new Point3D(p.x, c, p.z) : new Point3D(p.x, p.y, c));
    this.startBrush();
    this.writeFace(pt1, pt2, pt3);
    this.writeFace(pt1, proj(pt1), pt2);
    this.writeFace(pt2, proj(pt2), pt3);
    this.writeFace(pt3, proj(pt3), pt4);
    this.writeFace(pt4, proj(pt4), pt1);
    this.writeFace(proj(pt3), proj(pt2), proj(pt1));
    this.endBrush();
  }

  writeWedge(t1, t2, t3, b1, b2, b3) {
    this.startBrush();
    this.writeFace(t1, t2, t3);
    this.writeFace(b3, b2, b1);
    this.writeFace(t2, t1, b1);
    this.writeFace(t3, t2, b2);
    this.writeFace(t1, t3, b3);
    this.endBrush();
  }

  // Quarter-circle profile in the XZ plane, `slices` segments, optionally with
  // the top few slices "extruded" onto a larger-radius arc, and optionally with
  // vertices nudged so integer-rounded coordinates give clean overlapping cuts.
  generatePipeCurve(radius, slices, extrudeTopNSlices, extrudeRadiusFactor, adjustMask) {
    const warn = (msg) => this.warnings.push(msg);
    const pt0 = new Point3D(radius, 0, 0);
    const curve = [];
    for (let i = 0; i <= slices; i++) {
      curve[i] = axisRotation(Y_AXIS, (Math.PI * i) / (2 * slices)).transform(pt0);
    }
    let extrudePt0 = null;
    let centerExtrude = null;
    let radiansExtrudeStep = 0.0;
    if (extrudeTopNSlices > 0) {
      extrudePt0 = curve[extrudeTopNSlices];
      centerExtrude = new Point3D(extrudePt0.x - extrudeRadiusFactor * extrudePt0.x,
                                  extrudePt0.y,
                                  extrudePt0.z - extrudeRadiusFactor * extrudePt0.z);
      const alpha = (Math.PI * extrudeTopNSlices) / (2 * slices);
      const c = radius * extrudeRadiusFactor;
      const b = extrudePt0.z - extrudeRadiusFactor * extrudePt0.z;
      const gamma = Math.asin(b / c);
      radiansExtrudeStep = (alpha - gamma) / extrudeTopNSlices;
      for (let i = extrudeTopNSlices - 1; i >= 0; i--) {
        const radians = radiansExtrudeStep * (extrudeTopNSlices - i);
        let xf = translation(-centerExtrude.x, 0, -centerExtrude.z);
        xf = xf.concatenatePost(axisRotation(Y_AXIS, -radians));
        xf = xf.concatenatePost(translation(centerExtrude.x, 0, centerExtrude.z));
        curve[i] = xf.transform(extrudePt0);
      }
    }

    // Nudge vertex `idx` by 1/1,000,000th of a quarter circle per iteration
    // until `needsMore()` is false.
    const nudge = (idx, needsMore, angleFor, extrudeCond, extrudeAngleFor, ptNoExtrude, label) => {
      let adjusted = 0;
      while (needsMore()) {
        adjusted++;
        if (adjusted > MAX_FUDGE_ITERATIONS) {
          throw new Error(`Vertex adjustment for ${label} did not converge; parameters are probably unsuitable.`);
        }
        let xf, pt;
        if (extrudeCond) {
          xf = translation(-centerExtrude.x, 0, -centerExtrude.z);
          xf = xf.concatenatePost(axisRotation(Y_AXIS, extrudeAngleFor(adjusted)));
          xf = xf.concatenatePost(translation(centerExtrude.x, 0, centerExtrude.z));
          pt = extrudePt0;
        } else {
          xf = axisRotation(Y_AXIS, angleFor(adjusted));
          pt = pt0;
        }
        curve[idx] = xf.transform(ptNoExtrude ? pt0 : pt);
      }
      return adjusted;
    };
    const rz = (i) => rnd(curve[i].z);
    const rx = (i) => rnd(curve[i].x);

    if ((adjustMask & 1) !== 0 || (adjustMask & 2) !== 0) {
      const n = nudge(1,
        () => 0 - rz(1) < rz(1) - rz(2),
        (a) => (Math.PI * 1) / (2 * slices) + FUDGE_ANGLE_INCR * a,
        1 < extrudeTopNSlices,
        (a) => a * FUDGE_ANGLE_INCR - radiansExtrudeStep * (extrudeTopNSlices - 1),
        false, 'second vertex from top');
      if (n > 0) warn(`WARNING: Adjusted vertex second from top by moving it down\n  ${n}/${FUDGE_DIVISIONS_QUARTER} of a quarter circle.`);
    }
    if ((adjustMask & 2) !== 0) {
      let n = nudge(2,
        () => 0 - rz(1) !== rz(1) - rz(2),
        (a) => (Math.PI * 2) / (2 * slices) + FUDGE_ANGLE_INCR * a,
        2 < extrudeTopNSlices,
        (a) => a * FUDGE_ANGLE_INCR - radiansExtrudeStep * (extrudeTopNSlices - 2),
        false, 'third vertex from top');
      if (n > 0) warn(`WARNING: Adjusted vertex third from top by moving it down\n  ${n}/${FUDGE_DIVISIONS_QUARTER} of a quarter circle.`);
      // NOTE: the Java transformed `pt0` here (not `pt`) even when extruding.
      // That looks like a bug, but it is preserved so output matches the original.
      n = nudge(3,
        () => (rz(2) - rz(3)) * 2 > 0 - rz(2),
        (a) => (Math.PI * 3) / (2 * slices) + FUDGE_ANGLE_INCR * a,
        3 < extrudeTopNSlices,
        (a) => a * FUDGE_ANGLE_INCR - radiansExtrudeStep * (extrudeTopNSlices - 3),
        true, 'fourth vertex from top');
      if (n > 0) warn(`WARNING: Adjusted vertex fourth from top by moving it down\n  ${n}/${FUDGE_DIVISIONS_QUARTER} of a quarter circle.`);
    }
    if ((adjustMask & 1) !== 0) {
      const inx = slices - 1;
      const n = nudge(inx,
        () => rx(inx) - 0 < rx(inx - 1) - rx(inx),
        (a) => (Math.PI * inx) / (2 * slices) - FUDGE_ANGLE_INCR * a,
        inx <= extrudeTopNSlices,
        (a) => -(a * FUDGE_ANGLE_INCR) - radiansExtrudeStep * (extrudeTopNSlices - inx),
        false, 'second vertex from bottom');
      if (n > 0) warn(`WARNING: Adjusted vertex second from bottom by moving it up\n  ${n}/${FUDGE_DIVISIONS_QUARTER} of a quarter circle.`);
    }
    return curve;
  }
}

// Java's Boolean.valueOf(String): true only for "true" (case-insensitive).
export const parseBool = (s) => String(s).toLowerCase() === 'true';
export { X_AXIS, Y_AXIS, Z_AXIS };
