/**
 * @fileoverview Rectangular document boundary detector for live camera frames.
 * Rejects plain backgrounds, uniform lighting, and textured non-document surfaces.
 */

const PROC_WIDTH = 240;
const PROC_HEIGHT = 180;
const EDGE_MAG_THRESHOLD = 28;
const MIN_TOTAL_EDGE_ENERGY = 1500;

/**
 * Converts RGBA image pixels into an 8-bit perceptual luminance buffer.
 *
 * @param {Uint8ClampedArray} rgba - ImageData pixel buffer.
 * @param {number} pixelCount - Total pixel count.
 * @returns {Uint8Array} Grayscale luminance values.
 */
function computeLuminanceBuffer(rgba, pixelCount) {
  const lums = new Uint8Array(pixelCount);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    lums[p] = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) | 0;
  }
  return lums;
}

/**
 * Computes horizontal and vertical Sobel edge projections across the luminance buffer.
 *
 * @param {Uint8Array} lums - Grayscale luminance array.
 * @param {number} width - Frame width.
 * @param {number} height - Frame height.
 * @returns {{ colEdges: Float32Array, rowEdges: Float32Array, totalEdgeEnergy: number }}
 */
function computeEdgeProjections(lums, width, height) {
  const colEdges = new Float32Array(width);
  const rowEdges = new Float32Array(height);
  let totalEdgeEnergy = 0;

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      const gx = lums[idx + 1] - lums[idx - 1];
      const gy = lums[idx + width] - lums[idx - width];
      const mag = Math.abs(gx) + Math.abs(gy);
      if (mag > EDGE_MAG_THRESHOLD) {
        colEdges[x] += mag;
        rowEdges[y] += mag;
        totalEdgeEnergy += mag;
      }
    }
  }

  return { colEdges, rowEdges, totalEdgeEnergy };
}

/**
 * Locates bounding min/max indices along one projection axis above threshold.
 *
 * @param {Float32Array} edges - Axis projection magnitudes.
 * @param {number} length - Axis length.
 * @param {number} threshold - Minimum edge energy threshold.
 * @returns {{ min: number, max: number }} Bounds along the axis.
 */
function findAxisExtent(edges, length, threshold) {
  let min = 0;
  let max = length - 1;

  for (let i = 8; i < length - 8; i++) {
    if (edges[i] > threshold) {
      min = i;
      break;
    }
  }
  for (let i = length - 9; i > min + 20; i--) {
    if (edges[i] > threshold) {
      max = i;
      break;
    }
  }

  return { min, max };
}

/**
 * Measures internal horizontal text-line contrast density within candidate bounds.
 *
 * @param {Uint8Array} lums - Grayscale luminance array.
 * @param {number} width - Frame width.
 * @param {{ minX: number, maxX: number, minY: number, maxY: number }} box - Candidate rectangle.
 * @returns {number} Normalized ratio of internal edge transitions.
 */
function computeInternalEdgeDensity(lums, width, box) {
  let internalEdges = 0;
  let samples = 0;

  for (let y = box.minY + 4; y < box.maxY - 4; y += 2) {
    const rowOffset = y * width;
    for (let x = box.minX + 4; x < box.maxX - 4; x += 2) {
      samples++;
      if (Math.abs(lums[rowOffset + x + 1] - lums[rowOffset + x - 1]) > 24) {
        internalEdges++;
      }
    }
  }

  return samples > 0 ? internalEdges / samples : 0;
}

/**
 * Builds a failed detection result object.
 * @param {string} reason - Machine-readable failure reason.
 */
function buildDetectionFail(reason) {
  return { detected: false, bounds: null, confidence: 0, reason };
}

/**
 * Evaluates edge projections to extract a valid rectangular document bounding box.
 * @param {Uint8Array} lums - Grayscale frame luminance buffer.
 * @param {{ colEdges: Float32Array, rowEdges: Float32Array, totalEdgeEnergy: number }} projections - Computed edge energy projections.
 */
