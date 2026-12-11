
const illustrations = [
  '/images/girl-puppy.webp',
  '/images/balloon-girl.webp',
  '/images/kawaii-notebooks.webp',
  '/images/coffee-cookie.webp',
  '/images/little-artist.webp',
];

export const makeGiftIllustration = ({
  title = '',
  category = '',
  occasion = '',
  index = 0,
}) => {
  const text = `${title} ${category} ${occasion}`.toLowerCase();

  let preferredIndex = 0;

  if (/notebook|stationery|journal|planner|pen|study|book/.test(text)) {
    preferredIndex = 2;
  } else if (/coffee|chocolate|cake|cookie|food|snack|sweet/.test(text)) {
    preferredIndex = 3;
  } else if (/paint|art|craft|drawing|sketch|creative|diy/.test(text)) {
    preferredIndex = 4;
  } else if (/birthday|balloon|celebration|party|anniversary/.test(text)) {
    preferredIndex = 1;
  } else if (/teddy|puppy|soft toy|cute|plush|pet/.test(text)) {
    preferredIndex = 0;
  }

  // Rotate images so nearby gift cards don't all look identical.
  const selectedIndex = (preferredIndex + Number(index || 0)) % illustrations.length;

  return illustrations[selectedIndex];
};
