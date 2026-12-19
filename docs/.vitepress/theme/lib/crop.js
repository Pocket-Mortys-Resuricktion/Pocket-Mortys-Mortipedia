// Shows only the Morty part of a picture, without changing the file.
// box = { w, h, x, y, cw, ch } from imagebounds.mjs: picture size, then the Morty's rectangle in it.
// The Morty is scaled to fit a size x size square (keeping its shape) and centred in it. The rest of
// the picture is still there, just pushed outside the square, where the square cuts it off.
export function cropScale(box, size) {
  return size / Math.max(box.cw, box.ch)
}

// Inline style for the <img> inside a size x size square that has position: relative
export function cropStyle(box, size) {
  const k = cropScale(box, size)
  return {
    position: 'absolute',
    maxWidth: 'none',
    width: `${box.w * k}px`,
    height: `${box.h * k}px`,
    left: `${size / 2 - (box.x + box.cw / 2) * k}px`,
    top: `${size / 2 - (box.y + box.ch / 2) * k}px`,
  }
}
