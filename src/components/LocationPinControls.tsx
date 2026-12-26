import { ColorPicker } from "./ColorPicker";

import style from "./MapControls.module.scss";

export function LocationPinControls({
  hasPin,
  isPlacing,
  color,
  customColor,
  onTogglePlacement,
  onRemove,
  onColorChange
}: {
  hasPin: boolean;
  isPlacing: boolean;
  color: string;
  customColor: boolean;
  onTogglePlacement: () => void;
  onRemove: () => void;
  onColorChange: (color: string | null) => void;
}) {
  return (
    <div className={style.section}>
      <div className={style.sectionHeaderRow}>
        <span className={style.sectionLabel}>Location pin</span>
        <ColorPicker
          value={color}
          label="Pick location pin color"
          onChange={onColorChange}
        />
      </div>
      <div className={style.pinActions}>
        <button
          type="button"
          className={style.linkButton}
          onClick={onTogglePlacement}
        >
          {isPlacing ? "Cancel placement" : hasPin ? "Move pin" : "Add pin"}
        </button>
        {hasPin && (
          <button type="button" className={style.linkButton} onClick={onRemove}>
            Remove pin
          </button>
        )}
        {customColor && (
          <button
            type="button"
            className={style.linkButton}
            onClick={() => onColorChange(null)}
          >
            reset pin color
          </button>
        )}
      </div>
      {isPlacing && (
        <small role="status">Tap or click the map to place the pin.</small>
      )}
    </div>
  );
}
