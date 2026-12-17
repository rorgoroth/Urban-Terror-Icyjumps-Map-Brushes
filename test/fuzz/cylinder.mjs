export default ({ rand, ri, rb, rf }) =>
  [ri(32, 512), rand() < 0.15 ? 0 : ri(8, 400), ri(2, 24), ri(8, 256), rb(), rb(), rand() < 0.5 ? 0 : rf(-90, 90)];
