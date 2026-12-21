import { useId, useState } from "react";

import { ColorPicker } from "components/ColorPicker";
import { LAYER_GROUP_LABELS, LAYERS } from "constants/layerConfigs";

import style from "./LayerControls.module.scss";

import type {
  LayerAccordionProps,
  LayerControlsProps,
  LayerGroup
} from "../types/globals.types";
import type { LayerDef } from "../types/label.types";

const layerGroups = new Map<string, LayerGroup>();

for (const layer of LAYERS as readonly LayerDef[]) {
  const key = layer.group ? `group-${layer.group}` : `layer-${layer.key}`;
  const group = layerGroups.get(key);

  if (group) {
    group.layers.push(layer);
  } else {
    const label = layer.group
      ? (LAYER_GROUP_LABELS[layer.group] ?? layer.group)
      : layer.label;
    layerGroups.set(key, { label, layers: [layer] });
  }
}

function LayerAccordion({
  label,
  checked,
  mixed,
  color,
  swatchBackground,
  onVisibilityChange,
  onColorChange,
  children
}: LayerAccordionProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  return (
    <div>
      <div className={style.row}>
        <input
          type="checkbox"
          className={style.groupCheckbox}
          aria-label={`Toggle visibility for ${label}`}
          checked={checked}
          ref={(input) => {
            if (input) input.indeterminate = mixed;
          }}
          onChange={(event) => onVisibilityChange(event.currentTarget.checked)}
        />
        <button
          type="button"
          className={style.disclosure}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((current) => !current)}
        >
          {label}
          <span className={style.chevron} aria-hidden="true" />
        </button>
        <ColorPicker
          value={color}
          swatchBackground={swatchBackground}
          mixedColors={color === undefined && swatchBackground === undefined}
          label={
            color === undefined
              ? `Pick ${label} group color (mixed colors)`
              : `Pick ${label} group color`
          }
          onChange={onColorChange}
        />
      </div>
      <div id={panelId} className={style.children} hidden={!expanded}>
        {expanded && children}
      </div>
    </div>
  );
}

export function LayerControls({
  visibleLayers,
  layerColors,
  setVisibleLayers,
  setLayerColors,
  themeColors,
  themeSwatchBackground
}: LayerControlsProps) {
  const setColors = (layers: readonly LayerDef[], color: string) => {
    setLayerColors((current) => ({
      ...current,
      ...Object.fromEntries(layers.map(({ key }) => [key, color]))
    }));
  };

  const setVisibility = (layers: readonly LayerDef[], visible: boolean) => {
    setVisibleLayers((current) => ({
      ...current,
      ...Object.fromEntries(layers.map(({ key }) => [key, visible]))
    }));
  };

  const renderLayer = (layer: LayerDef) => (
    <div key={layer.key} className={style.row}>
      <label className={style.rowLabel}>
        <input
          type="checkbox"
          checked={!!visibleLayers[layer.key]}
          onChange={(event) =>
            setVisibility([layer], event.currentTarget.checked)
          }
        />
        {layer.label}
      </label>
      <ColorPicker
        value={layerColors[layer.key]}
        label={`Pick ${layer.label} color`}
        onChange={(color) => setColors([layer], color)}
      />
    </div>
  );

  return (
    <div>
      {Array.from(layerGroups, ([key, { label, layers }]) => {
        if (layers.length === 1) return renderLayer(layers[0]);

        const allVisible = layers.every(({ key }) => visibleLayers[key]);
        const anyVisible = layers.some(({ key }) => visibleLayers[key]);
        const firstColor = layerColors[layers[0].key];
        const uniformColor = layers.every(
          ({ key }) => layerColors[key] === firstColor
        );
        const matchesTheme = layers.every(
          ({ key }) => layerColors[key] === themeColors[key]
        );

        return (
          <LayerAccordion
            key={key}
            label={label}
            checked={allVisible}
            mixed={anyVisible && !allVisible}
            color={uniformColor ? firstColor : undefined}
            swatchBackground={
              !uniformColor && matchesTheme ? themeSwatchBackground : undefined
            }
            onVisibilityChange={(visible) => setVisibility(layers, visible)}
            onColorChange={(color) => setColors(layers, color)}
          >
            {layers.map(renderLayer)}
          </LayerAccordion>
        );
      })}
      <div className={style.row}>
        <span className={style.canvasLabel}>Canvas</span>
        <ColorPicker
          value={layerColors.canvas}
          label="Pick Canvas color"
          onChange={(color) =>
            setLayerColors((current) => ({ ...current, canvas: color }))
          }
        />
      </div>
    </div>
  );
}
