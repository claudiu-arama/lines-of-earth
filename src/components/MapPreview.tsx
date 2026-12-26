import { useCallback, useEffect, useId, useRef, useState } from "react";

import { MAX_ZOOM_MULTIPLIER } from "constants/staticConstants";
import { exportToSVG } from "helpers/exportToSVG";

import { ZoomSlider } from "./ZoomSlider";

import style from "./MapPreview.module.scss";

import type { CanvasCoords } from "../types/globals.types";
import type { MapSVG } from "helpers/exportToSVG";
import type { PointerEvent } from "react";

const MIN_ZOOM = 0.99;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function zoomAt(view: CanvasCoords, zoom: number, x = 0, y = 0): CanvasCoords {
  const scale = clamp(zoom, MIN_ZOOM, MAX_ZOOM_MULTIPLIER);
  const ratio = scale / view.scale;
  return {
    x: x + (view.x - x) * ratio,
    y: y + (view.y - y) * ratio,
    scale
  };
}

export function MapPreview({
  map,
  onClose
}: {
  map: MapSVG;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(
    null
  );
  const [imageUrl, setImageUrl] = useState<string>();
  const [view, setView] = useState<CanvasCoords>({
    x: 0,
    y: 0,
    scale: MIN_ZOOM
  });

  useEffect(() => {
    const url = URL.createObjectURL(map.blob);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [map.blob]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const updateView = useCallback(
    (update: (current: CanvasCoords) => CanvasCoords) => {
      const viewport = viewportRef.current;
      const image = imageRef.current;
      if (!viewport || !image?.naturalWidth || !image.naturalHeight) return;

      const { clientWidth: width, clientHeight: height } = viewport;
      const fitScale = Math.min(
        width / image.naturalWidth,
        height / image.naturalHeight
      );
      const fittedWidth = image.naturalWidth * fitScale;
      const fittedHeight = image.naturalHeight * fitScale;

      setView((current) => {
        const { scale, x, y } = update(current);
        const maxX = Math.max(0, (fittedWidth * scale - width) / 2);
        const maxY = Math.max(0, (fittedHeight * scale - height) / 2);
        const boundedX = clamp(x, -maxX, maxX);
        const boundedY = clamp(y, -maxY, maxY);
        if (
          current.scale === scale &&
          current.x === boundedX &&
          current.y === boundedY
        ) {
          return current;
        }
        return { x: boundedX, y: boundedY, scale };
      });
    },
    []
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = viewport.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = event.clientY - bounds.top - bounds.height / 2;
      const deltaMode = event.deltaMode;
      const delta =
        event.deltaY *
        (deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? bounds.height
            : 1);
      updateView((current) =>
        zoomAt(current, current.scale * Math.exp(-delta * 0.002), x, y)
      );
    };

    const observer = new ResizeObserver(() => updateView((current) => current));
    observer.observe(viewport);
    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      observer.disconnect();
      viewport.removeEventListener("wheel", handleWheel);
    };
  }, [updateView]);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || dragRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY
    };
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    updateView((current) => ({
      ...current,
      x: current.x + dx,
      y: current.y + dy
    }));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  const imageSize = `${view.scale * 100}%`;

  return (
    <dialog
      ref={dialogRef}
      className={style.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <header className={style.header}>
        <h2 id={titleId}>Preview map</h2>
        <button
          type="button"
          className={style.close}
          aria-label="Close preview"
          onClick={() => dialogRef.current?.close()}
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <div
        ref={viewportRef}
        className={style.viewport}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        {imageUrl && (
          <img
            ref={imageRef}
            className={style.map}
            src={imageUrl}
            alt="Printable map"
            draggable={false}
            style={{
              width: imageSize,
              height: imageSize,
              transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px)`
            }}
          />
        )}
      </div>
      <footer className={style.footer}>
        <ZoomSlider
          zoom={view.scale}
          minZoom={MIN_ZOOM}
          onChange={(zoom) => updateView((current) => zoomAt(current, zoom))}
        />
        <button
          type="button"
          className={style.download}
          onClick={() => exportToSVG(map)}
        >
          Get the map
        </button>
      </footer>
    </dialog>
  );
}
