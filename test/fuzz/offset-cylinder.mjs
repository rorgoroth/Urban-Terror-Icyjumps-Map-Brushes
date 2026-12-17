export default ({ rand, ri, rb }) =>
  [ri(32, 512), rand() < 0.15 ? 0 : ri(8, 400), ri(1, 24), ri(8, 256), rb(), rand() < 0.25, rb()];
