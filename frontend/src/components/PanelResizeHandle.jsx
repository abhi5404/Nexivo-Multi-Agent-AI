import { useRef } from "react";

function PanelResizeHandle({
  label,
  value,
  min,
  max,
  edge,
  onResize,
}) {
  const dragStart = useRef(null);
  const direction = edge === "right" ? 1 : -1;

  const resizeTo = (nextValue) => {
    onResize(Math.max(min, Math.min(max, nextValue)));
  };

  return (
    <div
      role="separator"
      aria-label={`Resize ${label}`}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      title={`Drag to resize ${label}; use arrow keys to adjust`}
      className={`panel-resize-handle panel-resize-handle-${edge}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        dragStart.current = { x: event.clientX, value };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!dragStart.current) return;
        resizeTo(
          dragStart.current.value +
            (event.clientX - dragStart.current.x) * direction,
        );
      }}
      onPointerUp={() => {
        dragStart.current = null;
      }}
      onPointerCancel={() => {
        dragStart.current = null;
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 40 : 16;
        if (event.key === "ArrowRight") {
          event.preventDefault();
          resizeTo(value + step * direction);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          resizeTo(value - step * direction);
        } else if (event.key === "Home") {
          event.preventDefault();
          resizeTo(min);
        } else if (event.key === "End") {
          event.preventDefault();
          resizeTo(max);
        }
      }}
    />
  );
}

export default PanelResizeHandle;
