/**
 * Turn a low-resolution alpha sample into normalized rectangles. The renderer
 * uses the rectangles as a CSS clip-path hit region. Keeping this pure lets
 * the silhouette geometry be tested without a browser canvas.
 */
export function alphaRuns(pixels, columns, rows, threshold = 24) {
  const rectangles = []
  let previousRow = []
  for (let y = 0; y < rows; y += 1) {
    const spans = []
    let start = -1
    for (let x = 0; x <= columns; x += 1) {
      const alpha = x < columns ? pixels[(y * columns + x) * 4 + 3] : 0
      if (alpha >= threshold && start === -1) start = x
      else if (alpha < threshold && start !== -1) {
        // Grow by one sample cell so thin hair and sleeve edges remain easy
        // to grab at small display sizes.
        spans.push({
          x0: Math.max(0, start - 1),
          x1: Math.min(columns, x + 1),
        })
        start = -1
      }
    }
    const currentRow = []
    const rowStart = y / rows
    const rowEnd = (y + 1) / rows
    for (const span of spans) {
      const matching = previousRow.find(
        (rect) => Math.round(rect.x0 * columns) === span.x0
          && Math.round(rect.x1 * columns) === span.x1
          && rect.y1 === rowStart,
      )
      if (matching !== undefined) {
        matching.y1 = rowEnd
        currentRow.push(matching)
      } else {
        const rect = {
          x0: span.x0 / columns,
          y0: rowStart,
          x1: span.x1 / columns,
          y1: rowEnd,
        }
        rectangles.push(rect)
        currentRow.push(rect)
      }
    }
    previousRow = currentRow
  }
  return rectangles
}

export function fallbackMask(bbox, width, height) {
  const [x0, y0, x1, y1] = bbox
  return [{
    x0: x0 / width,
    y0: y0 / height,
    x1: x1 / width,
    y1: y1 / height,
  }]
}

export function runsToPath(runs, width, height) {
  const number = (value) => Math.round(value * 100) / 100
  return runs.map((rect) => {
    const x0 = number(rect.x0 * width)
    const y0 = number(rect.y0 * height)
    const x1 = number(rect.x1 * width)
    const y1 = number(rect.y1 * height)
    return `M${x0} ${y0}H${x1}V${y1}H${x0}Z`
  }).join('')
}
