import test from "node:test";
import assert from "node:assert/strict";

import { normalizeBoundingBox } from "./normalize-box.ts";

test("normalizes pixel coordinates correctly", () => {
  const result = normalizeBoundingBox(
    {
      x0: 250,
      y0: 250,
      x1: 750,
      y1: 500,
    },
    1000,
    1000
  );

  assert.deepEqual(result, {
    x: 0.25,
    y: 0.25,
    width: 0.5,
    height: 0.25,
  });
});

test("normalizes a full-page bounding box", () => {
  const result = normalizeBoundingBox(
    {
      x0: 0,
      y0: 0,
      x1: 1200,
      y1: 800,
    },
    1200,
    800
  );

  assert.deepEqual(result, {
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });
});

test("clamps coordinates outside image boundaries", () => {
  const result = normalizeBoundingBox(
    {
      x0: -100,
      y0: -100,
      x1: 1500,
      y1: 1500,
    },
    1000,
    1000
  );

  assert.deepEqual(result, {
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });
});

test("rejects invalid image dimensions", () => {
  assert.throws(
    () =>
      normalizeBoundingBox(
        {
          x0: 0,
          y0: 0,
          x1: 100,
          y1: 100,
        },
        0,
        1000
      ),
    /Invalid image dimensions/
  );
});

test("rejects non-finite coordinates", () => {
  assert.throws(
    () =>
      normalizeBoundingBox(
        {
          x0: NaN,
          y0: 0,
          x1: 100,
          y1: 100,
        },
        1000,
        1000
      ),
    /Invalid bounding box coordinates/
  );
});

test("rejects reversed bounding box boundaries", () => {
  assert.throws(
    () =>
      normalizeBoundingBox(
        {
          x0: 500,
          y0: 500,
          x1: 100,
          y1: 100,
        },
        1000,
        1000
      ),
    /Invalid bounding box boundaries/
  );
});

test("supports zero-area bounding boxes", () => {
  const result = normalizeBoundingBox(
    {
      x0: 250,
      y0: 250,
      x1: 250,
      y1: 250,
    },
    1000,
    1000
  );

  assert.equal(result.width, 0);
  assert.equal(result.height, 0);
});