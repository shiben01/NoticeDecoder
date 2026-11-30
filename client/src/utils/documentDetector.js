/**
 * Google Scanner / Google Lens-style Document Boundary & Rectangle Detector.
 * Analyzes live camera video frames to find rectangular document / paper contours,
 * rejecting faces, hands, and plain backgrounds.
 */

export function detectDocumentBoundary(
  offscreenCanvas,
  offscreenCtx,
  videoElement
) {
  if (
    !videoElement ||
    videoElement.readyState < 2 ||
    !videoElement.videoWidth
  ) {
    return {
      detected: false,
      bounds: null,
      confidence: 0,
      reason: "video_not_ready",
    };
  }

  const procWidth = 240;
  const procHeight = 180;
  offscreenCanvas.width = procWidth;
  offscreenCanvas.height = procHeight;

  offscreenCtx.drawImage(videoElement, 0, 0, procWidth, procHeight);
  const imgData = offscreenCtx.getImageData(0, 0, procWidth, procHeight);
  const data = imgData.data;

  // 1. Grayscale luminance and Sobel edge energy calculation
  const lums = new Uint8Array(procWidth * procHeight);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    // Standard perceptual luminance
    const lum =
      (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
    lums[p] = lum;
  }

  // 2. Compute horizontal and vertical edge projections
  const colEdges = new Float32Array(procWidth);
  const rowEdges = new Float32Array(procHeight);
  let totalEdgeEnergy = 0;

  for (let y = 1; y < procHeight - 1; y++) {
    const rowOffset = y * procWidth;
    for (let x = 1; x < procWidth - 1; x++) {
      const idx = rowOffset + x;
      // Simple Sobel gradient approximation
      const gx = lums[idx + 1] - lums[idx - 1];
      const gy = lums[idx + procWidth] - lums[idx - procWidth];
      const mag = Math.abs(gx) + Math.abs(gy);

      if (mag > 28) {
        colEdges[x] += mag;
        rowEdges[y] += mag;
        totalEdgeEnergy += mag;
      }
    }
  }

  // If entire frame has almost zero edges (e.g. completely plain wall or pitch dark), reject
  if (totalEdgeEnergy < 1500) {
    return {
      detected: false,
      bounds: null,
      confidence: 0,
      reason: "low_texture",
    };
  }

  // 3. Find candidate document boundaries using thresholded projections
  // Typical documents have high edge concentration between their outer margins
  const colThreshold = totalEdgeEnergy / (procWidth * 1.6);
  const rowThreshold = totalEdgeEnergy / (procHeight * 1.6);

  let minX = 0;
  let maxX = procWidth - 1;
  let minY = 0;
  let maxY = procHeight - 1;

  for (let x = 8; x < procWidth - 8; x++) {
    if (colEdges[x] > colThreshold) {
      minX = x;
      break;
    }
  }

  for (let x = procWidth - 9; x > minX + 20; x--) {
    if (colEdges[x] > colThreshold) {
      maxX = x;
      break;
    }
  }

  for (let y = 8; y < procHeight - 8; y++) {
    if (rowEdges[y] > rowThreshold) {
      minY = y;
      break;
    }
  }

  for (let y = procHeight - 9; y > minY + 20; y--) {
    if (rowEdges[y] > rowThreshold) {
      maxY = y;
      break;
    }
  }

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const boxAreaRatio = (boxW * boxH) / (procWidth * procHeight);

  // 4. Document Shape & Proportion Validation:
  // - Area must cover a meaningful portion of view (between 18% and 94%)
  if (boxAreaRatio < 0.18 || boxAreaRatio > 0.94) {
    return {
      detected: false,
      bounds: null,
      confidence: 0,
      reason: "invalid_area",
    };
  }

  // - Aspect ratio check: Documents (A4, Letter, Legal, Certificates, Receipts) have aspect ratio 1.10 - 1.85
  const aspectRatio = boxW >= boxH ? boxW / boxH : boxH / boxW;
  if (aspectRatio < 1.08 || aspectRatio > 1.9) {
    return {
      detected: false,
      bounds: null,
      confidence: 0,
      reason: "invalid_aspect_ratio",
    };
  }

  // 5. Internal Contrast / Text Line Density Check:
  // A legal notice, certificate, or invoice has distinct alternating text-line contrast.
  // Faces or plain surfaces lack this structured horizontal text line density.
  let internalEdgeCount = 0;
  let sampleCount = 0;

  for (let y = minY + 4; y < maxY - 4; y += 2) {
    const rowOffset = y * procWidth;
    for (let x = minX + 4; x < maxX - 4; x += 2) {
      const idx = rowOffset + x;
      sampleCount++;
      const gx = Math.abs(lums[idx + 1] - lums[idx - 1]);
      if (gx > 24) internalEdgeCount++;
    }
  }

  const internalEdgeDensity =
    sampleCount > 0 ? internalEdgeCount / sampleCount : 0;

  // Documents generally have light paper luminance (> 38) and structured internal edge density (> 0.08)
  // Faces typically have skin tones, elliptical borders, and lack dense parallel text lines.
  if (internalEdgeDensity < 0.07) {
    return {
      detected: false,
      bounds: null,
      confidence: 0,
      reason: "insufficient_text_density",
    };
  }

  // Normalize bounds to percentages (0 to 100) for CSS/SVG overlay positioning
  const bounds = {
    x: Math.max(2, Math.round((minX / procWidth) * 100)),
    y: Math.max(2, Math.round((minY / procHeight) * 100)),
    width: Math.min(96, Math.round((boxW / procWidth) * 100)),
    height: Math.min(96, Math.round((boxH / procHeight) * 100)),
    aspectRatio: parseFloat(aspectRatio.toFixed(2)),
  };

  const confidence = Math.min(
    1.0,
    0.4 + internalEdgeDensity * 2.0 + boxAreaRatio * 0.4
  );

  return {
    detected: true,
    bounds,
    confidence: parseFloat(confidence.toFixed(2)),
    reason: "document_locked",
  };
}

/**
 * Checks if the detected bounding box has been held steady across consecutive frames.
 */
export function checkDocumentStability(historyWindow, maxVariancePct = 4) {
  if (!historyWindow || historyWindow.length < 4) {
    return { isSteady: false, averageBounds: null };
  }

  // All frames in the window must have detected === true
  for (const item of historyWindow) {
    if (!item || !item.detected || !item.bounds) {
      return { isSteady: false, averageBounds: null };
    }
  }

  let sumX = 0,
    sumY = 0,
    sumW = 0,
    sumH = 0;
  const n = historyWindow.length;

  for (const item of historyWindow) {
    sumX += item.bounds.x;
    sumY += item.bounds.y;
    sumW += item.bounds.width;
    sumH += item.bounds.height;
  }

  const avgX = sumX / n;
  const avgY = sumY / n;
  const avgW = sumW / n;
  const avgH = sumH / n;

  // Verify bounding box jitter is within tolerance
  for (const item of historyWindow) {
    if (
      Math.abs(item.bounds.x - avgX) > maxVariancePct ||
      Math.abs(item.bounds.y - avgY) > maxVariancePct ||
      Math.abs(item.bounds.width - avgW) > maxVariancePct ||
      Math.abs(item.bounds.height - avgH) > maxVariancePct
    ) {
      return { isSteady: false, averageBounds: null };
    }
  }

  return {
    isSteady: true,
    averageBounds: {
      x: Math.round(avgX),
      y: Math.round(avgY),
      width: Math.round(avgW),
      height: Math.round(avgH),
    },
  };
}
