export default ({ rand, ri, rb }) =>
  [ri(32, 512), rand() < 0.15 ? ri(-256, 0) : ri(0, 512), ri(0, 64), ri(2, 24), ri(4, 64), rb(), rand() < 0.1 ? 3 : ri(0, 2)];
