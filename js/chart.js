// Tab 2: Fingering chart — hover/click a note on the staff to see its fingering.
window.SaxChart = (() => {
  const T = SaxTheory, ST = SaxStaff, A = SaxAudio, F = SaxFingering;
  const Y_E4 = 200, FIRST_X = 140, DX = 36;
  let svg, staff, active = false;
  let pool = [], hits = [], selected = -1, naturalsOnly = false, octaves;
  let variant = 0, shownMidi = null, held = false; // held: a clicked note ignores hover

  const $ = id => document.getElementById(id);

  function rebuild() {
    const inst = SaxInstrument.get();
    pool = octaves.filter(naturalsOnly ? inst.naturals : inst.chromatic);
    const width = FIRST_X + pool.length * DX + 20;
    svg.setAttribute("viewBox", `0 0 ${width} 300`);
    svg.style.width = width + "px";
    svg.innerHTML = "";
    staff = ST.create(svg, { yE4: Y_E4, left: 16, right: width - 12 });
    staff.drawLines();
    hits = pool.map((n, i) => {
      const x = FIRST_X + i * DX;
      const g = staff.drawNote(n, x, { dur: "w" });
      // generous invisible hit area for hover/click
      const hit = ST.el("rect", {
        x: x - DX / 2, y: 0, width: DX, height: 300,
        fill: "transparent", style: "cursor:pointer"
      }, g);
      hit.addEventListener("mouseenter", () => { if (!held) select(i, false); });
      hit.addEventListener("click", () => { held = true; select(i, true); });
      if (F.variants(n.midi).length) { // marks notes that have another fingering
        ST.el("circle", { cx: x, cy: 286, r: 4, fill: "var(--alt)" }, svg);
      }
      return g;
    });
    select(Math.min(Math.max(selected, 0), pool.length - 1), false);
  }

  function select(i, play) {
    if (i < 0 || i >= pool.length) return;
    if (selected >= 0 && hits[selected]) ST.setColor(hits[selected], "var(--ink)");
    selected = i;
    const note = pool[i];
    ST.setColor(hits[i], "var(--accent)");
    $("fc-name").textContent = note.name;
    if (note.midi !== shownMidi) { shownMidi = note.midi; variant = 0; }
    showFingering(note.midi);
    // keep the hovered note in view when navigating by keyboard
    if (play) {
      A.playNote(note.midi, { dur: 0.6, vel: 0.55 });
      hits[i].querySelector(".head").closest("g").scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }

  // Rebuild, staying on the same note if it is still shown (otherwise the first one).
  function rebuildKeeping() {
    const midi = pool[selected] ? pool[selected].midi : null;
    const inst = SaxInstrument.get();
    const next = octaves.filter(naturalsOnly ? inst.naturals : inst.chromatic);
    selected = Math.max(next.findIndex(n => n.midi >= midi), 0);
    rebuild();
  }

  // The diagram, its description and the alternate-fingering buttons.
  function showFingering(midi) {
    const list = F.variants(midi);
    const chosen = list[variant];
    const box = $("fc-variants");
    box.innerHTML = "";
    list.forEach((v, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = v.label;
      b.classList.toggle("sel", i === variant);
      b.setAttribute("aria-pressed", i === variant);
      b.addEventListener("click", () => { variant = i; showFingering(midi); });
      box.appendChild(b);
    });
    F.render($("fc-diagram"), midi, variant ? chosen : undefined);
    $("fc-desc").textContent = F.describe(midi, chosen);
    const text = chosen ? chosen.when : F.alt(midi);
    $("fc-alt").textContent = text;
    $("fc-alt").style.display = text ? "" : "none";
    $("fc-diff").style.display = variant ? "" : "none";
  }

  function onKeyDown(ev) {
    if (!active || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === "ArrowRight") { select(selected + 1, true); ev.preventDefault(); }
    else if (ev.key === "ArrowLeft") { select(selected - 1, true); ev.preventDefault(); }
    else if (ev.key === " ") { select(selected, true); ev.preventDefault(); }
    else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      const count = pool[selected] ? F.variants(pool[selected].midi).length : 0;
      if (!count) return; // nothing to cycle: let the page scroll
      variant = (variant + (ev.key === "ArrowDown" ? 1 : count - 1)) % count;
      showFingering(pool[selected].midi);
      ev.preventDefault();
    }
  }

  function init() {
    svg = $("fc-staff");
    $("fc-toggle").addEventListener("change", ev => {
      naturalsOnly = ev.target.checked;
      rebuildKeeping();
    });
    $("fc-play").addEventListener("click", () => select(selected, true));
    // leaving the staff releases a clicked note, so hovering previews again
    $("fc-scroll").addEventListener("mouseleave", () => { held = false; });
    document.addEventListener("keydown", onKeyDown);
    octaves = SaxOctaves.create($("fc-octaves"), "saxtrainer.octave.chart", rebuildKeeping);
    SaxInstrument.onChange(() => { octaves.refresh(); selected = 2; rebuild(); });
    selected = 2; // C4 area to start
    rebuild();
  }

  return { init, activate() { active = true; }, deactivate() { active = false; } };
})();
