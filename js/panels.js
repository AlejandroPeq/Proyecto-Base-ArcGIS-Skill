import { addTooltip } from "./tooltip.js";

function findComponent(panel, viewName) {
  return panel.querySelector(`:scope > [data-view="${viewName}"]`);
}

function removeUnavailableComponents(panel, views) {
  for (const component of panel.querySelectorAll(":scope > [data-view]")) {
    if (!views[component.dataset.view]) {
      component.remove();
    }
  }
}

// Un componente dentro de <template> se crea al abrir su panel, ya conectado a su vista.
function createFromTemplate(template, view) {
  const component = document.importNode(template.content, true).firstElementChild;
  component.dataset.view = template.dataset.view;
  component.referenceElement = view;
  template.replaceWith(component);
}

function removeAction(action, panel) {
  const group = action.parentElement;
  action.remove();
  panel.remove();
  if (!group.childElementCount) {
    group.remove();
  }
}

// Cada acción abre el panel indicado en data-panel. Solo hay un panel abierto por lado.
function initSide(shellPanel, views) {
  const items = [];
  let activeView;

  // Cada componente se conecta a su vista la primera vez que se muestra.
  const connect = ({ panel }) => {
    const component = findComponent(panel, activeView);
    if (!component) {
      return;
    }
    if (component.localName === "template") {
      createFromTemplate(component, views[activeView]);
    } else {
      component.referenceElement ??= views[activeView];
    }
  };

  const select = (selected) => {
    for (const item of items) {
      item.action.active = item === selected;
      item.panel.closed = item !== selected;
    }
    shellPanel.collapsed = !selected;
    if (selected) {
      connect(selected);
    }
  };

  // CSS usa el último lado abierto para decidir cuál se ve si no caben los dos.
  const show = (item) => {
    shellPanel.parentElement.dataset.lastSide = shellPanel.id;
    select(item);
  };

  // Cierre pedido por el usuario. Pasar a otra herramienta no cuenta.
  const close = (item) => {
    select(null);
    item.onClose?.();
  };

  for (const action of shellPanel.querySelectorAll("calcite-action[data-panel]")) {
    const panel = document.getElementById(action.dataset.panel);
    removeUnavailableComponents(panel, views);
    const dependsOnView = !panel.hasAttribute("data-any-view");
    if (dependsOnView && !panel.querySelector(":scope > [data-view]")) {
      removeAction(action, panel);
      continue;
    }

    const item = { action, panel, dependsOnView, blocked: false };
    items.push(item);

    action.addEventListener("click", () => (action.active ? close(item) : show(item)));

    // Los componentes de ArcGIS pueden contener sus propios paneles.
    panel.addEventListener("calcitePanelClose", (event) => {
      if (event.target === panel) {
        close(item);
        action.setFocus();
      }
    });

    addTooltip(action);
  }

  // Desactiva las acciones bloqueadas y las que no tienen componente para la vista visible.
  const update = () => {
    for (const { action, panel, dependsOnView, blocked } of items) {
      action.disabled = blocked || (dependsOnView && !findComponent(panel, activeView));
    }
    const selected = items.find(({ action }) => action.active);
    select(selected?.action.disabled ? null : selected);
  };

  const find = (panelId) => items.find(({ panel }) => panel.id === panelId);

  return {
    setActiveView: (viewName) => {
      activeView = viewName;
      update();
    },
    setBlocked: (panelId, blocked) => {
      const item = find(panelId);
      if (item) {
        item.blocked = blocked;
        update();
      }
    },
    onClose: (panelId, callback) => {
      const item = find(panelId);
      if (item) {
        item.onClose = callback;
      }
    },
    isOpen: (panelId) => Boolean(find(panelId)?.action.active),
    open: (panelId) => {
      const item = find(panelId);
      if (item) {
        show(item);
      }
    }
  };
}

export function initPanels(views) {
  const sides = document.querySelectorAll("#content-panel, #tools-panel");
  const controllers = Array.from(sides, (shellPanel) => initSide(shellPanel, views));
  return {
    setActiveView: (viewName) => controllers.forEach((side) => side.setActiveView(viewName)),
    // Una acción bloqueada no se puede usar y su panel se cierra.
    setBlocked: (panelId, blocked) => controllers.forEach((side) => side.setBlocked(panelId, blocked)),
    onClose: (panelId, callback) => controllers.forEach((side) => side.onClose(panelId, callback)),
    isOpen: (panelId) => controllers.some((side) => side.isOpen(panelId)),
    open: (panelId) => controllers.forEach((side) => side.open(panelId))
  };
}
