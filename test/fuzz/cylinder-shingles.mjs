export default ({ rand, ri, rb }) => [ri(32, 512), ri(2, 24), ri(8, 256), rb(), rand() < 0.1 ? 3 : ri(0, 2)];
