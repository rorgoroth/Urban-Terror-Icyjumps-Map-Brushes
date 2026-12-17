export default ({ rand, ri, rf }) => {
  const ratio = () => (rand() < 0.2 ? -1 : rand() < 0.1 ? 0 : rf(0.2, 3));
  return [ri(128, 512), ri(64, 200), rand() < 0.2 ? 0 : ri(8, 60), ri(4, 64), ri(4, 64), ri(4, 128), ri(3, 24),
    ratio(), ratio(), rand() < 0.5 ? 0 : rf(-90, 90)];
};
