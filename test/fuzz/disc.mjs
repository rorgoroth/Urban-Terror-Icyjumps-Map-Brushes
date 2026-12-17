export default ({ rand, ri, rb, rf }) =>
  [ri(32, 512), ri(1, 24), ri(8, 256), rb(), rand() < 0.5 ? 0 : rf(-90, 90)];
