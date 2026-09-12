"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useScroll, useMotionValue, type MotionValue } from "framer-motion";

// Sections that get a node ("town") on the path. Home is the entrance to the
// path, not a node. Sections that aren't on the page are skipped.
const NODE_SECTION_IDS = ["about", "projects", "contact"];

const X_WAYPOINT_PATTERN_PERCENT = [50, 15, 85]; // cycled by waypoint index (0 = start)
const SIDEBAR_WIDTH = 140; // px — width of the path's lane
const PATH_INSET = 60; // px — keeps the path off the very top/bottom edge, room for endpoint art
const PATH_SAMPLES = 240; // resolution of the y -> x lookup used to keep nodes on the line

// A node holds centered until this far through its section, then drifts away.
const EXIT_START = 0.5;
const EXIT_TRAVEL = 0.9; // how far it drifts, as a fraction of viewport height
const EXIT_FADE = 1.4; // >1 so it fades out before it finishes drifting

type Point = { x: number; y: number };
type Section = { id: string; top: number; height: number };

export default function AdventurePath({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [pathD, setPathD] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const [pathSamples, setPathSamples] = useState<Point[]>([]);
  const [containerOffset, setContainerOffset] = useState(0);

  const pathLengthRef = useRef(0);
  const posRight = useMotionValue(0);
  const posY = useMotionValue(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const measure = () => {
      const containerEl = containerRef.current!;
      const width = containerEl.offsetWidth;
      const height = containerEl.offsetHeight;
      setDimensions({ width, height });

      // Positions relative to the container, independent of scroll offset
      // (both rects are viewport-relative at the same instant, so the
      // scroll component cancels out).
      const containerRect = containerEl.getBoundingClientRect();
      setContainerOffset(containerRect.top + window.scrollY);

      const measured = NODE_SECTION_IDS.map((id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return { id, top: rect.top - containerRect.top, height: rect.height };
      })
        .filter((section): section is Section => section !== null)
        .sort((a, b) => a.top - b.top);
      setSections(measured);

      const xAt = (i: number) =>
        (X_WAYPOINT_PATTERN_PERCENT[i % X_WAYPOINT_PATTERN_PERCENT.length] / 100) * SIDEBAR_WIDTH;

      // The path winds from the entrance, through each section's start, and
      // on to the bottom of the page — the last section starts well above
      // the end of its own content, so the tail is added explicitly.
      const points: Point[] = [
        { x: xAt(0), y: PATH_INSET },
        ...measured.map((section, i) => ({ x: xAt(i + 1), y: section.top })),
      ];
      const tailY = height - PATH_INSET;
      if (tailY - points[points.length - 1].y > 1) {
        points.push({ x: xAt(points.length), y: tailY });
      }

      let d = `M ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midY = (prev.y + curr.y) / 2;
        d += ` C ${prev.x} ${midY}, ${curr.x} ${midY}, ${curr.x} ${curr.y}`;
      }
      setPathD(d);
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const { scrollY } = useScroll();

  const updatePosition = useCallback(
    (progress: number) => {
      if (!pathRef.current || !pathLengthRef.current) return;
      const point = pathRef.current.getPointAtLength(progress * pathLengthRef.current);
      posRight.set(SIDEBAR_WIDTH - point.x);
      posY.set(point.y);
    },
    [posRight, posY]
  );

  // Recompute path length whenever the path geometry changes and reposition
  // the dot right away, rather than waiting for the next scroll tick
  // (avoids a stale first-paint position).
  useEffect(() => {
    const path = pathRef.current;
    // Before the first measure there's no path data at all, and sampling an
    // empty path throws rather than returning nothing.
    if (!path || !pathD) return;

    const length = path.getTotalLength();
    pathLengthRef.current = length;
    updatePosition(scrollYProgress.get());

    if (length === 0) {
      setPathSamples([]);
      return;
    }

    const samples: Point[] = [];
    for (let i = 0; i <= PATH_SAMPLES; i++) {
      const point = path.getPointAtLength((i / PATH_SAMPLES) * length);
      samples.push({ x: point.x, y: point.y });
    }
    setPathSamples(samples);
  }, [pathD, scrollYProgress, updatePosition]);

  useEffect(() => {
    return scrollYProgress.on("change", updatePosition);
  }, [scrollYProgress, updatePosition]);

  // x of the path at a given y, so a node stays on the line while it moves.
  // The path only ever descends, so the samples are sorted by y.
  const sampleX = useCallback(
    (y: number) => {
      if (pathSamples.length === 0) return SIDEBAR_WIDTH / 2;
      const first = pathSamples[0];
      const last = pathSamples[pathSamples.length - 1];
      if (y <= first.y) return first.x;
      if (y >= last.y) return last.x;

      let low = 0;
      let high = pathSamples.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (pathSamples[mid].y <= y) low = mid;
        else high = mid;
      }
      const a = pathSamples[low];
      const b = pathSamples[high];
      const span = b.y - a.y;
      return span > 0 ? a.x + ((y - a.y) / span) * (b.x - a.x) : a.x;
    },
    [pathSamples]
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <svg
        width={SIDEBAR_WIDTH}
        height={dimensions.height}
        className="pointer-events-none absolute right-0 top-0 z-0"
      >
        <path
          ref={pathRef}
          d={pathD}
          fill="none"
          stroke="var(--path-color, #999)"
          strokeWidth={3}
          strokeDasharray="8 8"
        />
      </svg>

      {sections.map((section) => (
        <PathNode
          key={section.id}
          section={section}
          containerOffset={containerOffset}
          scrollY={scrollY}
          sampleX={sampleX}
        />
      ))}

      <motion.div
        className="pointer-events-none absolute z-50 h-6 w-6 rounded-full bg-[var(--character-color,#ff5c5c)] sm:h-8 sm:w-8 md:h-9 md:w-9"
        style={{ right: posRight, top: posY, translateX: "50%", translateY: "-50%" }}
      />

      <div className="relative z-10">{children}</div>
    </div>
  );
}

// Parked at its section's start until the viewport centre reaches it, then
// riding along centred, then drifting back the way it came as the section's
// second half scrolls by. Parking is what keeps it from arriving late: it's
// already on the line, so it scrolls into view with the section itself.
function PathNode({
  section,
  containerOffset,
  scrollY,
  sampleX,
}: {
  section: Section;
  containerOffset: number;
  scrollY: MotionValue<number>;
  sampleX: (y: number) => number;
}) {
  const top = useMotionValue(section.top);
  const right = useMotionValue(0);
  const opacity = useMotionValue(1);

  useEffect(() => {
    const update = () => {
      const viewportHeight = window.innerHeight;
      const centre = scrollY.get() + viewportHeight / 2 - containerOffset;
      const progress = section.height > 0 ? (centre - section.top) / section.height : 0;
      const exit = Math.min(Math.max((progress - EXIT_START) / (1 - EXIT_START), 0), 1);

      const y = Math.max(section.top, centre) - exit * EXIT_TRAVEL * viewportHeight;
      top.set(y);
      right.set(SIDEBAR_WIDTH - sampleX(y));
      opacity.set(Math.min(Math.max(1 - exit * EXIT_FADE, 0), 1));
    };

    update();
    return scrollY.on("change", update);
  }, [section, containerOffset, scrollY, sampleX, top, right, opacity]);

  return (
    <motion.div
      className="pointer-events-none absolute z-40 h-10 w-10 rounded-full border-4 border-[var(--background)] bg-[var(--desktopNavBg)] sm:h-12 sm:w-12"
      style={{ right, top, opacity, translateX: "50%", translateY: "-50%" }}
    />
  );
}
