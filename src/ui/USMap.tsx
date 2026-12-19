import { useMemo, useState } from "react";
import { useGameStore } from "@store/gameStore";
import { GRID, SPLIT_UNITS, GRID_COLS, GRID_ROWS } from "@content/mapLayout";
import { STATE_PATHS } from "@content/statePaths";
import { US_STATE_CENTERS } from "@content/usStateCenters";
import { tallyContest, computeResult, type CandidateId, type GameState } from "@engine/index";
import { shareToColor, textOn, leanLabel } from "./colors";
import { MapPin } from "lucide-react";

type MapLens = "projection" | "battlegrounds" | "plan";

// Where each candidate currently is on the map. The player's marker reflects a
// queued rally optimistically (instant feedback when you "Travel here"); the
// opponent's reflects their last committed campaign stop.
function candidateLocation(game: GameState, c: CandidateId): string | undefined {
  if (c === game.playerCandidate) {
    const queued = [...game.queuedActions].reverse()
      .find((a) => a.type === "rally" && a.candidate === c)?.stateId;
    if (queued) return queued;
  }
  return game.locations?.[c];
}

// Base state id for split units (ME-AL -> ME, NE-2 -> NE).
function baseStateId(id: string): string {
  const dash = id.indexOf("-");
  return dash >= 0 ? id.slice(0, dash) : id;
}

// Blue (dem) / red (rep) pins, rendered as overlay grid items on the tile
// cartogram. dem sits top-left of its cell, rep top-right, so they never collide.
function CandidateMarkers({ game }: { game: GameState }) {
  const pins: { c: CandidateId; color: string; side: "start" | "end" }[] = [
    { c: "dem", color: "var(--dem-bright)", side: "start" },
    { c: "rep", color: "var(--gop-bright)", side: "end" },
  ];
  return (
    <>
      {pins.map((p) => {
        const id = candidateLocation(game, p.c);
        const cell = id ? GRID.find((t) => t.id === id) : null;
        if (!cell) return null;
        return (
          <div key={p.c} style={{
            gridColumn: cell.col + 1, gridRow: cell.row + 1,
            alignSelf: "start", justifySelf: p.side, padding: 1,
            pointerEvents: "none", zIndex: 6, lineHeight: 0,
          }}>
            <MapPin size={15} color="#fff" fill={p.color} strokeWidth={2}
              style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.75))" }} />
          </div>
        );
      })}
    </>
  );
}

function contestShare(game: GameState, id: string): number {
  const st = game.states.find((s) => s.id === id);
  if (!st) return 0.5;
  if (st.blocs.length > 0) return tallyContest(st).demShare;
  const sr = computeResult(game).stateResults.find((s) => s.stateId === id);
  return sr?.demShare ?? 0.5;
}

