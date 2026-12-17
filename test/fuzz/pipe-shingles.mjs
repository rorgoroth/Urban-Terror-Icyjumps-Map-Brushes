export default ({ rand, ri, rb, rf }) => {
  const slices = ri(2, 16);
  const ex = rand() < 0.4 ? Math.min(ri(1, 3), slices) : 0;
  return [ri(32, 512), slices, ri(8, 256), ex, ex ? rf(1, 2.5) : 1, rb(), rb(), rand() < 0.1 ? 3 : ri(0, 2)];
};
