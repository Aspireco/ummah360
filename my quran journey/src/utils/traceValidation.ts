export interface TracePoint {
  x: number;
  y: number;
}

export interface TraceBounds {
  width: number;
  height: number;
}

export interface TraceEvaluation {
  complete: boolean;
  pointCount: number;
  distance: number;
  coverageRatio: number;
  feedbackKey: 'traceKeepGoing' | 'traceTryLonger' | 'traceComplete';
}

const distanceBetween = (start: TracePoint, end: TracePoint): number => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const evaluateTrace = (
  points: TracePoint[],
  bounds: TraceBounds,
): TraceEvaluation => {
  if (points.length < 8) {
    return {
      complete: false,
      pointCount: points.length,
      distance: 0,
      coverageRatio: 0,
      feedbackKey: 'traceKeepGoing',
    };
  }

  const distance = points.reduce((sum, point, index) => {
    if (index === 0) {
      return sum;
    }

    return sum + distanceBetween(points[index - 1], point);
  }, 0);
  const xValues = points.map((point) => point.x);
  const yValues = points.map((point) => point.y);
  const xCoverage = Math.max(...xValues) - Math.min(...xValues);
  const yCoverage = Math.max(...yValues) - Math.min(...yValues);
  const coverageRatio = Math.max(
    bounds.width > 0 ? xCoverage / bounds.width : 0,
    bounds.height > 0 ? yCoverage / bounds.height : 0,
  );
  const requiredDistance = Math.max(72, Math.min(bounds.width, bounds.height) * 0.45);
  const complete = distance >= requiredDistance && coverageRatio >= 0.22;

  return {
    complete,
    pointCount: points.length,
    distance,
    coverageRatio,
    feedbackKey: complete ? 'traceComplete' : 'traceTryLonger',
  };
};
