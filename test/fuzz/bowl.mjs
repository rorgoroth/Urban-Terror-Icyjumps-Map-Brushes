export default ({ rand, ri, rb, rf }) => {
  const slope = ri(32, 256);
  const ex = rand() < 0.4 ? ri(1, 3) : 0;
  return [slope + (rand() < 0.2 ? 0 : ri(0, 256)), slope, ri(2, 16), ri(2, 16), ri(8, 128), rb(), rb(), ex,
    ex ? rf(1, 2.5) : 0, rb(), rb(), rb(), rb(), rb()];
};
