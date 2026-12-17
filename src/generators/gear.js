// Port of GearGenerator.java (c) 2009 Nerius Landys, BSD-style licence.
import { Point3D, Z_AXIS, axisRotation } from '../math.js';
import { MapWriter } from '../map.js';

export default {
  id: 'gear',
  javaClass: 'GearGenerator',
  title: 'Gear',
  description: 'A flat gear with outer, inner and centre rings, each with its own thickness.',
  params: [
    { name: 'outerRadius', type: 'int', default: 256 },
    { name: 'innerRadius', type: 'int', default: 192 },
    { name: 'centerRadius', type: 'int', default: 64 },
    { name: 'outerThickness', type: 'int', default: 16 },
    { name: 'innerThickness', type: 'int', default: 32 },
    { name: 'centerThickness', type: 'int', default: 64 },
    { name: 'teeth', type: 'int', default: 12 },
    { name: 'outerToothLengthRatio', type: 'float', default: 1 },
    { name: 'innerToothLengthRatio', type: 'float', default: 1 },
    { name: 'offsetAngle', type: 'float', default: 0 },
  ],
  run(p) {
    const w = new MapWriter();
    const n = p.teeth;
    const mk = () => Array.from({ length: n * 2 }, () => [null, null]);
    const outer = mk(), inner = mk(), center = mk();
    const rot = (a) => axisRotation(Z_AXIS, a);

    inner[0][0] = new Point3D(p.innerRadius, 0, p.innerThickness / 2.0);
    inner[0][1] = new Point3D(p.innerRadius, 0, -p.innerThickness / 2.0);
    const theta = (Math.PI * 2) / n;
    const alpha = p.innerToothLengthRatio < 0.0
      ? theta
      : (p.innerToothLengthRatio * theta) / (p.innerToothLengthRatio + 1);
    let r = rot(alpha);
    inner[1][0] = r.transform(inner[0][0]);
    inner[1][1] = r.transform(inner[0][1]);

    outer[0][0] = new Point3D(p.outerRadius, 0, p.outerThickness / 2.0);
    outer[0][1] = new Point3D(p.outerRadius, 0, -p.outerThickness / 2.0);
    const beta = p.outerToothLengthRatio < 0.0
      ? theta
      : (p.outerToothLengthRatio * theta) / (p.outerToothLengthRatio + 1);
    r = rot((alpha - beta) / 2);
    outer[0][0] = r.transform(outer[0][0]);
    outer[0][1] = r.transform(outer[0][1]);
    r = rot(beta);
    outer[1][0] = r.transform(outer[0][0]);
    outer[1][1] = r.transform(outer[0][1]);

    center[0][0] = new Point3D(p.centerRadius, 0, p.centerThickness / 2.0);
    center[0][1] = new Point3D(p.centerRadius, 0, -p.centerThickness / 2.0);
    r = rot(theta / 2);
    center[1][0] = r.transform(center[0][0]);
    center[1][1] = r.transform(center[0][1]);

    for (let i = 1; i < n; i++) {
      r = rot(theta * i);
      for (const arr of [outer, inner, center]) {
        for (let j = 0; j < 2; j++) {
          arr[i * 2][j] = r.transform(arr[0][j]);
          arr[i * 2 + 1][j] = r.transform(arr[1][j]);
        }
      }
    }
    if (p.offsetAngle !== 0) {
      r = rot((Math.PI * p.offsetAngle) / 180);
      for (let i = 0; i < n * 2; i++) {
        for (let j = 0; j < 2; j++) {
          outer[i][j] = r.transform(outer[i][j]);
          inner[i][j] = r.transform(inner[i][j]);
          center[i][j] = r.transform(center[i][j]);
        }
      }
    }

    w.startMap();
    for (let i = 0; i < n; i++) {
      const next = i === n - 1 ? 0 : i * 2 + 2;
      const wedge = (a, b, c) =>
        w.writeWedge(a[0], b[0], c[0], a[1], b[1], c[1]);
      if (p.outerToothLengthRatio !== 0) {
        wedge(outer[i * 2 + 1], outer[i * 2], inner[i * 2]);
      }
      if (p.innerToothLengthRatio !== 0) {
        wedge(outer[i * 2 + 1], inner[i * 2], inner[i * 2 + 1]);
        wedge(inner[i * 2 + 1], inner[i * 2], center[i * 2]);
      }
      if (p.centerRadius !== 0) {
        wedge(inner[i * 2 + 1], center[i * 2], center[i * 2 + 1]);
      }
      if (!(p.innerToothLengthRatio < 0.0)) {
        wedge(inner[next], inner[i * 2 + 1], center[i * 2 + 1]);
      }
      if (p.centerRadius !== 0) {
        wedge(center[i * 2 + 1], center[next], inner[next]);
      }
    }
    w.endMap();
    return w;
  },
};
