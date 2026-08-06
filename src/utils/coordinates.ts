export type MapBounds = { left: number; top: number; width: number; height: number };

export function toNormalizedPosition(clientX: number, clientY: number, bounds: MapBounds) {
  if (bounds.width <= 0 || bounds.height <= 0) throw new Error('Die Karte besitzt keine gültige Größe.');
  const clamp = (value: number) => Math.min(Math.max(value, 0), 100);
  return {
    x: Number(clamp(((clientX - bounds.left) / bounds.width) * 100).toFixed(2)),
    y: Number(clamp(((clientY - bounds.top) / bounds.height) * 100).toFixed(2)),
  };
}