function GeoState({
  id, game, onClick, selected, lens, queuedCount, deltaPts, previewShare,
}: {
  id: string;
  game: GameState;
  onClick: () => void;
  selected: boolean;
  lens: MapLens;
  queuedCount: number;
  deltaPts: number;
  previewShare: number;
}) {
  const st = game.states.find((s) => s.id === id);
  const parentId = baseStateId(id);
  const path = STATE_PATHS[id] ?? STATE_PATHS[parentId];
  if (!path) return null;
  // Not voting this year (Alaska and Hawaii before 1960, DC before 1964):
  // drawn for geography only, inert and unlabeled.
  if (!st) return <path d={path} fill="var(--navy-700)" stroke="#1a2744" strokeWidth={0.5} opacity={0.5} aria-hidden="true" pointerEvents="none" />;
  const share = lens === "plan" ? previewShare : contestShare(game, id);
  const absMarginPts = Math.abs((share - 0.5) * 200);
  const isCompetitive = st.battleground || absMarginPts <= 10;
  const dimmed = lens === "battlegrounds" && !isCompetitive && !selected;
  const planned = queuedCount > 0;
  const fill = dimmed ? "#1a2533" : shareToColor(share);
  const deltaNote = Math.abs(deltaPts) >= 0.05
    ? ` · plan ${deltaPts > 0 ? "+" : ""}${deltaPts.toFixed(1)} pts`
    : "";
  const label = `${st.name}, ${st.electoralVotes} EV · ${leanLabel(share)}${deltaNote}`;
  const stroke = selected
    ? "var(--warning)"
    : planned && lens === "plan"
      ? "var(--positive)"
      : st.battleground
        ? "rgba(245, 185, 66, 0.85)"
        : "#101a27";
  const strokeWidth = selected ? 2.8 : planned && lens === "plan" ? 2.2 : st.battleground ? 1.6 : 0.75;

  return (
    <g
      onClick={onClick}
      style={{ cursor: "pointer" }}
      className={`geo-state${selected ? " geo-selected" : ""}${st.battleground ? " geo-bg" : ""}${planned ? " geo-planned" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={`${label}${st.battleground ? ", battleground" : ""}${planned ? `, ${queuedCount} planned` : ""}${selected ? ", selected" : ""}`}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
    >
      <title>{`${label}${st.battleground ? " (battleground)" : ""}${planned ? ` [${queuedCount} queued]` : ""}`}</title>
      <path
        d={path}
        fill={fill}
        fillOpacity={dimmed ? 0.55 : 1}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </g>
  );
}

function GeoLabels({
  game, ids, lens, queuedByState, deltaByState, previewByState, selectedId,
}: {
  game: GameState;
  ids: string[];
  lens: MapLens;
  queuedByState: Record<string, number>;
  deltaByState: Record<string, number>;
  previewByState: Record<string, number>;
  selectedId: string | null;
}) {
  return (
    <g className="geo-labels" aria-hidden="true" pointerEvents="none">
      {ids.map((id) => {
        const st = game.states.find((s) => s.id === id);
        if (!st) return null;
        const parentId = baseStateId(id);
        const pos = US_STATE_CENTERS[parentId];
        if (!pos) return null;
        const share = lens === "plan" ? (previewByState[id] ?? contestShare(game, id)) : contestShare(game, id);
        const absMarginPts = Math.abs((share - 0.5) * 200);
        const dimmed = lens === "battlegrounds" && !(st.battleground || absMarginPts <= 10) && selectedId !== id;
        const fill = dimmed ? "#1a2533" : shareToColor(share);
        const ink = dimmed ? "rgba(234, 240, 246, 0.35)" : textOn(fill);
        const isCallout = pos.calloutX !== undefined && pos.calloutY !== undefined;
        const tx = pos.calloutX ?? pos.x;
        const ty = pos.calloutY ?? pos.y;
        const queued = queuedByState[id] ?? 0;
        const deltaPts = deltaByState[id] ?? 0;
        const showDelta = lens === "plan" && (queued > 0 || Math.abs(deltaPts) >= 0.1);
        const labelInk = isCallout ? (selectedId === id ? "var(--warning)" : dimmed ? "rgba(234, 240, 246, 0.4)" : "#eaf0f6") : ink;
        const abbr = id.endsWith("-AL") ? parentId : st.abbr;
        const subLine = showDelta
          ? `${deltaPts > 0 ? "+" : ""}${deltaPts.toFixed(1)}`
          : isCallout
            ? `${st.electoralVotes}`
            : `${st.electoralVotes}`;

        const subInk = showDelta
          ? textOn(fill) === "#0a0f14"
            ? deltaPts >= 0 ? "#14532d" : "#7f1d1d"
            : deltaPts >= 0 ? "#86efac" : "#fca5a5"
          : ink;

        return (
          <g key={`lbl-${id}`}>
            {isCallout && (
              <line
                x1={pos.x}
                y1={pos.y}
                x2={tx - 16}
                y2={ty - 3}
                stroke={selectedId === id ? "var(--warning)" : "rgba(234, 240, 246, 0.35)"}
                strokeWidth={selectedId === id ? 1.4 : 0.8}
              />
            )}
            <text
              x={tx}
              y={isCallout ? ty : ty - 1}
              textAnchor={isCallout ? "start" : "middle"}
              fontSize={isCallout ? 9.5 : 10.5}
              fontWeight={800}
              fill={labelInk}
              className="geo-label-abbr"
            >
              {isCallout ? `${abbr} ${subLine}` : abbr}
            </text>
            {!isCallout && (
              <text
                x={tx}
                y={ty + 10}
                textAnchor="middle"
                fontSize={8.5}
                fontWeight={showDelta ? 800 : 600}
                fill={subInk}
                opacity={showDelta ? 1 : 0.86}
                className="geo-label-sub"
              >
                {subLine}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function GeoCandidateOverlay({ game }: { game: GameState }) {
  const player = game.playerCandidate;
  const fromId = game.locations?.[player];
  const queuedRally = [...game.queuedActions].reverse()
    .find((a) => a.type === "rally" && a.candidate === player)?.stateId;
  const fromPos = fromId ? US_STATE_CENTERS[baseStateId(fromId)] : undefined;
  const toPos = queuedRally ? US_STATE_CENTERS[baseStateId(queuedRally)] : undefined;
  const showArc = !!(fromPos && toPos && fromId !== queuedRally);
  const midX = showArc ? (fromPos!.x + toPos!.x) / 2 : 0;
  const midY = showArc ? Math.min(fromPos!.y, toPos!.y) - 42 : 0;

  const pins: { c: CandidateId; color: string; dx: number }[] = [
    { c: "dem", color: "#3b82f6", dx: -7 },
    { c: "rep", color: "#ef4444", dx: 7 },
  ];

  return (
    <g className="geo-stops" aria-hidden="true" pointerEvents="none">
      {showArc && (
        <path
          d={`M ${fromPos!.x} ${fromPos!.y} Q ${midX} ${midY} ${toPos!.x} ${toPos!.y}`}
          fill="none"
          stroke="var(--warning)"
          strokeWidth={2}
          strokeDasharray="6 4"
          className="geo-travel-arc"
        />
      )}
      {pins.map((p) => {
        const id = candidateLocation(game, p.c);
        const pos = id ? US_STATE_CENTERS[baseStateId(id)] : undefined;
        if (!pos) return null;
        return (
          <g key={`pin-${p.c}`} transform={`translate(${pos.x + p.dx}, ${pos.y - 16})`}>
            <circle r={6} fill={p.color} stroke="#fff" strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
}

function Tile({
  id, game, size, lens, queuedCount, deltaPts, previewShare,
}: {
  id: string;
  game: GameState;
  size?: number;
  lens: MapLens;
  queuedCount: number;
  deltaPts: number;
  previewShare: number;
}) {
  const selected = useGameStore((s) => s.selectedStateId === id);
  const select = useGameStore((s) => s.selectState);
  const st = game.states.find((s) => s.id === id);
  if (!st) return null;
  const share = lens === "plan" ? previewShare : contestShare(game, id);
  const absMarginPts = Math.abs((share - 0.5) * 200);
  const dimmed = lens === "battlegrounds" && !(st.battleground || absMarginPts <= 10) && !selected;
  const fill = dimmed ? "#1a2533" : shareToColor(share);
  const lightFill = !dimmed && textOn(fill) === "#0a0f14";
  const showDelta = lens === "plan" && (queuedCount > 0 || Math.abs(deltaPts) >= 0.1);
  return (
    <div
      className={`tile${selected ? " selected" : ""}${st.battleground ? " bg" : ""}${lightFill ? " light-fill" : " dark-fill"}${dimmed ? " tile-dim" : ""}${queuedCount > 0 && lens === "plan" ? " tile-planned" : ""}`}
      style={{ background: fill, width: size }}
      onClick={() => select(id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(id); } }}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${st.name}, ${st.electoralVotes} electoral votes, ${leanLabel(share)}${st.battleground ? ", battleground" : ""}`}
      title={`${st.name} · ${st.electoralVotes} EV · ${leanLabel(share)}`}
    >
      <span>{st.abbr}</span>
      <span className="ev">{showDelta ? `${deltaPts > 0 ? "+" : ""}${deltaPts.toFixed(1)}` : st.electoralVotes}</span>
    </div>
  );
}

