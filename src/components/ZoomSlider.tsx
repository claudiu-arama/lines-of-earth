import {
  MAX_ZOOM_MULTIPLIER,
  MAX_ZOOM_SLIDER_PERCENT
} from "constants/staticConstants";

import style from "./ZoomSlider.module.scss";

// Put 1× near the start of the slider. Above it, equal steps multiply zoom by
// the same amount so the slider stays usable across a large range.
const oneXPercent = Math.max(1, Math.round(MAX_ZOOM_SLIDER_PERCENT / 10));
const zoomInRange = MAX_ZOOM_SLIDER_PERCENT - oneXPercent;

export function ZoomSlider({
  zoom,
  minZoom,
  onChange
}: {
  zoom: number;
  minZoom: number;
  onChange: (zoom: number) => void;
}) {
  const minPercent = Math.min(
    oneXPercent - 1,
    Math.round(minZoom * oneXPercent)
  );
  const zoomOutRange = oneXPercent - minPercent;
  const percent = Math.round(
    zoom <= 1
      ? minPercent + ((zoom - minZoom) / (1 - minZoom)) * zoomOutRange
      : oneXPercent +
          (Math.log(zoom) / Math.log(MAX_ZOOM_MULTIPLIER)) * zoomInRange
  );

  const changeZoom = (percent: number) => {
    const zoom =
      percent <= oneXPercent
        ? minZoom + ((percent - minPercent) / zoomOutRange) * (1 - minZoom)
        : MAX_ZOOM_MULTIPLIER ** ((percent - oneXPercent) / zoomInRange);
    onChange(zoom);
  };

  return (
    <label className={style.zoom}>
      Zoom
      <input
        type="range"
        min={minPercent}
        max={MAX_ZOOM_SLIDER_PERCENT}
        step={1}
        value={percent}
        aria-valuetext={`${percent}%`}
        onChange={(event) => changeZoom(event.currentTarget.valueAsNumber)}
      />
      <span aria-hidden="true">{percent}%</span>
    </label>
  );
}
