// Las herramientas trabajan con entidades de una sola capa.
export function getSelection({ selectionManager }) {
  const selections = selectionManager.selections.filter(({ layer, selection }) => selection?.length && layer.geometryType);
  return selections.length === 1 ? { layer: selections[0].layer, ids: [...selections[0].selection] } : null;
}

export async function getFeatures(view, { layer, ids }) {
  const { features } = await layer.queryFeatures({
    objectIds: ids,
    outFields: ["*"],
    returnGeometry: true,
    returnZ: Boolean(layer.hasZ),
    returnM: Boolean(layer.hasM),
    outSpatialReference: view.spatialReference
  });
  return features;
}

// Capas editables de la vista con el mismo tipo de geometría.
export function findPasteTargets({ map }, source) {
  return map.editableLayers
    .filter(
      ({ geometryType, effectiveCapabilities }) =>
        geometryType === source.geometryType && effectiveCapabilities?.operations.supportsAdd
    )
    .toArray();
}

async function applyEdits(layer, edits) {
  const { addFeatureResults, updateFeatureResults } = await layer.applyEdits(edits);
  const results = [...addFeatureResults, ...updateFeatureResults];
  const failed = results.filter(({ error }) => error);
  if (failed.length) {
    throw new Error(`No se han podido guardar ${failed.length} de ${results.length} entidades: ${failed[0].error.message}`);
  }
  return results.map(({ objectId }) => objectId);
}

// Solo se copian los campos editables que coinciden en nombre y tipo.
function getPastedAttributes(target, source, attributes) {
  const fields = target.fields.filter(
    ({ name, type, editable }) => editable && type !== "global-id" && source.fieldsIndex.get(name)?.type === type
  );
  return Object.fromEntries(fields.map(({ name }) => [name, attributes[source.fieldsIndex.get(name).name]]));
}

export function pasteFeatures(target, { layer: source, features }, withAttributes) {
  const defaults = target.templates?.[0]?.prototype?.attributes ?? {};
  const addFeatures = features.map((feature) => {
    const copy = feature.clone();
    copy.attributes = { ...defaults, ...(withAttributes && getPastedAttributes(target, source, feature.attributes)) };
    return copy;
  });
  return applyEdits(target, { addFeatures });
}

export function saveGeometry(layer, feature, geometry) {
  const { objectIdField } = layer;
  const update = feature.clone();
  update.geometry = geometry;
  update.attributes = { [objectIdField]: feature.attributes[objectIdField] };
  return applyEdits(layer, { updateFeatures: [update] });
}
