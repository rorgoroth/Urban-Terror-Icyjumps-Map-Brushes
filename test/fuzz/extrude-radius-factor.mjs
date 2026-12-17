export default ({ rand, ri }) => {
  const slices = ri(2, 24);
  return [ri(8, 1024), slices, ri(1, slices), rand() < 0.1 ? 0 : ri(-32, 64)];
};
