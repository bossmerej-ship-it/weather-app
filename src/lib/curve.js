/**
 * A smooth path through points that never overshoots between neighbours
 * (monotone cubic interpolation, Fritsch–Carlson), so a flat hour stays flat.
 */
export function monotonePath(points) {
  if (!Array.isArray(points) || points.length === 0) return '';
  const format = (value) => Number(value.toFixed(2));
  if (points.length === 1) return `M${format(points[0].x)} ${format(points[0].y)}`;

  const count = points.length;
  const slopes = [];
  for (let index = 0; index < count - 1; index += 1) {
    const dx = points[index + 1].x - points[index].x;
    slopes.push(dx === 0 ? 0 : (points[index + 1].y - points[index].y) / dx);
  }
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === count - 1) return slopes[count - 2];
    const before = slopes[index - 1];
    const after = slopes[index];
    return before * after <= 0 ? 0 : (before + after) / 2;
  });
  for (let index = 0; index < count - 1; index += 1) {
    if (slopes[index] === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      continue;
    }
    const a = tangents[index] / slopes[index];
    const b = tangents[index + 1] / slopes[index];
    const magnitude = a * a + b * b;
    if (magnitude > 9) {
      const scale = 3 / Math.sqrt(magnitude);
      tangents[index] = scale * a * slopes[index];
      tangents[index + 1] = scale * b * slopes[index];
    }
  }

  let path = `M${format(points[0].x)} ${format(points[0].y)}`;
  for (let index = 0; index < count - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const third = (end.x - start.x) / 3;
    path += ` C${format(start.x + third)} ${format(start.y + tangents[index] * third)} ` +
      `${format(end.x - third)} ${format(end.y - tangents[index + 1] * third)} ${format(end.x)} ${format(end.y)}`;
  }
  return path;
}

/** Vertical position (0–100) of each value, leaving room above for labels and below for the fill. */
export function curveLevels(values, { top = 34, bottom = 84 } = {}) {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return values.map(() => null);
  const low = Math.min(...finite);
  const high = Math.max(...finite);
  const middle = (top + bottom) / 2;
  return values.map((value) => {
    if (!Number.isFinite(value)) return null;
    if (high === low) return middle;
    return bottom - (value - low) / (high - low) * (bottom - top);
  });
}
