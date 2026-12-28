import type { CSSProperties } from 'react';

// Each row fills the same width. Favor a large lead photo in small albums
// and distribute remainders across rows so a final tile is never stranded.
export function mosaic(ratios: number[]): {
  style: CSSProperties;
  cells: CSSProperties[];
} {
  const count = ratios.length;
  const [first, second] = ratios;
  const cells: CSSProperties[] = [];

  if ((count === 3 || count === 4) && first < 0.9) {
    return {
      style: {
        gridTemplateColumns: count === 3 ? '3fr 2fr' : '2fr 1fr',
        gridTemplateRows: `repeat(${count - 1}, minmax(0, 1fr))`,
        aspectRatio: count === 3 ? '6 / 5' : '1',
      },
      cells: [{ gridRow: '1 / -1' }],
    };
  }

  const rowCount = Math.ceil(count / 3);
  let rows: number[];

  if (count === 2) rows = first > 1.4 && second > 1.4 ? [1, 1] : [2];
  else if (count === 3) rows = [1, 2];
  else if (count === 4) rows = first > 1.55 ? [1, 3] : [2, 2];
  else
    rows = Array.from({ length: rowCount }, (_, i) =>
      i < rowCount * 3 - count ? 2 : 3,
    );

  const heights = rows.map((length, row) => {
    const group = ratios
      .slice(cells.length, cells.length + length)
      .map((value) => Math.min(1.8, Math.max(0.7, value)));
    const sum = group.reduce((a, b) => a + b, 0);
    let used = 0;

    group.forEach((value, i) => {
      const span =
        i === length - 1 ? 60 - used : Math.round((60 * value) / sum);

      cells.push({ gridColumn: `span ${span}`, gridRow: row + 1 });
      used += span;
    });

    return Math.max(0.28, Math.min(length === 1 ? 0.54 : 0.62, 1 / sum));
  });
  const height = heights.reduce((a, b) => a + b, 0);

  return {
    style: {
      gridTemplateColumns: 'repeat(60, minmax(0, 1fr))',
      gridTemplateRows: heights.map((h) => `minmax(0, ${h * 100}fr)`).join(' '),
      aspectRatio: String(1 / height),
    },
    cells,
  };
}
