// These four corners and outgoing seams are traced from assets/logo.svg.
export const aperture = [[154, 188], [172.7, 169.3], [181.2, 178], [162.2, 197]];
export const seamEnds = [[68.2, 101.9], [205.6, 136.9], [223, 220], [137.8, 220]];

function rayToFrame(point, direction, width, height) {
  const tx = direction[0] > 0 ? (width - point[0]) / direction[0] : -point[0] / direction[0];
  const ty = direction[1] > 0 ? (height - point[1]) / direction[1] : -point[1] / direction[1];
  const distance = Math.min(tx, ty);
  return [point[0] + distance * direction[0], point[1] + distance * direction[1]];
}

function perimeter([x, y], width, height) {
  if (Math.abs(y) < 1e-6) return x;
  if (Math.abs(x - width) < 1e-6) return width + y;
  if (Math.abs(y - height) < 1e-6) return width + height + width - x;
  return 2 * width + height + height - y;
}

export function introGeometry(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new RangeError('The opening needs a positive viewport.');
  }
  const scale = Math.min(180, Math.max(112, width * .16)) / 252;
  const logo = { x: (width - 252 * scale) / 2, y: (height - 220 * scale) / 2, scale };
  const project = ([x, y]) => [logo.x + x * scale, logo.y + y * scale];
  const center = aperture.reduce((sum, p) => [sum[0] + p[0] / 4, sum[1] + p[1] / 4], [0, 0]).map((p, i) =>
    (i === 0 ? logo.x : logo.y) + p * scale);
  const opening = aperture.map(project);
  const hits = opening.map((p, i) => rayToFrame(p, [seamEnds[i][0] - aperture[i][0], seamEnds[i][1] - aperture[i][1]], width, height));
  const corners = [[0, 0], [width, 0], [width, height], [0, height]];
  const length = 2 * (width + height);
  const shutters = opening.map((point, i) => {
    const next = (i + 1) % 4;
    const start = perimeter(hits[i], width, height);
    const span = (perimeter(hits[next], width, height) - start + length) % length;
    const between = corners.map(p => ({ p, distance: (perimeter(p, width, height) - start + length) % length }))
      .filter(corner => corner.distance > 1e-6 && corner.distance < span - 1e-6)
      .sort((a, b) => a.distance - b.distance).map(corner => corner.p);
    const points = [point, hits[i], ...between, hits[next], opening[next]];
    const edge = [opening[next][0] - point[0], opening[next][1] - point[1]];
    const normalLength = Math.hypot(...edge);
    const direction = [edge[1] / normalLength, -edge[0] / normalLength];
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);
    const horizontal = direction[0] > 0 ? (width - Math.min(...xs) + 2) / direction[0] : (Math.max(...xs) + 2) / -direction[0];
    const vertical = direction[1] > 0 ? (height - Math.min(...ys) + 2) / direction[1] : (Math.max(...ys) + 2) / -direction[1];
    const distance = Math.min(horizontal, vertical);
    return { points, travel: direction.map(value => value * distance) };
  });

  // Expand the actual rectangle until every viewport corner is inside it.
  let revealScale = 1;
  opening.forEach((point, i) => {
    const next = opening[(i + 1) % 4];
    const normal = [point[1] - next[1], next[0] - point[0]];
    const inset = normal[0] * (center[0] - point[0]) + normal[1] * (center[1] - point[1]);
    corners.forEach(corner => {
      const projection = normal[0] * (corner[0] - center[0]) + normal[1] * (corner[1] - center[1]);
      revealScale = Math.max(revealScale, -projection / inset);
    });
  });
  const seams = hits.map((from, i) => ({ from, to: opening[i] }));
  return { width, height, logo, center, opening, seams, shutters, revealScale: revealScale + 1 };
}
