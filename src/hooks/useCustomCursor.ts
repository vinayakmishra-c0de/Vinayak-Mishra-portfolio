import { useState, useEffect, useRef } from 'react';

export interface CursorState {
  x: number;
  y: number;
  smoothX: number;
  smoothY: number;
  isHovering: boolean;
  isClicking: boolean;
  isVisible: boolean;
  isTouchDevice: boolean;
}

export const useCustomCursor = (): CursorState => {
  const [cursor, setCursor] = useState<CursorState>({
    x: -100,
    y: -100,
    smoothX: -100,
    smoothY: -100,
    isHovering: false,
    isClicking: false,
    isVisible: false,
    isTouchDevice: false,
  });

  const mousePos = useRef({ x: -100, y: -100 });
  const smoothPos = useRef({ x: -100, y: -100 });
  const isHoveringRef = useRef(false);
  const isVisibleRef = useRef(false);
  const isClickingRef = useRef(false);
  const animFrameId = useRef<number | null>(null);
  const lastEmittedRef = useRef<CursorState>({
    x: -100,
    y: -100,
    smoothX: -100,
    smoothY: -100,
    isHovering: false,
    isClicking: false,
    isVisible: false,
    isTouchDevice: false,
  });

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) {
      setCursor((prev) => ({ ...prev, isTouchDevice: true }));
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!isVisibleRef.current) {
        isVisibleRef.current = true;
        smoothPos.current = { x: e.clientX, y: e.clientY };
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const isInteractive = Boolean(
          target.closest('button') ||
            target.closest('a') ||
            target.closest('input') ||
            target.closest('textarea') ||
            target.closest('[role="button"]') ||
            target.closest('.cursor-pointer') ||
            target.closest('[data-cursor-magnetic]') ||
            target.closest('.group')
        );
        isHoveringRef.current = isInteractive;
      }
    };

    const handleMouseDown = () => {
      isClickingRef.current = true;
    };

    const handleMouseUp = () => {
      isClickingRef.current = false;
    };

    const handleMouseEnter = () => {
      isVisibleRef.current = true;
    };

    const handleMouseLeave = () => {
      isVisibleRef.current = false;
      isClickingRef.current = false;
      isHoveringRef.current = false;
    };

    const render = () => {
      const lerp = 0.18;
      const dx = mousePos.current.x - smoothPos.current.x;
      const dy = mousePos.current.y - smoothPos.current.y;

      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
        smoothPos.current.x = mousePos.current.x;
        smoothPos.current.y = mousePos.current.y;
      } else {
        smoothPos.current.x += dx * lerp;
        smoothPos.current.y += dy * lerp;
      }

      const prev = lastEmittedRef.current;
      const hasChanged =
        Math.abs(prev.x - mousePos.current.x) >= 0.1 ||
        Math.abs(prev.y - mousePos.current.y) >= 0.1 ||
        Math.abs(prev.smoothX - smoothPos.current.x) >= 0.1 ||
        Math.abs(prev.smoothY - smoothPos.current.y) >= 0.1 ||
        prev.isHovering !== isHoveringRef.current ||
        prev.isClicking !== isClickingRef.current ||
        prev.isVisible !== isVisibleRef.current;

      if (hasChanged) {
        const nextState: CursorState = {
          x: mousePos.current.x,
          y: mousePos.current.y,
          smoothX: smoothPos.current.x,
          smoothY: smoothPos.current.y,
          isHovering: isHoveringRef.current,
          isClicking: isClickingRef.current,
          isVisible: isVisibleRef.current,
          isTouchDevice: false,
        };
        lastEmittedRef.current = nextState;
        setCursor(nextState);
      }

      animFrameId.current = requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseenter', handleMouseEnter);
    document.addEventListener('mouseleave', handleMouseLeave);

    animFrameId.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseenter', handleMouseEnter);
      document.removeEventListener('mouseleave', handleMouseLeave);
      if (animFrameId.current !== null) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, []);

  return cursor;
};
