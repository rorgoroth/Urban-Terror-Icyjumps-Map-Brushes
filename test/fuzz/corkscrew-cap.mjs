export default ({ rand, ri, rb }) =>
  [ri(64, 512), ri(-64, 256), ri(2, 20), ri(1, 64), rb()];
