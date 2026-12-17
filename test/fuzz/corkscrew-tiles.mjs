export default ({ rand, ri, rb, rf }) => {
  const outer = ri(64, 512);
  return [outer, rand() < 0.1 ? 0 : ri(8, Math.max(9, outer - 8)), ri(-64, 256), ri(0, 32), ri(2, 20), rb(), rb(),
    rand() < 0.5 ? 0 : rf(-90, 90)];
};
