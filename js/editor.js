import { hasEditableLayers } from "./arcgis.js";

// Retira el editor de las vistas sin capas editables; si no queda ninguno, panels.js quita la acción.
export async function initEditor(views) {
  const editors = [...document.querySelectorAll("#editor-panel > [data-view]")];
  await Promise.all(
    editors.map(async (editor) => {
      const view = views[editor.dataset.view];
      if (view && !(await hasEditableLayers(view))) {
        editor.remove();
      }
    })
  );
}
