import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "../ui";
import { CANVAS_HEIGHT, canvasWidth, milestonePosition } from "./geometry";
import MilestoneDetailPanel from "./MilestoneDetailPanel";
import MilestoneNode from "./MilestoneNode";
import MilestoneTooltip from "./MilestoneTooltip";
import RoadPath from "./RoadPath";

const ZOOM_MIN = 0.6;
const ZOOM_MAX = 1.6;

// A winding road with one stop per milestone. Scrolls natively (touch, trackpad,
// shift+wheel) and can be dragged with a mouse.
export default function LifeRoadmapCanvas({ milestones, onRemove, removingId }) {
  const scroller = useRef(null);
  const drag = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const width = canvasWidth(milestones.length);
  const selected = milestones.find((item) => item.id === selectedId);

  const onPointerDown = (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest(".no-drag")) return;
    const el = scroller.current;
    drag.current = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop };
    el.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    const el = scroller.current;
    el.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
    el.scrollTop = drag.current.top - (event.clientY - drag.current.y);
  };
  const endDrag = () => {
    drag.current = null;
  };
  const changeZoom = (next) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(next * 10) / 10)));
  const reset = () => {
    setZoom(1);
    scroller.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" });
  };

  return (
    <div className="relative h-[520px] overflow-hidden rounded-2xl border border-slate-200/70 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 shadow-sm sm:h-[600px] dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60">
      <div className="pointer-events-none absolute inset-0 opacity-50 dark:opacity-25" aria-hidden="true">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-200/50 blur-3xl dark:bg-indigo-800/40" />
        <div className="absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-emerald-200/50 blur-3xl dark:bg-emerald-900/40" />
      </div>

      <div className="no-drag absolute left-3 top-3 z-40 flex gap-1 rounded-xl border border-slate-200/70 bg-white/90 p-1 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
        <IconButton label="Zoom out" onClick={() => changeZoom(zoom - 0.2)} disabled={zoom <= ZOOM_MIN}><ZoomOut size={18} /></IconButton>
        <IconButton label="Reset view" onClick={reset}><Maximize size={18} /></IconButton>
        <IconButton label="Zoom in" onClick={() => changeZoom(zoom + 0.2)} disabled={zoom >= ZOOM_MAX}><ZoomIn size={18} /></IconButton>
      </div>

      <div
        ref={scroller}
        className="relative z-10 h-full w-full cursor-grab overflow-auto overscroll-contain active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div style={{ width: width * zoom, height: Math.max(CANVAS_HEIGHT * zoom, 0) }}>
          <div className="relative origin-top-left transition-transform duration-200" style={{ width, height: CANVAS_HEIGHT, transform: `scale(${zoom})` }}>
            <RoadPath width={width} height={CANVAS_HEIGHT} />
            {milestones.map((milestone, index) => {
              const { x, y } = milestonePosition(index);
              return (
                <MilestoneNode
                  key={`${milestone.source}-${milestone.id}`}
                  milestone={milestone}
                  x={x}
                  y={y}
                  selected={milestone.id === selectedId}
                  onSelect={(item) => setSelectedId(item.id)}
                  onHover={(on) => setHoveredId(on ? milestone.id : null)}
                />
              );
            })}
            {milestones.map((milestone, index) =>
              milestone.id === hoveredId && milestone.id !== selectedId ? <MilestoneTooltip key="tooltip" milestone={milestone} {...milestonePosition(index)} /> : null,
            )}
          </div>
        </div>
      </div>

      <MilestoneDetailPanel milestone={selected} removing={removingId === selected?.id} onRemove={onRemove} onClose={() => setSelectedId(null)} />
    </div>
  );
}
