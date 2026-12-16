import { hasEmbeddings } from "./arcgis.js";

// Configura el asistente de IA o lo retira de su panel; sin él, panels.js quita la acción.
export async function initAssistant(map, { oauthAppId }, { entryMessage, suggestedPrompts = [] } = {}) {
  const template = document.getElementById("assistant-template");

  // Sin OAuth, el asistente pediría la contraseña con el formulario del SDK.
  if (!oauthAppId || !map || !(await hasEmbeddings(map))) {
    template.remove();
    return;
  }

  const assistant = template.content.querySelector("arcgis-assistant");
  if (entryMessage) {
    assistant.setAttribute("entry-message", entryMessage);
  }
  assistant.setAttribute("suggested-prompts", JSON.stringify(suggestedPrompts));
}
