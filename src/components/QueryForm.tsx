import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import fallbackImg from "assets/fallback.png";
import placeholderImg from "assets/placeholder.webp";
import { MapViewport } from "components/MapViewport";
import { LAYERS, STYLE_OPTIONS, THEMES } from "constants/layerConfigs";
import { BLURRED_PLACEHOLDER } from "constants/staticConstants";
import { createMapSVG } from "helpers/exportToSVG";
import { formatLatLon } from "helpers/mathHelpers";
import { fetchCitySuggestions } from "helpers/nominatimService";
import { usePrecalculatePaths } from "hooks/data/usePrecalculatePaths";
import { useRoadsData } from "hooks/data/useRoadsData";
import { useBackgroundImage } from "hooks/ui/useBackgroundImage";
import { useCameraControls } from "hooks/ui/useCameraControls";
import { useDrawLogic } from "hooks/ui/useDrawLogic";

import { LocationPinControls } from "./LocationPinControls";
import { MapControls } from "./MapControls";
import { MapPreview } from "./MapPreview";
import { OverpassHealthPanel } from "./OverpassHealthPanel";

import style from "./App.module.scss";

import type { CanvasCoords, CityData, Position } from "../types/globals.types";
import type { LabelSettings, LayerDef, LayerList } from "../types/label.types";
import type { CityLabelStyle, FrameStyle } from "constants/layerConfigs";
import type { MapSVG } from "helpers/exportToSVG";

const createDefaultLayerVisibility = (): LayerList => ({
  ...Object.fromEntries(
    LAYERS.map(({ key, defaultVisible }: LayerDef) => [
      key,
      defaultVisible ?? true
    ])
  ),
  canvas: true
});

