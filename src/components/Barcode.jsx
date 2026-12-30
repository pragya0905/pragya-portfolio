// A real Code 39 barcode. Each character is nine bars and gaps, narrow (n) or wide (w).
const CODE39 = {
  "0": "nnnwwnwnn",
  "1": "wnnwnnnnw",
  "2": "nnwwnnnnw",
  "3": "wnwwnnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwwnnwnn",
  "A": "wnnnnwnnw",
  "B": "nnwnnwnnw",
  "C": "wnwnnwnnn",
  "D": "nnnnwwnnw",
  "E": "wnnnwwnnn",
  "F": "nnwnwwnnn",
  "G": "nnnnnwwnw",
  "H": "wnnnnwwnn",
  "I": "nnwnnwwnn",
  "J": "nnnnwwwnn",
  "K": "wnnnnnnww",
  "L": "nnwnnnnww",
  "M": "wnwnnnnwn",
  "N": "nnnnwnnww",
  "O": "wnnnwnnwn",
  "P": "nnwnwnnwn",
  "Q": "nnnnnnwww",
  "R": "wnnnnnwwn",
  "S": "nnwnnnwwn",
  "T": "nnnnwnwwn",
  "U": "wwnnnnnnw",
  "V": "nwwnnnnnw",
  "W": "wwwnnnnnn",
  "X": "nwnnwnnnw",
  "Y": "wwnnwnnnn",
  "Z": "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  "*": "nwnnwnwnn",
};

function draw(text) {
  let x = 0;
  let bars = "";
  for (const character of `*${text.toUpperCase()}*`) {
    [...CODE39[character]].forEach((size, i) => {
      const width = size === "w" ? 5 : 2;
      if (i % 2 === 0) bars += `M${x} 0h${width}v40h-${width}z`;
      x += width;
    });
    x += 2;
  }
  return { bars, width: x };
}

export function Barcode({ text }) {
  const { bars, width } = draw(text);
  return (
    <svg viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" aria-hidden="true">
      <path fill="#0d1747" d={bars} />
    </svg>
  );
}
