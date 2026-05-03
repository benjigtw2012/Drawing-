import React, { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Download, RotateCcw, Save, Trash2, MousePointer2, Columns3, Rows3, Pencil } from "lucide-react";
import "./styles.css";

const PRODUCT_TYPES = [
  { id: "georgian", label: "Georgian Bars", stroke: 7, color: "#ffffff", shadow: "rgba(0,0,0,.25)" },
  { id: "astragal", label: "Astragal Bars", stroke: 11, color: "#ffffff", shadow: "rgba(0,0,0,.35)" },
  { id: "lead", label: "Lead Work", stroke: 5, color: "#4b5563", shadow: "rgba(0,0,0,.15)" }
];

const SNAP = 10;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const snap = (n) => Math.round(n / SNAP) * SNAP;

function App() {
  const [unit, setUnit] = useState({ width: 1000, height: 1200, glazing: "double", ref: "" });
  const [tool, setTool] = useState("select");
  const [product, setProduct] = useState("georgian");
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [isDrawingLead, setIsDrawingLead] = useState(false);
  const [leadPoints, setLeadPoints] = useState([]);
  const [notes, setNotes] = useState("");
  const svgRef = useRef(null);

  const activeProduct = PRODUCT_TYPES.find((x) => x.id === product);
  const selectedItem = items.find((x) => x.id === selectedId);

  const summary = useMemo(() => {
    const verticals = items.filter((x) => x.kind === "vertical").length;
    const horizontals = items.filter((x) => x.kind === "horizontal").length;
    const leadLines = items.filter((x) => x.kind === "leadline").length;
    return { verticals, horizontals, leadLines, panes: (verticals + 1) * (horizontals + 1) };
  }, [items]);

  const pointerToUnit = (event) => {
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * unit.width;
    const y = ((event.clientY - rect.top) / rect.height) * unit.height;
    return { x: clamp(snap(x), 0, unit.width), y: clamp(snap(y), 0, unit.height) };
  };

  const addItem = (kind, data = {}) => {
    const id = crypto.randomUUID();
    const newItem = { id, kind, product, ...data };
    setItems((prev) => [...prev, newItem]);
    setSelectedId(id);
  };

  const onCanvasClick = (event) => {
    const pos = pointerToUnit(event);
    if (tool === "vertical") addItem("vertical", { x: pos.x });
    if (tool === "horizontal") addItem("horizontal", { y: pos.y });
    if (tool === "lead") {
      if (!isDrawingLead) {
        setIsDrawingLead(true);
        setLeadPoints([pos]);
      } else {
        setLeadPoints((prev) => [...prev, pos]);
      }
    }
  };

  const finishLead = () => {
    if (leadPoints.length > 1) addItem("leadline", { points: leadPoints });
    setIsDrawingLead(false);
    setLeadPoints([]);
    setTool("select");
  };

  const deleteSelected = () => {
    setItems((prev) => prev.filter((x) => x.id !== selectedId));
    setSelectedId(null);
  };

  const updateSelected = (patch) => {
    setItems((prev) => prev.map((item) => item.id === selectedId ? { ...item, ...patch } : item));
  };

  const addEqualGrid = (cols, rows) => {
    const newItems = [];
    for (let c = 1; c < cols; c++) newItems.push({ id: crypto.randomUUID(), kind: "vertical", product, x: Math.round((unit.width / cols) * c) });
    for (let r = 1; r < rows; r++) newItems.push({ id: crypto.randomUUID(), kind: "horizontal", product, y: Math.round((unit.height / rows) * r) });
    setItems((prev) => [...prev, ...newItems]);
  };

  const productStyle = (item) => PRODUCT_TYPES.find((x) => x.id === item.product) || activeProduct;

  const exportSvg = () => {
    const svg = svgRef.current.outerHTML;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${unit.ref || "glass-layout"}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveJson = () => {
    const data = JSON.stringify({ unit, items, notes }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${unit.ref || "glass-layout"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>Glass Unit Bar & Lead Layout Designer</h1>
          <p>For Georgian bars, astragal bars and lead work on single or double glazed units.</p>
        </div>
        <div className="top-actions">
          <button className="secondary" onClick={() => { setItems([]); setSelectedId(null); }}>
            <RotateCcw size={18} /> Clear
          </button>
          <button className="secondary" onClick={exportSvg}>
            <Download size={18} /> Export SVG
          </button>
          <button onClick={saveJson}>
            <Save size={18} /> Save JSON
          </button>
        </div>
      </header>

      <main className="layout">
        <aside className="panel">
          <section>
            <h2>1. Unit details</h2>
            <label>Job / item reference</label>
            <input value={unit.ref} placeholder="e.g. Jones - Kitchen Sash" onChange={(e) => setUnit({ ...unit, ref: e.target.value })} />

            <div className="two">
              <div>
                <label>Width mm</label>
                <input type="number" value={unit.width} onChange={(e) => setUnit({ ...unit, width: Number(e.target.value) || 1 })} />
              </div>
              <div>
                <label>Height mm</label>
                <input type="number" value={unit.height} onChange={(e) => setUnit({ ...unit, height: Number(e.target.value) || 1 })} />
              </div>
            </div>

            <label>Glazing type</label>
            <select value={unit.glazing} onChange={(e) => setUnit({ ...unit, glazing: e.target.value })}>
              <option value="single">Single glazed unit</option>
              <option value="double">Double glazed unit</option>
            </select>
          </section>

          <section>
            <h2>2. Work type</h2>
            {PRODUCT_TYPES.map((option) => (
              <button key={option.id} className={product === option.id ? "active full" : "secondary full"} onClick={() => setProduct(option.id)}>
                {option.label}
              </button>
            ))}
          </section>

          <section>
            <h2>3. Draw layout</h2>
            <div className="tool-grid">
              <button className={tool === "select" ? "active" : "secondary"} onClick={() => setTool("select")}><MousePointer2 size={17} /> Select</button>
              <button className={tool === "vertical" ? "active" : "secondary"} onClick={() => setTool("vertical")}><Columns3 size={17} /> Vertical</button>
              <button className={tool === "horizontal" ? "active" : "secondary"} onClick={() => setTool("horizontal")}><Rows3 size={17} /> Horizontal</button>
              <button className={tool === "lead" ? "active" : "secondary"} onClick={() => setTool("lead")}><Pencil size={17} /> Lead</button>
            </div>

            <div className="preset-grid">
              <button className="secondary" onClick={() => addEqualGrid(2, 2)}>2 x 2</button>
              <button className="secondary" onClick={() => addEqualGrid(3, 2)}>3 x 2</button>
              <button className="secondary" onClick={() => addEqualGrid(3, 3)}>3 x 3</button>
            </div>

            {isDrawingLead && <button className="full" onClick={finishLead}>Finish lead line</button>}
            <p className="hint">Tap or click the glass to place bars. Lead work is drawn as connected points.</p>
          </section>
        </aside>

        <section className="preview-card">
          <div className="preview-title">
            <div>
              <h2>Layout preview</h2>
              <p>Scale preview only. Measurements remain in millimetres.</p>
            </div>
            <span>{unit.width} x {unit.height} mm</span>
          </div>

          <div className="glass-wrap">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${unit.width} ${unit.height}`}
              className="glass"
              onClick={onCanvasClick}
            >
              <defs>
                <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#eff6ff" />
                  <stop offset="55%" stopColor="#dbeafe" />
                  <stop offset="100%" stopColor="#f8fafc" />
                </linearGradient>
                <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
                  <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(15,23,42,.08)" strokeWidth="2" />
                </pattern>
              </defs>

              <rect x="0" y="0" width={unit.width} height={unit.height} fill="url(#glass)" />
              <rect x="0" y="0" width={unit.width} height={unit.height} fill="url(#grid)" />
              {unit.glazing === "double" && <rect x="24" y="24" width={unit.width - 48} height={unit.height - 48} fill="none" stroke="rgba(15,23,42,.18)" strokeWidth="8" />}
              <line x1="0" y1="0" x2={unit.width} y2={unit.height} stroke="rgba(255,255,255,.55)" strokeWidth="18" />

              {items.map((item) => {
                const style = productStyle(item);
                const selected = item.id === selectedId;

                if (item.kind === "vertical") {
                  return (
                    <g key={item.id} onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}>
                      <line x1={item.x} y1="0" x2={item.x} y2={unit.height} stroke={style.shadow} strokeWidth={style.stroke + 4} opacity=".35" />
                      <line x1={item.x} y1="0" x2={item.x} y2={unit.height} stroke={style.color} strokeWidth={style.stroke} />
                      {selected && <circle cx={item.x} cy={unit.height / 2} r="22" fill="#2563eb" />}
                    </g>
                  );
                }

                if (item.kind === "horizontal") {
                  return (
                    <g key={item.id} onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}>
                      <line x1="0" y1={item.y} x2={unit.width} y2={item.y} stroke={style.shadow} strokeWidth={style.stroke + 4} opacity=".35" />
                      <line x1="0" y1={item.y} x2={unit.width} y2={item.y} stroke={style.color} strokeWidth={style.stroke} />
                      {selected && <circle cx={unit.width / 2} cy={item.y} r="22" fill="#2563eb" />}
                    </g>
                  );
                }

                return (
                  <polyline
                    key={item.id}
                    points={item.points.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill="none"
                    stroke={style.color}
                    strokeWidth={style.stroke}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                  />
                );
              })}

              {leadPoints.length > 0 && (
                <polyline
                  points={leadPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke="#111827"
                  strokeWidth="5"
                  strokeDasharray="20 10"
                  strokeLinecap="round"
                />
              )}

              <rect x="0" y="0" width={unit.width} height={unit.height} fill="none" stroke="#334155" strokeWidth="18" />
            </svg>
          </div>
        </section>

        <aside className="panel">
          <section>
            <h2>Layout summary</h2>
            <div className="summary">
              <div><span>Glazing</span><strong>{unit.glazing === "double" ? "Double glazed" : "Single glazed"}</strong></div>
              <div><span>Vertical bars</span><strong>{summary.verticals}</strong></div>
              <div><span>Horizontal bars</span><strong>{summary.horizontals}</strong></div>
              <div><span>Lead lines</span><strong>{summary.leadLines}</strong></div>
              <div><span>Estimated panes</span><strong>{summary.panes}</strong></div>
            </div>
          </section>

          <section>
            <h2>Selected item</h2>
            {!selectedItem && <p className="empty">Select a bar or lead line to edit it.</p>}

            {selectedItem?.kind === "vertical" && (
              <>
                <label>Position from left mm</label>
                <input type="number" value={selectedItem.x} onChange={(e) => updateSelected({ x: clamp(Number(e.target.value), 0, unit.width) })} />
                <button className="danger full" onClick={deleteSelected}><Trash2 size={17} /> Delete selected</button>
              </>
            )}

            {selectedItem?.kind === "horizontal" && (
              <>
                <label>Position from top mm</label>
                <input type="number" value={selectedItem.y} onChange={(e) => updateSelected({ y: clamp(Number(e.target.value), 0, unit.height) })} />
                <button className="danger full" onClick={deleteSelected}><Trash2 size={17} /> Delete selected</button>
              </>
            )}

            {selectedItem?.kind === "leadline" && (
              <>
                <p className="empty">Lead line with {selectedItem.points.length} points.</p>
                <button className="danger full" onClick={deleteSelected}><Trash2 size={17} /> Delete selected</button>
              </>
            )}
          </section>

          <section>
            <h2>Office notes</h2>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add colour, bar size, spacer note, customer comment, or production instruction..." />
          </section>

          <section className="note">
            Save JSON downloads the layout file. Export SVG downloads the drawing for sending, quoting or filing.
          </section>
        </aside>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
