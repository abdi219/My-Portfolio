import { useState, useEffect, useCallback } from "react";

/**
 * Reusable spring-eased gliding indicator hook.
 * Measures exact offsetLeft/Top/Width/Height of `[data-pill-idx="<n>"]` elements
 * inside `containerRef` (a `position: relative` host).
 * Works across 1D horizontal/vertical bars AND 2D wrapped/grid layouts.
 */
export default function useSlidingPill(containerRef, activeIndex, depKey = 0) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [activeRect, setActiveRect] = useState(null);
  const [hoverRect, setHoverRect] = useState(null);
  const [isHoverVisible, setIsHoverVisible] = useState(false);

  const readRect = useCallback(
    (idx) => {
      const container = containerRef?.current;
      if (!container || idx === null || idx === undefined) return null;
      const el = container.querySelector(`[data-pill-idx="${idx}"]`);
      if (!el || (el.offsetWidth === 0 && el.offsetHeight === 0)) return null;
      return {
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
      };
    },
    [containerRef]
  );

  const measure = useCallback(() => {
    const nextActive = readRect(activeIndex);
    if (nextActive) {
      setActiveRect(nextActive);
    }
    if (hoveredIndex !== null) {
      const nextHover = readRect(hoveredIndex);
      if (nextHover) setHoverRect(nextHover);
    } else if (nextActive) {
      setHoverRect((prev) => prev || nextActive);
    }
  }, [activeIndex, hoveredIndex, readRect]);

  useEffect(() => {
    const raf = requestAnimationFrame(measure);
    const t1 = setTimeout(measure, 120);
    const t2 = setTimeout(measure, 400);

    let ro;
    if (typeof ResizeObserver !== "undefined" && containerRef?.current) {
      ro = new ResizeObserver(measure);
      ro.observe(containerRef.current);
    }
    window.addEventListener("resize", measure);
    if (document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [containerRef, measure, depKey]);

  const handleItemEnter = useCallback(
    (index) => {
      setHoveredIndex(index);
      const next = readRect(index);
      if (next) {
        setHoverRect(next);
        setIsHoverVisible(true);
      }
    },
    [readRect]
  );

  const handleContainerLeave = useCallback(() => {
    setHoveredIndex(null);
    setIsHoverVisible(false);
    const active = readRect(activeIndex);
    if (active) setHoverRect(active);
  }, [activeIndex, readRect]);

  const activePillStyle = activeRect
    ? {
        transform: `translate3d(${activeRect.x}px, ${activeRect.y}px, 0)`,
        width: `${activeRect.w}px`,
        height: `${activeRect.h}px`,
        opacity: 1,
      }
    : { opacity: 0 };

  const hoverPillStyle = hoverRect
    ? {
        transform: `translate3d(${hoverRect.x}px, ${hoverRect.y}px, 0)`,
        width: `${hoverRect.w}px`,
        height: `${hoverRect.h}px`,
        opacity: isHoverVisible ? 1 : 0,
      }
    : { opacity: 0 };

  return {
    activePillStyle,
    hoverPillStyle,
    handleItemEnter,
    handleContainerLeave,
  };
}
