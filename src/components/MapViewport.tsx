import { useEffect, useRef } from "react";

import { FRAME_CONFIG, THEMES } from "constants/layerConfigs";

import { CityLabel } from "./CityLabel";

import styles from "./MapViewport.module.scss";

import type { Position } from "../types/globals.types";
import type { LabelSettings } from "../types/label.types";
import type { CityLabelStyle, FrameStyle } from "constants/layerConfigs";
import type { CSSProperties, RefObject } from "react";

// TODO: replace `any` with proper types
//TODO: refactor and use Context API to avoid prop drilling

export function MapViewport({
  canvasRef,
  canvasSurfaceRef,
  frameMatRef,
  cityLabelRef,
  mapViewportRef,
  isRoadFetching,
  onCancelFetch,
  pathObjects,
  showFrame,
  frameOrientation,
  frameStyle,
  bgImageLoaded,
  bgImageError,
  bgImageSource,
  blurredPlaceholder,
  layerColors,
  queryCity,
  labelSettings,
  cityLabelStyle,
  cityLabelColor,
  isPlacingPin,
  onPlacePin,
  onCancelPinPlacement
}: {
  canvasRef: any;
  canvasSurfaceRef: RefObject<HTMLDivElement | null>;
  frameMatRef: RefObject<HTMLDivElement | null>;
  cityLabelRef: RefObject<HTMLDivElement | null>;
  mapViewportRef: any;
  isRoadFetching: any;
  onCancelFetch: any;
  pathObjects: Record<string, Path2D> | null;
  showFrame: any;
  frameOrientation: any;
  frameStyle: FrameStyle;
  bgImageLoaded: any;
  bgImageError: any;
  bgImageSource: any;
  blurredPlaceholder: any;
  layerColors: any;
  queryCity: any;
  labelSettings: LabelSettings;
  cityLabelStyle: CityLabelStyle;
  cityLabelColor: string;
  isPlacingPin: boolean;
  onPlacePin: (point?: Position) => void;
  onCancelPinPlacement: () => void;
}) {
  const hasMap = !!pathObjects;
  const placePinRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (hasMap && isPlacingPin)
      placePinRef.current?.focus({ preventScroll: true });
  }, [hasMap, isPlacingPin]);

  const frameLength = (value: number) => `calc(${value} * var(--frame-unit))`;
  const frameCSSVars: CSSProperties & Record<`--${string}`, string> = {
    "--mat": frameLength(FRAME_CONFIG.mat[frameStyle]),
    "--frame-paper": FRAME_CONFIG.paper,
    "--frame-ink": FRAME_CONFIG.ink,
    "--frame-modern-ink": FRAME_CONFIG.modernInk,
    "--inner-b1": frameLength(FRAME_CONFIG.innerBorder1),
    "--spread-b2": frameLength(FRAME_CONFIG.innerBorder2),
    "--spread-gap": frameLength(
      FRAME_CONFIG.innerBorder2 + FRAME_CONFIG.innerGap
    ),
    "--spread-b1": frameLength(
      FRAME_CONFIG.innerBorder2 +
        FRAME_CONFIG.innerGap +
        FRAME_CONFIG.innerBorder1
    ),
    "--vintage-rule": `${FRAME_CONFIG.vintage.rule}px`,
    "--vintage-band": frameLength(FRAME_CONFIG.vintage.band),
    "--vintage-dark": frameLength(FRAME_CONFIG.vintage.darkLength),
    "--vintage-period": frameLength(FRAME_CONFIG.vintage.period)
  };

  return (
    <div className={styles.mapViewport} ref={mapViewportRef}>
      {!bgImageError && (
        <div
          className={`${styles.background} ${hasMap ? styles.backgroundHidden : ""}`}
          style={{
            backgroundImage: `url(${bgImageLoaded ? bgImageSource : blurredPlaceholder})`
          }}
        />
      )}

      <div
        className={`${styles.wall} ${showFrame && hasMap ? styles.wallVisible : ""}`}
      >
        <div
          className={`
                    ${styles.frameOuter}
                    ${showFrame && hasMap ? styles.frameOuterVisible : styles.frameOuterHidden}
                    ${showFrame && hasMap && frameOrientation === "landscape" ? styles.frameOuterLandscape : frameOrientation === "square" ? styles.frameOuterSquare : ""}
                  `}
          data-frame-style={frameStyle}
          style={showFrame && hasMap ? frameCSSVars : undefined}
        >
          <div
            ref={frameMatRef}
            className={`${styles.mat} ${showFrame && hasMap ? styles.matVisible : styles.matHidden}`}
          >
            <div
              className={`${styles.doubleFrame} ${showFrame && hasMap ? styles.doubleFrameVisible : styles.doubleFrameHidden}`}
            >
              <div className={styles.mapOpening}>
                <div ref={canvasSurfaceRef} className={styles.canvasSurface}>
                  <canvas
                    ref={canvasRef}
                    className={`${styles.canvas} ${hasMap ? "" : styles.canvasHidden}`}
                  />
                  {hasMap && isPlacingPin && (
                    <button
                      ref={placePinRef}
                      type="button"
                      className={styles.pinPlacementTarget}
                      aria-label="Place location pin at map center with the keyboard, or click a location"
                      onClick={(event) =>
                        onPlacePin(
                          event.detail === 0
                            ? undefined
                            : { x: event.clientX, y: event.clientY }
                        )
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Escape") onCancelPinPlacement();
                      }}
                    />
                  )}
                </div>
                {showFrame && hasMap && (
                  <CityLabel
                    ref={cityLabelRef}
                    cityName={
                      queryCity?.display_name?.split(",")[0] || queryCity?.name
                    }
                    country={queryCity?.country}
                    message="A city of seven hills"
                    variant={cityLabelStyle}
                    bgColor={
                      layerColors["canvas"] ||
                      // TODO: replace `any` with proper types
                      (THEMES[0] as any).colors.canvas
                    }
                    fontColor={cityLabelColor}
                    labelSettings={labelSettings}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {isRoadFetching && !hasMap && (
        <div className={styles.loadingScreen}>
          <div className={styles.loadingCard}>
            <div className={styles.spinnerLarge} />
            <h2 className={styles.loadingTitle}>Building City Network</h2>
            <p className={styles.loadingSubtitle}>Fetching map data…</p>
            <button className={styles.cancelButton} onClick={onCancelFetch}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
