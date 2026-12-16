import { addTooltip } from "./tooltip.js";

const LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const LINK_PROTOCOLS = ["http:", "https:", "mailto:"];

function createLink(text, href) {
  if (!URL.canParse(href) || !LINK_PROTOCOLS.includes(new URL(href).protocol)) {
    throw new Error(`El enlace «${text}» de la sección info de config.json no es válido: ${href}.`);
  }

  const link = document.createElement("calcite-link");
  link.textContent = text;
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

// Convierte [texto](url) en enlaces. El resto se inserta como texto, sin interpretar HTML.
function createParagraph(text) {
  const paragraph = document.createElement("p");
  let position = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    paragraph.append(text.slice(position, match.index), createLink(match[1], match[2]));
    position = match.index + match[0].length;
  }
  paragraph.append(text.slice(position));
  return paragraph;
}

function createSection({ title, text }) {
  if (!title || !text) {
    throw new Error("Cada elemento de info.sections de config.json necesita title y text.");
  }

  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = title;
  section.append(heading, createParagraph(text));
  return section;
}

// Sin secciones en config.json, la acción permanece oculta.
export function initInfo(info) {
  if (!info?.sections?.length) {
    return;
  }

  const dialog = document.getElementById("info-dialog");
  const action = document.getElementById("info-action");

  document.getElementById("info-content").append(...info.sections.map(createSection));
  if (info.title) {
    dialog.heading = info.title;
    action.text = info.title;
  }

  action.addEventListener("click", () => {
    dialog.open = true;
  });
  document.getElementById("info-accept").addEventListener("click", () => {
    dialog.open = false;
  });

  action.hidden = false;
  addTooltip(action);
}
