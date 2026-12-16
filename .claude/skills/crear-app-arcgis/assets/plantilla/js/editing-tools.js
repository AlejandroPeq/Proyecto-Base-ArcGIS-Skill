import { watchComponent } from "./arcgis.js";
import { findPasteTargets, getFeatures, getSelection, pasteFeatures, saveGeometry } from "./editing.js";
import { addTooltip } from "./tooltip.js";

// Herramientas que combinan la entidad con una forma dibujada.
const SHAPE_TOOLS = {
  reshape: {
    module: "@arcgis/core/geometry/operators/reshapeOperator.js",
    execute: "reshapeExecute",
    getDrawingType: () => "polyline",
    message: "Dibuja una línea que cruce la entidad al menos dos veces. Haz doble clic para terminar."
  },
  append: {
    module: "@arcgis/core/geometry/operators/unionOperator.js",
    execute: "unionExecute",
    getDrawingType: ({ geometryType }) => geometryType,
    message: "Dibuja la parte que quieres añadir. Haz doble clic para terminar."
  },
  subtract: {
    module: "@arcgis/core/geometry/operators/differenceOperator.js",
    execute: "differenceExecute",
    getDrawingType: () => "polygon",
    message: "Dibuja un polígono sobre la parte que quieres quitar. Haz doble clic para terminar."
  }
};

const byId = (id) => document.getElementById(id);

function getAvailableTools({ selection, clipboard, busy }) {
  if (busy) {
    return [];
  }
  const tools = clipboard ? ["paste"] : [];
  if (!selection) {
    return tools;
  }

  tools.push("copy");
  const { layer, ids } = selection;
  const { operations, editing } = layer.effectiveCapabilities ?? {};
  const isShape = ["polyline", "polygon"].includes(layer.geometryType);
  if (!isShape || !layer.effectiveEditingEnabled || !operations?.supportsUpdate || !editing?.supportsGeometryUpdate) {
    return tools;
  }

  if (ids.length === 1) {
    tools.push(...Object.keys(SHAPE_TOOLS), ...(operations.supportsAdd ? ["split"] : []));
  } else if (operations.supportsDelete) {
    tools.push("merge");
  }
  return tools;
}

function showMessage(text = "", { kind = "brand", canSave = false, canCancel = false } = {}) {
  const notice = byId("editing-message");
  notice.kind = kind;
  notice.hidden = !text;
  notice.open = Boolean(text);
  byId("editing-message-text").textContent = text;
  byId("editing-save").hidden = !canSave;
  byId("editing-cancel").hidden = !canCancel;
}

