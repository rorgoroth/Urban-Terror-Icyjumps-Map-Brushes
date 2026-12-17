export default ({ rand, ri, rb, rf }) => [
  rand() < 0.15 ? 0 : ri(32, 512), rand() < 0.15 ? 0 : ri(32, 512), ri(16, 512), ri(1, 16), ri(8, 128),
  rb(), rb(), rb(), rand() < 0.25, rb(), rand() < 0.5 ? 0 : rf(-90, 90)];
