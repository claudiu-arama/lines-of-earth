import { STYLE_OPTIONS, THEMES } from "constants/layerConfigs";

import style from "./MapControls.module.scss";

import type { FrameStyle } from "constants/layerConfigs";
import type { ReactNode } from "react";

const pickerStyles = {
  Style: {
    grid: style.styleGrid,
    option: style.styleOption,
    name: style.styleName
  },
  Theme: {
    grid: style.themeSwatches,
    option: style.themeSwatch,
    name: style.themeName
  }
};

type MapOptionPickerProps<Value extends string | number> = {
  label: keyof typeof pickerStyles;
  options: readonly { value: Value; name: string; preview: ReactNode }[];
  selected: Value;
  onChange: (value: Value) => void;
};

function MapOptionPicker<Value extends string | number>({
  label,
  options,
  selected,
  onChange
}: MapOptionPickerProps<Value>) {
  const classes = pickerStyles[label];

  return (
    <div className={style.section}>
      <span className={style.sectionLabel}>{label}</span>
      <div className={classes.grid} role="group" aria-label={label}>
        {options.map(({ value, name, preview }) => (
          <button
            type="button"
            key={value}
            className={classes.option}
            aria-pressed={selected === value}
            onClick={() => onChange(value)}
          >
            {preview}
            <span className={classes.name}>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const frameOptions = STYLE_OPTIONS.map((value) => ({
  value,
  name: value.charAt(0).toUpperCase() + value.slice(1),
  preview: (
    <span className={style.styleIcon} data-style={value} aria-hidden="true" />
  )
}));

const themeOptions = THEMES.map(({ name, colors }, value) => ({
  value,
  name,
  preview: (
    <span className={style.themeSwatchIcon} aria-hidden="true">
      <svg
        className={style.themeSwatchPreview}
        viewBox="0 0 64 64"
        style={{ backgroundColor: colors.canvas }}
        fill="none"
        strokeLinecap="round"
      >
        <path d="M32 0v64M0 32h64" stroke={colors.local} strokeWidth="1.5" />
        <circle
          cx="32"
          cy="32"
          r="22"
          stroke={colors.arterial}
          strokeWidth="2.6"
        />
        <path d="M-5 53l74-41" stroke={colors.express} strokeWidth="3.5" />
      </svg>
    </span>
  )
}));

export function FrameStylePicker({
  selected,
  onChange
}: Pick<MapOptionPickerProps<FrameStyle>, "selected" | "onChange">) {
  return (
    <MapOptionPicker
      label="Style"
      options={frameOptions}
      selected={selected}
      onChange={onChange}
    />
  );
}

export function ThemePicker({
  selected,
  onChange
}: Pick<MapOptionPickerProps<number>, "selected" | "onChange">) {
  return (
    <MapOptionPicker
      label="Theme"
      options={themeOptions}
      selected={selected}
      onChange={onChange}
    />
  );
}
