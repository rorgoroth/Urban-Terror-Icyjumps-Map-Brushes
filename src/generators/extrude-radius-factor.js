// Port of ExtrudeRadiusFactorCalculator.java (c) 2009 Nerius Landys, BSD-style licence.
// A helper rather than a map generator: it prints the "extrudeRadiusFactor" to use
// with the pipe/bowl/volcano generators' extrudeTopNSlices option.
import { Point3D, Y_AXIS, axisRotation } from '../math.js';

// Java's Double.toString: plain decimal for 1e-3 <= |d| < 1e7 (always with a ".0"
// if integral), otherwise "d.dddE<exp>" with at least one fractional digit.
// Digits are the shortest round-trip ones on JDK >= 19, same as JS.
export function javaDouble(d) {
  if (Number.isNaN(d)) return 'NaN';
  if (d === Infinity) return 'Infinity';
  if (d === -Infinity) return '-Infinity';
  if (d === 0) return Object.is(d, -0) ? '-0.0' : '0.0';
  const abs = Math.abs(d);
  if (abs >= 1e-3 && abs < 1e7) {
    const s = String(d);
    return s.includes('.') ? s : s + '.0';
  }
  let [mant, exp] = d.toExponential().split('e');
  // Java always emits >= 2 digits and then takes the 2-digit decimal closest to the true
  // value (only differs from "X.0" for the lowest subnormals, e.g. 5e-324 -> 4.9E-324).
  if (!mant.includes('.')) [mant, exp] = d.toExponential(1).split('e');
  return mant + 'E' + Number(exp);
}

export default {
  id: 'extrude-radius-factor',
  javaClass: 'ExtrudeRadiusFactorCalculator',
  kind: 'text',
  title: 'Extrude radius factor',
  description: 'Calculator (no brushes): the extrudeRadiusFactor that makes the extruded top slices of a pipe/bowl/volcano reach a given lip offset.',
  params: [
    { name: 'radius', type: 'int', default: 128 },
    { name: 'slices', type: 'int', default: 8 },
    { name: 'extrudeTopNSlices', type: 'int', default: 2 },
    { name: 'lipOffset', type: 'int', default: 8 },
  ],
  run(p) {
    let pt0 = new Point3D(p.radius, 0, 0);
    const rot = axisRotation(Y_AXIS, (Math.PI * p.extrudeTopNSlices) / (2 * p.slices));
    pt0 = rot.transform(pt0);
    const pt1 = new Point3D(p.radius + p.lipOffset, 0, 0);
    const pt2 = new Point3D(pt0.x - pt0.z, pt0.y, pt0.z + pt0.x);
    const a = Math.sqrt((pt0.x - pt1.x) * (pt0.x - pt1.x) + (pt0.z - pt1.z) * (pt0.z - pt1.z));
    const c = Math.sqrt((pt1.x - pt2.x) * (pt1.x - pt2.x) + (pt1.z - pt2.z) * (pt1.z - pt2.z));
    const b = Math.sqrt((pt2.x - pt0.x) * (pt2.x - pt0.x) + (pt2.z - pt0.z) * (pt2.z - pt0.z));
    const cosAlpha = (a * a + b * b - c * c) / (2 * a * b);
    const alpha = Math.acos(cosAlpha);
    const sinAlpha = Math.sin(alpha);
    const newRadius = a / (2 * sinAlpha);
    const value = newRadius / p.radius;
    return {
      warnings: [],
      brushCount: 0,
      value,
      toString() { return 'extrudeRadiusFactor: ' + javaDouble(value) + '\n'; },
    };
  },
};
