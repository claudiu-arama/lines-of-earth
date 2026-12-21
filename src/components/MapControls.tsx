import { CityHits } from "components/CityHits";
import { LayerControls } from "components/LayerControls";
import { STYLE_OPTIONS, THEMES } from "constants/layerConfigs";
import { formatLatLon } from "helpers/mathHelpers";

import style from "./MapControls.module.scss";

import type { LayerList } from "../types/label.types";
import type { Dispatch, SetStateAction } from "react";

const themeSwatchBackground = (theme: (typeof THEMES)[number]) =>
  `conic-gradient(${Object.values(theme.colors).slice(0, 4).join(", ")})`;

const LogoMark = () => (
  <svg className={style.logoMark} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="3" fill="currentColor" />
    <g stroke="currentColor" strokeWidth="1.5" opacity="0.6">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </g>
  </svg>
);

const ResetGlyph = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
    <path
      d="M4 4v6h6M4.5 15a8 8 0 1 0 1.5-8.5L4 10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Toggle = ({
  labelVisibility,
  onChange
}: {
  labelVisibility: boolean;
  onChange: () => void;
}) => (
  <div className={style.toggle}>
    <input type="checkbox" checked={labelVisibility} onChange={onChange} />
    <div className={style.toggleTrack} />
  </div>
);