export default function App() {
  // -- UI State --
  const [inputValue, setInputValue] = useState<string>("");
  const [inputQuery, setInputQuery] = useState<string>("");
  const [cityLabelStyle, setCityLabelStyle] = useState<CityLabelStyle>("fade");
  const [labelSettings, setLabelSettings] = useState<LabelSettings>({
    showCountryName: {
      enabled: true
    },
    tagline: {
      enabled: true,
      text: "A city of seven hills"
    },
    footnote: {
      enabled: true,
      text: "51.5072° N, 0.1276° W"
    }
  });
  const [selectedStyle, setSelectedStyle] = useState<FrameStyle>(
    STYLE_OPTIONS[0]
  );

  // Dev note -> test if this is needed/enhancement or relic
  // cityHit: "",
  // countryHit: ""
  const [queryCity, setQueryCity] = useState<CityData | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [bgImageLoaded, setBgImageLoaded] = useState<boolean>(false);
  const [bgImageError] = useState<boolean>(false);
  const [showFrame, setShowFrame] = useState<boolean>(true);
  const [frameOrientation, setFrameOrientation] = useState<string>("portrait");
  const [mapPreview, setMapPreview] = useState<MapSVG | null>(null);
  const [pinPosition, setPinPosition] = useState<Position | null>(null);
  const [pinColorOverride, setPinColorOverride] = useState<string | null>(null);
  const [isPlacingPin, setIsPlacingPin] = useState(false);
  // -- Data State --
  const [pathObjects, setPathObjects] = useState<Record<string, Path2D> | null>(
    null
  ); // The cached Path2D objects
  const [visibleLayers, setVisibleLayers] = useState(
    createDefaultLayerVisibility
  );
  // -- Performance Data --
  const fetchDurationRef = useRef<number | null>(null);
  const renderDurationRef = useRef<number | null>(null);
  // -- Camera & Interaction --
  const transformRef = useRef<CanvasCoords>({
    x: 0,
    y: 0,
    scale: 1
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSurfaceRef = useRef<HTMLDivElement | null>(null);
  const frameMatRef = useRef<HTMLDivElement | null>(null);
  const cityLabelRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapViewportRef = useRef<HTMLDivElement | null>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);
  const queryClient = useQueryClient();
  const [selectedTheme, setSelectedTheme] = useState(0);
  const pinColor = pinColorOverride ?? "#e63946";
  const locationPin = useMemo(
    () => pinPosition && { position: pinPosition, color: pinColor },
    [pinPosition, pinColor]
  );
  const [layerColors, setLayerColors] = useState<Record<string, string>>(
    () => ({ ...THEMES[0].colors })
  );

  const applyTheme = (index: number) => {
    setSelectedTheme(index);
    setLayerColors({ ...THEMES[index].colors });
  };

  const resetLayers = () => {
    setVisibleLayers(createDefaultLayerVisibility());
    applyTheme(selectedTheme);
  };

  // MARK: Helper for Labels

  const updateLabelSettings = (
    field: keyof LabelSettings,
    patch: { enabled?: boolean; text?: string }
  ) => {
    setLabelSettings((prev) => ({
      ...prev,
      [field]: { ...prev[field], ...patch }
    }));
  };

  // MARK: Load background image on mount
  useBackgroundImage(bgImageRef, setBgImageLoaded, placeholderImg, fallbackImg);

  const getBackgroundImageSource = () => {
    if (bgImageError) return "none";

    const canvas = document.createElement("canvas");
    const webpSupported =
      canvas.toDataURL("image/webp").indexOf("image/webp") === 5;

    return webpSupported ? placeholderImg : fallbackImg;
  };

  // MARK: get roads data - custom roads hook
  const {
    data: processedData,
    isError: isRoadError,
    isFetching: isRoadFetching,
    error: isRoadErrorInfo,
    refetch: refetchRoads
  } = useRoadsData(queryCity, fetchDurationRef);

  // MARK: Draw/Render Logic
  const drawScene = useDrawLogic(
    canvasRef,
    canvasSurfaceRef,
    pathObjects as Record<string, Path2D> | null,
    transformRef as React.RefObject<CanvasCoords>,
    visibleLayers as Record<string, boolean>,
    layerColors,
    THEMES[selectedTheme],
    locationPin
  );

  const { redrawOnResize } = drawScene;
  useLayoutEffect(() => {
    redrawOnResize();
  }, [showFrame, frameOrientation, selectedStyle, isCollapsed, redrawOnResize]);

  const { zoom, setSliderZoom, resetZoom } = useCameraControls(
    canvasRef,
    transformRef,
    drawScene
  );

  usePrecalculatePaths(
    processedData ?? null,
    containerRef as React.RefObject<HTMLDivElement>,
    setPathObjects,
    resetZoom,
    renderDurationRef as React.RefObject<number | null>
  );

  const handleCitySelect = (city: CityData) => {
    if (city === queryCity && isRoadError) {
      void refetchRoads();
      return;
    }

    setPathObjects(null);
    setPinPosition(null);
    setIsPlacingPin(false);
    renderDurationRef.current = null;
    fetchDurationRef.current = null;
    setQueryCity(city);
    updateLabelSettings("footnote", {
      enabled: true,
      text: formatLatLon(city.lat, city.lon, 4)
    });
  };

  const handleOnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const searchText = inputValue.trim();

  useEffect(() => {
    const timer = setTimeout(() => setInputQuery(searchText), 500);
    return () => clearTimeout(timer);
  }, [searchText]);

  //MARK: get city suggestions
  const {
    data: cityData,
    isFetching: isCityFetching,
    error: citySearchError
  } = useQuery({
    queryKey: ["cityQuery", inputQuery],
    queryFn: ({ signal }) => fetchCitySuggestions(inputQuery, signal),
    enabled: inputQuery.length >= 3,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 1000 * 60 * 5
  });

  const handlePreview = () => {
    const map = createMapSVG({
      data: processedData,
      canvas: canvasRef.current,
      frameMat: frameMatRef.current,
      cityLabel: cityLabelRef.current,
      locationPin,
      transform: transformRef.current,
      visibleLayers,
      city: queryCity,
      frameStyle: showFrame ? selectedStyle : undefined,
      frameOrientation,
      layerColors,
      themeColors: THEMES[selectedTheme].colors
    });
    if (map) setMapPreview(map);
  };

  const togglePinPlacement = () => {
    if (!isPlacingPin) {
      canvasRef.current?.scrollIntoView({ block: "center", inline: "nearest" });
    }
    setIsPlacingPin(!isPlacingPin);
  };

  const placePin = (point?: Position) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    const { x, y, scale } = transformRef.current;
    const canvasX = point ? point.x - bounds.left : bounds.width / 2;
    const canvasY = point ? point.y - bounds.top : bounds.height / 2;
    setPinPosition({ x: (canvasX - x) / scale, y: (canvasY - y) / scale });
    setIsPlacingPin(false);
  };

  return (
    <div
      className={`${style.pageContainer} ${pathObjects ? style.mapLayout : ""} ${isCollapsed ? style.controlsCollapsed : ""}`}
      ref={containerRef}
    >
      <div className={style.mapPane}>
        <MapViewport
          canvasRef={canvasRef}
          canvasSurfaceRef={canvasSurfaceRef}
          frameMatRef={frameMatRef}
          cityLabelRef={cityLabelRef}
          mapViewportRef={mapViewportRef}
          isRoadFetching={isRoadFetching}
          queryCity={queryCity}
          onCancelFetch={() => {
            queryClient.cancelQueries({ queryKey: ["roads"] });
            setQueryCity(null);
          }}
          pathObjects={pathObjects}
          showFrame={showFrame}
          frameOrientation={frameOrientation}
          bgImageLoaded={bgImageLoaded}
          bgImageError={bgImageError}
          bgImageSource={getBackgroundImageSource()}
          blurredPlaceholder={BLURRED_PLACEHOLDER}
          layerColors={layerColors}
          labelSettings={labelSettings}
          cityLabelStyle={cityLabelStyle}
          cityLabelColor={THEMES[selectedTheme].colors.express}
          frameStyle={selectedStyle}
          isPlacingPin={isPlacingPin}
          onPlacePin={placePin}
          onCancelPinPlacement={() => setIsPlacingPin(false)}
        />
      </div>

      <div className={style.searchOverlay}>
        <MapControls
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          pathObjects={pathObjects}
          processedData={processedData}
          renderDurationRef={renderDurationRef}
          fetchDurationRef={fetchDurationRef}
          showFrame={showFrame}
          visibleLayers={visibleLayers}
          queryCity={queryCity}
          handleCitySelect={handleCitySelect}
          handleOnChange={handleOnChange}
          inputValue={inputValue}
          isRoadError={isRoadError}
          isRoadErrorInfo={isRoadErrorInfo}
          cityData={searchText === inputQuery ? cityData : undefined}
          citySearchError={searchText === inputQuery ? citySearchError : null}
          onChangeCity={() => {
            setQueryCity(null);
            setPathObjects(null);
            setInputValue("");
            setInputQuery("");
            setPinPosition(null);
            setIsPlacingPin(false);
          }}
          setFrameOrientation={setFrameOrientation}
          frameOrientation={frameOrientation}
          isCityFetching={searchText === inputQuery && isCityFetching}
          isRoadFetching={isRoadFetching}
          setVisibleLayers={setVisibleLayers}
          setShowFrame={setShowFrame}
          setLayerColors={setLayerColors}
          layerColors={layerColors}
          selectedTheme={selectedTheme}
          onThemeChange={applyTheme}
          zoom={zoom}
          onZoomChange={setSliderZoom}
          locationPinControls={
            <LocationPinControls
              hasPin={!!locationPin}
              isPlacing={isPlacingPin}
              color={pinColor}
              customColor={pinColorOverride !== null}
              onTogglePlacement={togglePinPlacement}
              onRemove={() => {
                setPinPosition(null);
                setIsPlacingPin(false);
              }}
              onColorChange={setPinColorOverride}
            />
          }
          onResetLayers={resetLayers}
          labelSettings={labelSettings}
          cityLabelStyle={cityLabelStyle}
          onCityLabelStyleChange={setCityLabelStyle}
          updateLabelSettings={updateLabelSettings}
          selectedStyle={selectedStyle}
          setSelectedStyle={setSelectedStyle}
          onPreview={handlePreview}
        />
      </div>

      {!pathObjects && <OverpassHealthPanel />}

      {mapPreview && (
        <MapPreview map={mapPreview} onClose={() => setMapPreview(null)} />
      )}
    </div>
  );
}