export function USMap() {
  const game = useGameStore((s) => s.game)!;
  const [mode, setMode] = useState<"geo" | "square">("geo");
  const [lens, setLens] = useState<MapLens>("projection");
  const select = useGameStore((s) => s.selectState);
  const selectedId = useGameStore((s) => s.selectedStateId);
  const liveProjection = useGameStore((s) => s.liveProjection);
  const previewProjection = useGameStore((s) => s.previewProjection);

  const { queuedByState, deltaByState, previewByState, touchedCount, evDelta } = useMemo(() => {
    const live = liveProjection();
    const preview = previewProjection();
    const q: Record<string, number> = {};
    for (const a of game.queuedActions) {
      if (a.stateId) q[a.stateId] = (q[a.stateId] ?? 0) + 1;
    }
    const liveShares: Record<string, number> = {};
    for (const c of live?.contests ?? []) liveShares[c.stateId] = c.demShare;
    const prevShares: Record<string, number> = {};
    const deltas: Record<string, number> = {};
    const sign = game.playerCandidate === "dem" ? 1 : -1;
    for (const c of preview?.contests ?? []) {
      prevShares[c.stateId] = c.demShare;
      const before = liveShares[c.stateId] ?? c.demShare;
      // Positive delta means the plan moves the state toward the player.
      deltas[c.stateId] = (c.demShare - before) * 200 * sign;
    }
    const playerEvNow = live ? live.ev[game.playerCandidate] : 0;
    const playerEvPlan = preview ? preview.ev[game.playerCandidate] : playerEvNow;
    return {
      queuedByState: q,
      deltaByState: deltas,
      previewByState: prevShares,
      touchedCount: Object.keys(q).length,
      evDelta: playerEvPlan - playerEvNow,
    };
  }, [game, liveProjection, previewProjection]);

  const mapToggle = (
    <div className="map-controls-group">
      <div className="segmented" role="group" aria-label="Map lens">
        <button aria-pressed={lens === "projection"} onClick={() => setLens("projection")}>Projection</button>
        <button aria-pressed={lens === "battlegrounds"} onClick={() => setLens("battlegrounds")}>Close</button>
        <button aria-pressed={lens === "plan"} onClick={() => setLens("plan")}>Plan{touchedCount > 0 ? ` (${touchedCount})` : ""}</button>
      </div>
      <div className="segmented" role="group" aria-label="Map view">
        <button aria-pressed={mode === "geo"} onClick={() => setMode("geo")}>Geographic</button>
        <button aria-pressed={mode === "square"} onClick={() => setMode("square")}>EV tiles</button>
      </div>
    </div>
  );

  const planStrip = game.queuedActions.length > 0 && (
    <div className="map-plan-strip" aria-live="polite">
      <span>
        <strong>{game.queuedActions.length}</strong> queued across <strong>{touchedCount}</strong> {touchedCount === 1 ? "state" : "states"}
      </span>
      <span className={evDelta > 0 ? "up" : evDelta < 0 ? "down" : "muted"}>
        {evDelta === 0 ? "No EV flip yet" : `Plan swing: ${evDelta > 0 ? "+" : ""}${evDelta} EV`}
      </span>
    </div>
  );

  const geoIds = useMemo(() => {
    const out = GRID.map((t) => t.id);
    for (const grp of SPLIT_UNITS) {
      const atLarge = grp.ids.find((id) => id.endsWith("-AL"));
      if (atLarge) out.push(atLarge);
    }
    return out;
  }, []);

  if (mode === "geo") {
    return (
      <div className="card mapwrap sheen">
        <div className="mapcontrols">
          <h3>Electoral Map</h3>
          {mapToggle}
        </div>
        {planStrip}
        <svg viewBox="0 0 1000 650" className="geo-map" preserveAspectRatio="xMidYMid meet">
          {geoIds.map((id) => (
            <GeoState
              key={id}
              id={id}
              game={game}
              onClick={() => select(id)}
              selected={selectedId === id}
              lens={lens}
              queuedCount={queuedByState[id] ?? 0}
              deltaPts={deltaByState[id] ?? 0}
              previewShare={previewByState[id] ?? contestShare(game, id)}
            />
          ))}
          <GeoLabels
            game={game}
            ids={geoIds}
            lens={lens}
            queuedByState={queuedByState}
            deltaByState={deltaByState}
            previewByState={previewByState}
            selectedId={selectedId}
          />
          <GeoCandidateOverlay game={game} />
        </svg>
        <div className="legend">
          <span>{game.candidates.rep.shortName}</span>
          <span className="bar" />
          <span>{game.candidates.dem.shortName}</span>
          <span className="legend-item"><span className="legend-bg" aria-hidden="true" />Battleground</span>
          <span className="legend-item">
            <span className="legend-dot dem" aria-hidden="true" />
            <span className="legend-dot rep" aria-hidden="true" />
            Stops
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="card mapwrap sheen">
      <div className="mapcontrols">
        <h3>Electoral Map</h3>
        {mapToggle}
      </div>
      {planStrip}
      <div
        className="tilegrid"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`,
          gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)`,
          aspectRatio: `${GRID_COLS} / ${GRID_ROWS}`,
          "--grid-aspect": GRID_COLS / GRID_ROWS,
        } as React.CSSProperties}
      >
        {GRID.map((t) => (
          <div key={t.id} style={{ gridColumn: t.col + 1, gridRow: t.row + 1 }}>
            <Tile
              id={t.id}
              game={game}
              lens={lens}
              queuedCount={queuedByState[t.id] ?? 0}
              deltaPts={deltaByState[t.id] ?? 0}
              previewShare={previewByState[t.id] ?? contestShare(game, t.id)}
            />
          </div>
        ))}
        <CandidateMarkers game={game} />
      </div>

      <div className="splitstrip">
        {SPLIT_UNITS.map((grp) => (
          <div className="splitgroup" key={grp.label}>
            <span className="lab">{grp.label}</span>
            <div className="row">
              {grp.ids.map((id) => (
                <Tile
                  key={id}
                  id={id}
                  game={game}
                  size={38}
                  lens={lens}
                  queuedCount={queuedByState[id] ?? 0}
                  deltaPts={deltaByState[id] ?? 0}
                  previewShare={previewByState[id] ?? contestShare(game, id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="legend">
        <span>{game.candidates.rep.shortName}</span>
        <span className="bar" />
        <span>{game.candidates.dem.shortName}</span>
        <span className="legend-item"><span className="legend-bg" aria-hidden="true" />Battleground</span>
        <span className="legend-item">
          <MapPin size={12} color="#fff" fill="var(--dem-bright)" aria-hidden="true" /><MapPin size={12} color="#fff" fill="var(--gop-bright)" aria-hidden="true" /> Candidate stops
        </span>
      </div>
    </div>
  );
}
