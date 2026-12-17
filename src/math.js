// Port of com.nerius.math.{geom,xform}. Original (c) 2009 Nerius Landys, BSD-style
// licence; see LICENSE. Operation order is kept identical to the Java so that
// floating point results match bit for bit.

export class Point3D {
  constructor(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
}

export const X_AXIS = 1;
export const Y_AXIS = 2;
export const Z_AXIS = 4;

const mul = (a, b) => {
  const r = [];
  for (let i = 0; i < 4; i++) {
    r[i] = [];
    for (let j = 0; j < 4; j++) {
      r[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j] + a[i][3] * b[3][j];
    }
  }
  return r;
};

export class AffineTransform3D {
  constructor(m) {
    this.m = m;
  }
  transform(p) {
    const m = this.m;
    return new Point3D(
      p.x * m[0][0] + p.y * m[0][1] + p.z * m[0][2] + 1.0 * m[0][3],
      p.x * m[1][0] + p.y * m[1][1] + p.z * m[1][2] + 1.0 * m[1][3],
      p.x * m[2][0] + p.y * m[2][1] + p.z * m[2][2] + 1.0 * m[2][3],
    );
  }
  // this * xform
  concatenatePre(xform) {
    return new AffineTransform3D(mul(this.m, xform.m));
  }
  // xform * this  (i.e. apply `this` first, then `xform`)
  concatenatePost(xform) {
    return xform.concatenatePre(this);
  }
}

export function translation(x, y, z) {
  return new AffineTransform3D([
    [1, 0, 0, x],
    [0, 1, 0, y],
    [0, 0, 1, z],
    [0, 0, 0, 1],
  ]);
}

export function axisRotation(axis, t) {
  const c = Math.cos(t);
  const s = Math.sin(t);
  switch (axis) {
    case X_AXIS:
      return new AffineTransform3D([[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]]);
    case Y_AXIS:
      return new AffineTransform3D([[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]]);
    case Z_AXIS:
      return new AffineTransform3D([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
    default:
      throw new Error('invalid axis');
  }
}