// Completa arcgis-editor con una barra que reúne sus herramientas avanzadas y las que no incluye.
export async function initEditingTools(views) {
  // js/panels.js retira el panel si no hay capas editables.
  if (!byId("editor-panel")) {
    return { setActiveView: () => {} };
  }

  const [SketchViewModel, GraphicsLayer] = await $arcgis.import([
    "@arcgis/core/widgets/Sketch/SketchViewModel.js",
    "@arcgis/core/layers/GraphicsLayer.js"
  ]);

  const actions = document.querySelectorAll("#editing-tools [data-tool]");
  const dialog = byId("paste-dialog");
  let activeView;
  let clipboard = null;
  let task = null;

  const getEditor = () => document.querySelector(`#editor-panel > arcgis-editor[data-view="${activeView}"]`);
  const getView = () => views[activeView].view;

  const update = () => {
    const editor = getEditor();
    if (!editor) {
      return;
    }
    const tools = getAvailableTools({
      selection: getSelection(getView()),
      clipboard,
      busy: Boolean(task || editor.activeWorkflow)
    });
    // El editor no se puede usar mientras se dibuja con otra herramienta.
    editor.inert = Boolean(task);
    for (const action of actions) {
      action.disabled = !tools.includes(action.dataset.tool);
      action.active = task?.tool === action.dataset.tool;
    }
  };

  const endTask = () => {
    const finished = task;
    task = null;
    finished?.sketch.destroy();
    finished?.drawing.destroy();
    showMessage();
    update();
  };

  const run = async (operation) => {
    try {
      await operation();
    } catch (error) {
      console.error(error);
      endTask();
      showMessage(error.message, { kind: "danger" });
    }
  };

  const copy = async () => {
    const selection = getSelection(getView());
    clipboard = { layer: selection.layer, features: await getFeatures(getView(), selection) };
    showMessage(`Entidades copiadas: ${clipboard.features.length}.`);
    update();
  };

  const openPasteDialog = () => {
    const targets = findPasteTargets(getView(), clipboard.layer);
    if (!targets.length) {
      showMessage("No hay ninguna capa editable con el mismo tipo de geometría.", { kind: "warning" });
      return;
    }
    byId("paste-target").replaceChildren(
      ...targets.map((layer) =>
        Object.assign(document.createElement("calcite-option"), {
          value: layer.uid,
          label: layer.title,
          selected: layer === clipboard.layer
        })
      )
    );
    dialog.description = `Entidades copiadas: ${clipboard.features.length}`;
    dialog.open = true;
  };

  const paste = async () => {
    const view = getView();
    const target = findPasteTargets(view, clipboard.layer).find(({ uid }) => uid === byId("paste-target").value);
    dialog.open = false;
    const ids = await pasteFeatures(target, clipboard, byId("paste-attributes").checked);
    view.selectionManager.clear();
    view.selectionManager.replace(target, ids);
    showMessage(`Entidades pegadas en ${target.title}: ${ids.length}. Están seleccionadas: pulsa Editar para moverlas.`, {
      kind: "success"
    });
  };

  const split = async () => {
    const [feature] = await getFeatures(getView(), getSelection(getView()));
    await getEditor().startSplitFeatureWorkflow(feature, {});
  };

  const merge = async () => {
    const features = await getFeatures(getView(), getSelection(getView()));
    await getEditor().startMergeFeaturesWorkflow(features, {});
  };

  // Muestra el resultado en una capa temporal. Solo se guarda si el usuario lo confirma.
  const previewShape = (current, drawn, execute) => {
    const { geometry } = current.feature;
    const result = execute(geometry, drawn.geometry);
    if (!result || result.type !== geometry.type) {
      endTask();
      showMessage("El dibujo no cambia la entidad. Comprueba que la cruza.", { kind: "warning" });
      return;
    }
    current.geometry = result;
    drawn.symbol = result.type === "polygon" ? current.sketch.polygonSymbol : current.sketch.polylineSymbol;
    drawn.geometry = result;
    showMessage("Revisa el resultado en el mapa antes de guardarlo.", { canSave: true, canCancel: true });
  };

  const changeShape = async (tool) => {
    const { module, execute, getDrawingType, message } = SHAPE_TOOLS[tool];
    const view = getView();
    const selection = getSelection(view);

    const drawing = new GraphicsLayer({ listMode: "hide" });
    const sketch = new SketchViewModel({ view, layer: drawing, updateOnGraphicClick: false });
    const current = { tool, sketch, drawing, layer: selection.layer };
    view.map.add(drawing);
    task = current;
    update();

    const [operator, [feature]] = await Promise.all([$arcgis.import(module), getFeatures(view, selection)]);
    if (task !== current) {
      return;
    }
    current.feature = feature;
    sketch.on("create", ({ state, graphic }) => {
      if (task !== current) {
        return;
      }
      if (state === "complete") {
        previewShape(current, graphic, operator[execute]);
      } else if (state === "cancel") {
        endTask();
      }
    });
    showMessage(message, { canCancel: true });
    await sketch.create(getDrawingType(selection.layer));
  };

  const saveShape = async () => {
    const { layer, feature, geometry } = task;
    showMessage("Guardando…");
    await saveGeometry(layer, feature, geometry);
    endTask();
    showMessage("Cambios guardados.", { kind: "success" });
  };

  const commands = { copy, paste: openPasteDialog, split, merge };
  for (const action of actions) {
    const { tool } = action.dataset;
    action.addEventListener("click", () => {
      showMessage();
      run(commands[tool] ?? (() => changeShape(tool)));
    });
    addTooltip(action);
  }
  byId("editing-save").addEventListener("click", () => run(saveShape));
  byId("editing-cancel").addEventListener("click", endTask);
  byId("paste-accept").addEventListener("click", () => run(paste));
  byId("paste-cancel").addEventListener("click", () => {
    dialog.open = false;
  });

  for (const editor of document.querySelectorAll("#editor-panel > arcgis-editor")) {
    const view = views[editor.dataset.view]?.view;
    if (view) {
      await view.selectionManager.syncSources();
      watchComponent(editor, () => [view.selectionManager.selections, editor.activeWorkflow], update);
    }
  }

  return {
    setActiveView: (viewName) => {
      endTask();
      activeView = viewName;
      clipboard = null;
      update();
    }
  };
}
