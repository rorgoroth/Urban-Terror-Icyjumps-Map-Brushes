export default ({ rand, ri, rb, rf }) => {
  const ex = rand() < 0.35 ? ri(1, 3) : 0;
  const slices = ri(Math.max(2, ex + 1), 16);
  return [ri(32, 256), ri(32, 256), ri(2, 16), slices, ri(8, 128), rb(), ex,
    ex ? rf(1, 2.5) : 0, rb(), rb(), rb(), rand() < 0.25, rb(), rb(), rb()];
};
