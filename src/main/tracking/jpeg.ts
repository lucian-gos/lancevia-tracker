const QUALITY = 75;
const SHRINK = 0.8;

type Image = {
  toJPEG: (quality: number) => Buffer;
  getSize: () => { width: number };
  resize: (size: { width: number }) => Image;
};

export function encodeWithin(image: Image, maxBytes: number): Buffer {
  const encoded = image.toJPEG(QUALITY);
  if (encoded.length <= maxBytes) return encoded;
  const width = Math.floor(image.getSize().width * SHRINK);
  return encodeWithin(image.resize({ width }), maxBytes);
}