// TODO: replace `any` with proper types
//TODO: refactor and use Context API to avoid prop drilling
export function MapControls({
  pathObjects,
  processedData,
  isCollapsed,
  setIsCollapsed,
  inputValue,
  handleOnChange,
  isCityFetching,
  isRoadError,
  isRoadErrorInfo,
  isRoadFetching,
  cityData, // passed to CityHits component
  handleCitySelect, // passed to CityHits component
  renderDurationRef,
  fetchDurationRef,
  visibleLayers,
  setVisibleLayers,
  showFrame,
  setShowFrame,
  frameOrientation,
  setFrameOrientation,
  setQueryCity, // used for clearing the map when clicking "Clear map" button
  setPathObjects, // used for clearing the map when clicking "Clear map" button
  setInputValue, // used for clearing the map when clicking "Clear map" button
  queryCity,
  setLayerColors, // used for updating the color of each layer when changed in the ColorPicker component
  layerColors,
  selectedTheme,
  onThemeChange,
  onResetLayers,
  labelSettings,
  updateLabelSettings,
  selectedStyle,
  setSelectedStyle,
  onExport
}: {
  pathObjects: any;
  processedData: any;
  isCollapsed: any;
  setIsCollapsed: any;
  inputValue: any;
  handleOnChange: any;
  isCityFetching: any;
  isRoadError: any;
  isRoadErrorInfo: any;
  isRoadFetching: any;
  cityData: any;
  handleCitySelect: any;
  renderDurationRef: any;
  fetchDurationRef: any;
  visibleLayers: LayerList;
  setVisibleLayers: Dispatch<SetStateAction<LayerList>>;
  showFrame: any;
  setShowFrame: Dispatch<SetStateAction<boolean>>;
  frameOrientation: any;
  setFrameOrientation: any;
  setQueryCity: any;
  setPathObjects: any;
  setInputValue: any;
  queryCity: any;
  setLayerColors: Dispatch<SetStateAction<Record<string, string>>>;
  layerColors: Record<string, string>;
  selectedTheme: number;
  onThemeChange: (index: number) => void;
  onResetLayers: () => void;
  labelSettings: any;
  updateLabelSettings: any;
  selectedStyle: any;
  setSelectedStyle: any;
  onExport: () => void;
}) {
  const theme = THEMES[selectedTheme];

  const handleChangeCity = () => {
    setQueryCity(null);
    setPathObjects(null);
    setInputValue("");
  };

  return isCollapsed ? (
    <button
      className={style.collapsedTrigger}
      onClick={() => setIsCollapsed(false)}
      aria-label="Expand search UI"
    >
      <div className={style.squareIcon} />
    </button>
  ) : (
    <div className={`${style.searchCard} ${pathObjects ? style.anchored : ""}`}>
      <button
        className={style.closeButton}
        onClick={() => setIsCollapsed(true)}
        aria-label="Hide search UI"
      />

      <div className={style.header}>
        <LogoMark />
        <h1 className={style.title}>City Frames</h1>
      </div>

      <div className={style.panelBody}>
        {!pathObjects && (
          <>
            <form
              className={style.searchForm}
              onSubmit={(e) => e.preventDefault()}
            >
              <div className={style.searchWrapper}>
                <input
                  type="text"
                  className={style.searchInput}
                  placeholder="enter city name..."
                  value={inputValue}
                  onChange={handleOnChange}
                />
                {isCityFetching && (
                  <div className={style.inputLoader}>
                    <div className={style.spinnerSmall} />
                  </div>
                )}
              </div>
            </form>

            {isRoadError && (
              <div className={style.errorMessage}>
                {isRoadErrorInfo.message}
              </div>
            )}

            <div className={style.resultsList}>
              {!isRoadFetching && inputValue.length > 0 && (
                <CityHits
                  cityData={cityData}
                  handleCitySelect={handleCitySelect}
                />
              )}
            </div>
          </>
        )}

        {pathObjects && (
          <>
            <div className={style.section}>
              <div className={style.sectionHeaderRow}>
                <span className={style.sectionLabel}>City</span>
                <button className={style.linkButton} onClick={handleChangeCity}>
                  <ResetGlyph /> Change
                </button>
              </div>
              <div className={style.cityName}>
                <span className={style.cityName}>
                  {queryCity?.name || queryCity?.display_name}
                </span>
              </div>
            </div>

            <div className={style.toggleRow}>
              <span className={style.toggleRowLabel}>Show country name</span>
              <Toggle
                labelVisibility={labelSettings.showCountryName.enabled}
                onChange={() =>
                  updateLabelSettings("showCountryName", {
                    enabled: !labelSettings.showCountryName.enabled
                  })
                }
              />
            </div>

            <div className={style.fieldBlock}>
              <div className={style.fieldHeaderRow}>
                <span className={style.sectionLabel}>Tagline</span>
                <div className={style.fieldActions}>
                  <button
                    className={style.resetIcon}
                    onClick={() =>
                      updateLabelSettings("tagline", {
                        enabled: true,
                        text: "A city of seven hills"
                      })
                    }
                    aria-label="Reset tagline"
                  >
                    <ResetGlyph />
                  </button>
                  <Toggle
                    labelVisibility={labelSettings.tagline.enabled}
                    onChange={() =>
                      updateLabelSettings("tagline", {
                        enabled: !labelSettings.tagline.enabled
                      })
                    }
                  />
                </div>
              </div>
              <input
                className={style.textField}
                value={labelSettings.tagline.text}
                disabled={!labelSettings.tagline.enabled}
                onChange={(e) =>
                  updateLabelSettings("tagline", { text: e.target.value })
                }
              />
            </div>

            <div className={style.fieldBlock}>
              <div className={style.fieldHeaderRow}>
                <span className={style.sectionLabel}>Footnote</span>
                <div className={style.fieldActions}>
                  <button
                    className={style.resetIcon}
                    onClick={() =>
                      updateLabelSettings("footnote", {
                        enabled: true,
                        text: formatLatLon(queryCity.lat, queryCity.lon, 4)
                      })
                    }
                    aria-label="Reset footnote"
                  >
                    <ResetGlyph />
                  </button>
                  <Toggle
                    labelVisibility={labelSettings.footnote.enabled}
                    onChange={() =>
                      updateLabelSettings("footnote", {
                        enabled: !labelSettings.footnote.enabled
                      })
                    }
                  />
                </div>
              </div>
              <input
                className={style.textField}
                value={labelSettings.footnote.text}
                disabled={!labelSettings.footnote.enabled}
                onChange={(e) =>
                  updateLabelSettings("footnote", { text: e.target.value })
                }
              />
            </div>

            <div className={style.section}>
              <span className={style.sectionLabel}>Style</span>
              <div className={style.styleGrid}>
                {STYLE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    className={`${style.styleOption} ${
                      selectedStyle === option ? style.selected : ""
                    }`}
                    onClick={() => setSelectedStyle(option)}
                  >
                    <div
                      className={`${style.styleIcon} ${
                        option === "classic" ? style.styleIconClassic : ""
                      } ${option === "vintage" ? style.styleIconVintage : ""} ${
                        option === "minimal" ? style.styleIconMinimal : ""
                      }`}
                    />
                    <span className={style.styleName}>
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className={style.section}>
              <div className={style.sectionHeaderRow}>
                <span className={style.sectionLabel}>Theme</span>
              </div>
              <div className={style.themeSwatches}>
                {THEMES.map((theme, i) => (
                  <button
                    type="button"
                    key={theme.id}
                    className={style.themeSwatch}
                    onClick={() => onThemeChange(i)}
                    aria-pressed={selectedTheme === i}
                  >
                    <span className={style.themeSwatchIcon}>
                      <svg
                        className={style.themeSwatchPreview}
                        viewBox="0 0 64 64"
                        aria-hidden="true"
                        style={{ backgroundColor: theme.colors.canvas }}
                        fill="none"
                        strokeLinecap="round"
                      >
                        <path
                          d="M32 0v64M0 32h64"
                          stroke={theme.colors.local}
                          strokeWidth="1.5"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="22"
                          stroke={theme.colors.arterial}
                          strokeWidth="2.6"
                        />
                        <path
                          d="M-5 53l74-41"
                          stroke={theme.colors.express}
                          strokeWidth="3.5"
                        />
                      </svg>
                    </span>
                    <span className={style.themeName}>{theme.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={style.section}>
              <div className={style.sectionHeaderRow}>
                <span className={style.sectionLabel}>Layers</span>
                <button
                  type="button"
                  className={style.resetIcon}
                  aria-label="Reset layers"
                  onClick={onResetLayers}
                >
                  <ResetGlyph />
                </button>
              </div>

              <LayerControls
                visibleLayers={visibleLayers}
                setVisibleLayers={setVisibleLayers}
                layerColors={layerColors}
                setLayerColors={setLayerColors}
                themeColors={theme.colors}
                themeSwatchBackground={themeSwatchBackground(theme)}
              />
            </div>

            <div className={style.frameControls}>
              <div className={style.toggleRow}>
                <span className={style.toggleRowLabel}>Show frame</span>
                <Toggle
                  labelVisibility={showFrame}
                  onChange={() => setShowFrame((prev) => !prev)}
                />
              </div>

              {showFrame && (
                <select
                  className={style.draftSelect}
                  value={frameOrientation}
                  onChange={(e) => setFrameOrientation(e.target.value)}
                >
                  <option value="portrait">Portrait (50×70)</option>
                  <option value="landscape">Landscape (70×50)</option>
                  <option value="square">Square (70×70)</option>
                </select>
              )}
            </div>

            <button
              type="button"
              className={style.buttonSecondary}
              onClick={onExport}
            >
              ↓ Download map
            </button>

            <hr className={style.statsDivider} />

            <div className={style.statsBlock}>
              <div className={style.statRow}>
                <span className={style.statLabel}>Roads loaded</span>
                <span className={style.statValue}>
                  {processedData?.roads.length.toLocaleString()}
                </span>
              </div>
              {renderDurationRef.current !== null && (
                <div className={style.statRow}>
                  <span className={style.statLabel}>Render time</span>
                  <span className={style.statValue}>
                    {renderDurationRef.current} ms
                  </span>
                </div>
              )}
              <div className={style.statRow}>
                <span className={style.statLabel}>Network</span>
                <span className={style.statValue}>
                  {fetchDurationRef.current} ms
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {pathObjects && (
        <div className={style.footer}>
          <button className={style.addToCart} onClick={() => {}}>
            <span>Add to cart</span>
            <span className={style.cartPrice}>— from €39</span>
          </button>
        </div>
      )}
    </div>
  );
}
