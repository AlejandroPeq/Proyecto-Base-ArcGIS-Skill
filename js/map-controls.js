const STATES = {
  expanded: { icon: "chevrons-down", label: "Contraer controles" },
  collapsed: { icon: "chevrons-up", label: "Mostrar controles" }
};

// El estado es común a las dos vistas. CSS oculta el grupo según data-map-controls.
export function initMapControls() {
  const shell = document.querySelector("calcite-shell");
  const toggles = document.querySelectorAll(".map-controls__toggle");

  const setState = (state) => {
    shell.dataset.mapControls = state;
    for (const toggle of toggles) {
      toggle.iconStart = STATES[state].icon;
      toggle.label = STATES[state].label;
      toggle.title = STATES[state].label;
    }
  };

  for (const toggle of toggles) {
    toggle.addEventListener("click", () => {
      setState(shell.dataset.mapControls === "expanded" ? "collapsed" : "expanded");
    });
  }

  setState("expanded");
}
