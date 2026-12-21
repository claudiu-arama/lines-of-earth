import { useRef, useState } from "react";

import { COLOR_PRESETS } from "constants/staticConstants";
import { useClickOutside } from "hooks/helpers/useClickOutside";

import style from "./ColorPicker.module.scss";

interface ColorPickerProps {
  value?: string;
  swatchBackground?: string;
  mixedColors?: boolean;
  label?: string;
  onChange: (color: string) => void;
}

export function ColorPicker({
  value,
  swatchBackground,
  mixedColors = false,
  label = "Pick layer color",
  onChange
}: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useClickOutside(ref, open, () => setOpen(false));

  return (
    <div className={style.wrapper} ref={ref}>
      <button
        type="button"
        className={style.trigger}
        data-mixed-colors={mixedColors || undefined}
        style={{ background: swatchBackground ?? value }}
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        aria-expanded={open}
        title={label}
      />
      {open && (
        <div className={style.popover}>
          {COLOR_PRESETS.map((color) => (
            <button
              type="button"
              key={color}
              className={`${style.swatch} ${color === value ? style.active : ""}`}
              style={{ background: color }}
              onClick={() => {
                onChange(color);
                setOpen(false);
              }}
              aria-label={color}
            />
          ))}
        </div>
      )}
    </div>
  );
}
