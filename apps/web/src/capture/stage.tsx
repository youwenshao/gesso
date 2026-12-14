import { useEffect, useId, useRef, useState } from "react";
import type { ImagePoint } from "@gesso/schema";

export type Handle = {
  id: string;
  point: ImagePoint;
  label: string;
};

function localPoint(svg: SVGSVGElement, clientX: number, clientY: number): ImagePoint | null {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

export function PhotoStage({
  url,
  width,
  height,
  dots,
  handles,
  onMove,
}: {
  url: string;
  width: number;
  height: number;
  dots: ImagePoint[];
  handles: Handle[];
  onMove: (id: string, point: ImagePoint) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const labelId = useId();
  const [slop, setSlop] = useState(18);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const scale = Math.hypot(matrix.a, matrix.b);
      if (scale > 0) setSlop(22 / scale);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [url, width, height]);

  function clamp(point: ImagePoint): ImagePoint {
    return {
      x: Math.min(width, Math.max(0, point.x)),
      y: Math.min(height, Math.max(0, point.y)),
    };
  }

  function beginDrag(event: React.PointerEvent<SVGCircleElement>, id: string) {
    const svg = svgRef.current;
    if (!svg) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setActive(id);
    const drag = (move: PointerEvent) => {
      const point = localPoint(svg, move.clientX, move.clientY);
      if (point) onMove(id, clamp(point));
    };
    const end = () => {
      setActive(null);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", end);
  }

  const dotRadius = Math.max(width * 0.0035, 1.5);
  const markRadius = Math.max(width * 0.008, 4);

  return (
    <div className="stage">
      <img src={url} alt="" width={width} height={height} />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-labelledby={labelId}
      >
        <title id={labelId}>Draggable landmarks</title>
        {dots.map((dot, index) => (
          <circle key={index} className="dot" cx={dot.x} cy={dot.y} r={dotRadius} />
        ))}
        {handles.map((handle) => (
          <g key={handle.id}>
            {active === handle.id ? (
              <text x={handle.point.x + slop} y={handle.point.y} className="mark-label" fontSize={Math.max(width * 0.028, 18)}>
                {handle.label}
              </text>
            ) : null}
            <circle
              className="mark"
              cx={handle.point.x}
              cy={handle.point.y}
              r={markRadius}
            />
            <circle
              className="hit"
              cx={handle.point.x}
              cy={handle.point.y}
              r={Math.max(slop, markRadius)}
              role="button"
              aria-label={handle.label}
              onPointerDown={(event) => beginDrag(event, handle.id)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