function evaluateDetectedRegion(lums, { colEdges, rowEdges, totalEdgeEnergy }) {
  const { min: minX, max: maxX } = findAxisExtent(
    colEdges,
    PROC_WIDTH,
    totalEdgeEnergy / (PROC_WIDTH * 1.6)
  );
  const { min: minY, max: maxY } = findAxisExtent(
    rowEdges,
    PROC_HEIGHT,
    totalEdgeEnergy / (PROC_HEIGHT * 1.6)
  );
  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const areaRatio = (boxW * boxH) / (PROC_WIDTH * PROC_HEIGHT);
  if (areaRatio < 0.18 || areaRatio > 0.94) return buildDetectionFail("invalid_area");

  const aspectRatio = boxW >= boxH ? boxW / boxH : boxH / boxW;
  if (aspectRatio < 1.08 || aspectRatio > 1.9) return buildDetectionFail("invalid_aspect_ratio");

  const edgeDensity = computeInternalEdgeDensity(lums, PROC_WIDTH, {
    minX,
    maxX,
    minY,
    maxY,
  });
  if (edgeDensity < 0.07) return buildDetectionFail("insufficient_text_density");

  return {
    detected: true,
    bounds: {
      x: Math.max(2, Math.round((minX / PROC_WIDTH) * 100)),
      y: Math.max(2, Math.round((minY / PROC_HEIGHT) * 100)),
      width: Math.min(96, Math.round((boxW / PROC_WIDTH) * 100)),
      height: Math.min(96, Math.round((boxH / PROC_HEIGHT) * 100)),
      aspectRatio: parseFloat(aspectRatio.toFixed(2)),
    },
    confidence: parseFloat(Math.min(1.0, 0.4 + edgeDensity * 2.0 + areaRatio * 0.4).toFixed(2)),
    reason: "document_locked",
  };
}

/**
 * Detects a rectangular document boundary in the current camera video frame.
 *
 * @param {HTMLCanvasElement} offscreenCanvas - Scratch canvas resized for processing.
 * @param {CanvasRenderingContext2D} offscreenCtx - Canvas 2D context.
 * @param {HTMLVideoElement} videoElement - Active camera video element.
 * @returns {{
 *   detected: boolean,
 *   bounds: { x: number, y: number, width: number, height: number, aspectRatio: number } | null,
 *   confidence: number,
 *   reason: string
 * }} Boundary detection result.
 */
export function detectDocumentBoundary(offscreenCanvas, offscreenCtx, videoElement) {
  if (!videoElement || videoElement.readyState < 2 || !videoElement.videoWidth) {
    return buildDetectionFail("video_not_ready");
  }

  offscreenCanvas.width = PROC_WIDTH;
  offscreenCanvas.height = PROC_HEIGHT;
  offscreenCtx.drawImage(videoElement, 0, 0, PROC_WIDTH, PROC_HEIGHT);

  const { data } = offscreenCtx.getImageData(0, 0, PROC_WIDTH, PROC_HEIGHT);
  const lums = computeLuminanceBuffer(data, PROC_WIDTH * PROC_HEIGHT);
  const projections = computeEdgeProjections(lums, PROC_WIDTH, PROC_HEIGHT);

  if (projections.totalEdgeEnergy < MIN_TOTAL_EDGE_ENERGY) {
    return buildDetectionFail("low_texture");
  }
  return evaluateDetectedRegion(lums, projections);
}

/**
 * Checks whether detected bounding boxes remain steady across recent consecutive frames.
 *
 * @param {Array<{ detected: boolean, bounds: { x: number, y: number, width: number, height: number } | null }>} historyWindow - Recent detection results.
 * @param {number} [maxVariancePct=4] - Maximum allowed percent jitter across axes.
 * @returns {{ isSteady: boolean, averageBounds: { x: number, y: number, width: number, height: number } | null }} Stability result.
 */
export function checkDocumentStability(historyWindow, maxVariancePct = 4) {
  if (!historyWindow || historyWindow.length < 4) {
    return { isSteady: false, averageBounds: null };
  }
  /** @type {Array<{ detected: boolean, bounds: { x: number, y: number, width: number, height: number } }>} */
  const validFrames = historyWindow.filter(
    /** @returns {item is { detected: true, bounds: { x: number, y: number, width: number, height: number } }} */
    (item) => Boolean(item && item.detected && item.bounds)
  );
  if (validFrames.length < 4 || validFrames.length !== historyWindow.length) {
    return { isSteady: false, averageBounds: null };
  }

  const n = validFrames.length;
  const avg = validFrames.reduce(
    (acc, { bounds }) => ({
      x: acc.x + bounds.x / n,
      y: acc.y + bounds.y / n,
      width: acc.width + bounds.width / n,
      height: acc.height + bounds.height / n,
    }),
    { x: 0, y: 0, width: 0, height: 0 }
  );

  const withinTolerance = validFrames.every(
    ({ bounds }) =>
      Math.abs(bounds.x - avg.x) <= maxVariancePct &&
      Math.abs(bounds.y - avg.y) <= maxVariancePct &&
      Math.abs(bounds.width - avg.width) <= maxVariancePct &&
      Math.abs(bounds.height - avg.height) <= maxVariancePct
  );

  if (!withinTolerance) {
    return { isSteady: false, averageBounds: null };
  }

  return {
    isSteady: true,
    averageBounds: {
      x: Math.round(avg.x),
      y: Math.round(avg.y),
      width: Math.round(avg.width),
      height: Math.round(avg.height),
    },
  };
}
