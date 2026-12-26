// Low / Middle / High / All octave picker, used by Note Rush and the Fingering Chart.
// Each tab remembers its own choice.
window.SaxOctaves = (() => {
  // Scientific octaves of the written pitch: C5 = midi 72, C6 = midi 84.
  const RANGES = [
    { id: "low", label: "Low", has: m => m < 72 },
    { id: "mid", label: "Middle", has: m => m >= 72 && m < 84 },
    { id: "high", label: "High", has: m => m >= 84 },
    { id: "all", label: "All", has: () => true }
  ];
  const find = id => RANGES.find(r => r.id === id) || RANGES[RANGES.length - 1];

  // Builds the buttons inside `box`. Returns { filter(notes), refresh() }.
  function create(box, storeKey, onChange) {
    let current = find(localStorage.getItem(storeKey)).id;

    function refresh() {
      const notes = SaxInstrument.get().chromatic; // the ranges shown depend on the instrument
      box.innerHTML = "";
      for (const r of RANGES) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = r.label;
        b.classList.toggle("sel", r.id === current);
        b.setAttribute("aria-pressed", r.id === current);
        const inRange = notes.filter(n => r.has(n.midi));
        if (inRange.length) {
          const span = document.createElement("small");
          span.textContent = inRange[0].name + "–" + inRange[inRange.length - 1].name;
          b.appendChild(span);
        }
        b.addEventListener("click", () => {
          b.blur(); // keep Space / Enter for the tab's own shortcuts
          if (r.id === current) return;
          current = r.id;
          localStorage.setItem(storeKey, current);
          refresh();
          onChange();
        });
        box.appendChild(b);
      }
    }

    refresh();
    return { filter: notes => notes.filter(n => find(current).has(n.midi)), refresh };
  }

  return { create };
})();
