import { describe, expect, it } from "vitest";
import { encodeWithin } from "./jpeg";

const image = (width: number) => ({
  toJPEG: () => Buffer.alloc(width),
  getSize: () => ({ width }),
  resize: (size: { width: number }) => image(size.width),
});

describe("encodeWithin", () => {
  it("shrinks the screenshot until it fits the upload limit", () => {
    expect(encodeWithin(image(1000), 1000)).toHaveLength(1000);
    expect(encodeWithin(image(1000), 700)).toHaveLength(640);
  });
});
