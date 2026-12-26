import { PERCENT_45 } from "constants/staticConstants";

import styles from "./CityLabel.module.scss";

import type { LabelSettings } from "../types/label.types";
import type { CityLabelStyle } from "constants/layerConfigs";
import type { CSSProperties, Ref } from "react";

interface CityLabelProps {
  ref?: Ref<HTMLDivElement>;
  cityName?: string;
  country?: string;
  message?: string;
  bgColor?: string;
  fontColor?: string;
  variant?: CityLabelStyle;
  labelSettings: LabelSettings;
}

export const CityLabel = ({
  ref,
  cityName,
  country = "United Kingdom",
  message = "",
  variant = "fade",
  bgColor = "#f5f0e8",
  fontColor = "#1a1a1a",
  labelSettings
}: CityLabelProps) => {
  const variables: CSSProperties & Record<`--${string}`, string> = {
    "--label-bg": bgColor,
    "--label-color": fontColor,
    "--label-fade-stop": `${PERCENT_45}%`
  };

  return (
    <div
      ref={ref}
      className={styles.cityLabel}
      data-label-style={variant}
      style={variables}
    >
      <div className={styles.inner}>
        <h1 className={styles.city}>{cityName}</h1>
        <div className={styles.details}>
          {labelSettings.showCountryName.enabled && (
            <p className={styles.country}>{country}</p>
          )}
          {labelSettings.tagline.enabled && message && (
            <p className={styles.message}>{labelSettings.tagline.text}</p>
          )}
          {labelSettings.footnote.enabled && (
            <p className={styles.message}>{labelSettings.footnote.text}</p>
          )}
        </div>
      </div>
    </div>
  );
};
