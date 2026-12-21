import { PERCENT_45 } from "constants/staticConstants";

import styles from "./CityLabel.module.scss";

import type { Ref } from "react";

type StyleVariant = "fade" | "solid";

interface CityLabelProps {
  ref?: Ref<HTMLDivElement>;
  cityName?: string;
  country?: string;
  message?: string;
  bgColor?: string;
  accentColor?: string;
  fontColor?: string;
  variant?: StyleVariant;
  labelSettings: {
    showCountryName: {
      enabled: boolean;
    };
    tagline: {
      enabled: boolean;
      text: string;
    };
    footnote: {
      enabled: boolean;
      text: string;
    };
  };
}

type CSSVariable = React.CSSProperties & {
  "--label-bg": string;
  "--label-accent": string;
  "--label-color": string;
};

const STYLES: Record<StyleVariant, React.CSSProperties> = {
  fade: {
    background: `linear-gradient(to bottom, transparent 0%, var(--label-bg) ${PERCENT_45}%)`
  },
  solid: {
    background: "var(--label-bg)",
    borderTop: "2px solid var(--label-accent)"
  }
};

export const CityLabel = ({
  ref,
  cityName,
  country = "United Kingdom",
  message = "",
  variant = "fade",
  bgColor = "#f5f0e8",
  accentColor = "#1a1a1a",
  fontColor = "#1a1a1a",
  labelSettings
}: CityLabelProps) => {
  return (
    <div
      ref={ref}
      className={styles.cityLabel}
      style={
        {
          "--label-bg": bgColor,
          "--label-accent": accentColor,
          "--label-color": fontColor,
          ...STYLES[variant]
        } as CSSVariable
      }
    >
      <div className={styles.inner}>
        <h1 className={styles.city}>{cityName}</h1>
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
  );
};
