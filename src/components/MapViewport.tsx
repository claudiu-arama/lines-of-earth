import { FRAME_CONFIG, THEMES } from "constants/layerConfigs";

import { CityLabel } from "./CityLabel";

import styles from "./MapViewport.module.scss";

import type { FrameStyle } from "constants/layerConfigs";
import type { RefObject } from "react";

// TODO: replace `any` with proper types
//TODO: refactor and use Context API to avoid prop drilling

export function MapViewport({
  canvasRef,
  canvasSurfaceRef,
  cityLabelRef,
  mapViewportRef,
  isRoadFetching,
  mirrorIndex,
  onCancelFetch,
  pathObjects,
  showFrame,
  frameOrientation,
  frameStyle,
  bgImageLoaded,
  bgImageError,
  bgImageSource,
  blurredPlaceholder,
  apiLength,
  isRoadsSuccess,
  isRoadError,
  layerColors,
  queryCity,
  labelSettings,
  cityLabelColor
}: {
  canvasRef: any;
  canvasSurfaceRef: RefObject<HTMLDivElement | null>;
  cityLabelRef: RefObject<HTMLDivElement | null>;
  mapViewportRef: any;
  isRoadFetching: any;
  mirrorIndex: number | null;
  onCancelFetch: any;
  pathObjects: Record<string, Path2D> | null;
  showFrame: any;
  frameOrientation: any;
  frameStyle: FrameStyle;
  bgImageLoaded: any;
  bgImageError: any;
  bgImageSource: any;
  blurredPlaceholder: any;
  apiLength: any;
  isRoadsSuccess: any;
  isRoadError: any;
  layerColors: any;
  queryCity: any;
  labelSettings: any;
  cityLabelColor: string;
}) {
  const hasMap = !!pathObjects;

  const frameCSSVars = {
    "--mat": `${FRAME_CONFIG.mat[frameStyle]}px`,
    "--frame-paper": FRAME_CONFIG.paper,
    "--frame-ink": FRAME_CONFIG.ink,
    "--frame-modern-ink": FRAME_CONFIG.modernInk,
    "--inner-b1": `${FRAME_CONFIG.innerBorder1}px`,
    "--inner-gap": `${FRAME_CONFIG.innerGap}px`,
    "--inner-b2": `${FRAME_CONFIG.innerBorder2}px`,
    "--spread-b2": `${FRAME_CONFIG.innerBorder2}px`,
    "--spread-gap": `${FRAME_CONFIG.innerBorder2 + FRAME_CONFIG.innerGap}px`,
    "--spread-b1": `${FRAME_CONFIG.innerBorder2 + FRAME_CONFIG.innerGap + FRAME_CONFIG.innerBorder1}px`,
    "--vintage-rule": `${FRAME_CONFIG.vintage.rule}px`,
    "--vintage-band": `${FRAME_CONFIG.vintage.band}px`,
    "--vintage-dark": `${FRAME_CONFIG.vintage.darkLength}px`,
    "--vintage-period": `${FRAME_CONFIG.vintage.period}px`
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
          // TODO: replace `any` with proper types
          style={showFrame && hasMap ? (frameCSSVars as any) : undefined}
        >
          <div
            className={`${styles.mat} ${showFrame && hasMap ? styles.matVisible : styles.matHidden}`}
          >
            <div
              className={`${styles.doubleFrame} ${showFrame && hasMap ? styles.doubleFrameVisible : styles.doubleFrameHidden}`}
            >
              <div
                style={{ position: "relative", width: "100%", height: "100%" }}
              >
                <div ref={canvasSurfaceRef} className={styles.canvasSurface}>
                  <canvas
                    ref={canvasRef}
                    className={`${styles.canvas} ${hasMap ? "" : styles.canvasHidden}`}
                  />
                </div>
                {showFrame && hasMap && (
                  <CityLabel
                    ref={cityLabelRef}
                    cityName={
                      queryCity?.display_name?.split(",")[0] || queryCity?.name
                    }
                    country={queryCity?.country}
                    message="A city of seven hills"
                    variant="fade"
                    bgColor={
                      layerColors["canvas"] ||
                      // TODO: replace `any` with proper types
                      (THEMES[0] as any).colors.canvas
                    }
                    accentColor="#1a1a1a"
                    fontColor={cityLabelColor}
                    labelSettings={labelSettings}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {isRoadFetching && !isRoadsSuccess && (
        <div className={styles.loadingScreen}>
          <div className={styles.loadingCard}>
            <div className={styles.spinnerLarge} />
            <h2 className={styles.loadingTitle}>Building City Network</h2>
            <p className={styles.loadingSubtitle}>
              Getting data from server{" "}
              <strong>{mirrorIndex !== null ? mirrorIndex + 1 : 0}</strong> of{" "}
              {apiLength}
            </p>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{
                  width: `${((mirrorIndex !== null ? mirrorIndex + 1 : 0) / apiLength) * 100}%`
                }}
              />
            </div>

            {isRoadError && (
              <p className={styles.loadingError}>
                Trouble reaching this server — trying another…
              </p>
            )}
            <button className={styles.cancelButton} onClick={onCancelFetch}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
