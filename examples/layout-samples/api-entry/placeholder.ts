// SPDX-License-Identifier: MIT
// Layout sample: a placeholder function for the sample API entry. Not part of @ngne/core.

/** Options of {@link samplePlaceholder}. */
export interface SamplePlaceholderOptions {
  /** Width of the area, in pixels. At least 1. */
  width: number;
  /** Height of the area, in pixels. At least 1. */
  height: number;
}

// #region signature
export function samplePlaceholder(options: SamplePlaceholderOptions): number;
// #endregion signature
export function samplePlaceholder({ width, height }: SamplePlaceholderOptions): number {
  if (!(width >= 1 && height >= 1)) throw new RangeError("width and height must be at least 1");
  return width * height;
}
