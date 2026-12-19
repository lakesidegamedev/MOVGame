import { useMemo } from "react";
import { Globe2, Play, Trophy, X } from "lucide-react";
import { COUNTRY_MODULES } from "@content/countries";
import { SCENARIO_REGISTRY, type ScenarioMeta } from "@content/scenarioRegistry";
import { useAtlasStore } from "@store/atlasStore";
import { useRequiredModalFocus } from "@ui/useRequiredModalFocus";

interface StarterPlaylist {
  id: string;
  title: string;
  blurb: string;
  scenarioIds: string[];
}

const PLAYLISTS: readonly StarterPlaylist[] = [
  {
    id: "razor-thin",
    title: "Razor-Thin Upsets",
    blurb: "Three nail-biters where a single week of ads or a debate line flips history.",
    scenarioIds: ["us-2000", "us-2016", "it-2006"],
  },
  {
    id: "coalition-puzzles",
    title: "Coalition Puzzles",
    blurb: "Parliamentary arithmetic where winning votes is only half the path to power.",
    scenarioIds: ["de-2025", "uk-2010", "nz-2023"],
  },
  {
    id: "comebacks",
    title: "Historic Comebacks",
    blurb: "Famous underdogs fighting uphill against entrenched national tides.",
    scenarioIds: ["us-1948", "uk-1992", "fr-2022"],
  },
];

export function AtlasModal({
  onClose,
  onSelectScenario,
}: {
  onClose: () => void;
  onSelectScenario: (s: ScenarioMeta) => void;
}) {
  const modalRef = useRequiredModalFocus<HTMLDivElement>();
  const records = useAtlasStore((s) => s.records);

  const byId = useMemo(
    () => new Map(SCENARIO_REGISTRY.map((s) => [s.scenarioId, s])),
    [],
  );

  const totals = useMemo(() => {
    const entries = Object.values(records);
    const wonScenarios = entries.filter((r) => r.wins > 0).length;
    const countriesWon = new Set(entries.filter((r) => r.wins > 0).map((r) => r.country)).size;
    return {
      played: entries.length,
      wonScenarios,
      countriesWon,
      totalElections: SCENARIO_REGISTRY.length,
      totalCountries: COUNTRY_MODULES.length,
    };
  }, [records]);

  return (
    <div className="overlay" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atlas-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="head">
          <div className="tag accent"><Globe2 size={11} aria-hidden="true" /> Electoral Atlas</div>
          <h2 id="atlas-title">Campaign Log &amp; Playlists</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="body stack" style={{ gap: 16 }}>
          <div className="stat-row">
            <div className="metric">
              <div className="v num">{totals.wonScenarios}/{totals.totalElections}</div>
              <div className="l">Elections Won</div>
            </div>
            <div className="metric">
              <div className="v num">{totals.countriesWon}/{totals.totalCountries}</div>
              <div className="l">Countries Won</div>
            </div>
            <div className="metric">
              <div className="v num">{totals.played}</div>
              <div className="l">Played Locally</div>
            </div>
          </div>

          <section>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Curated Playlists</div>
            <div className="feature-grid">
              {PLAYLISTS.map((pl) => (
                <div key={pl.id} className="card tight flat inset stack" style={{ gap: 8 }}>
                  <strong style={{ fontSize: 14 }}>{pl.title}</strong>
                  <p className="small muted" style={{ margin: 0 }}>{pl.blurb}</p>
                  <div className="stack" style={{ gap: 4 }}>
                    {pl.scenarioIds.map((id) => {
                      const s = byId.get(id);
                      if (!s) return null;
                      const won = (records[id]?.wins ?? 0) > 0;
                      return (
                        <button
                          key={id}
                          className="ghost small"
                          style={{ justifyContent: "space-between", width: "100%" }}
                          onClick={() => { onClose(); onSelectScenario(s); }}
                        >
                          <span>{s.country} {s.year}</span>
                          {won ? <Trophy size={12} aria-label="Won" /> : <Play size={12} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Progress by Country</div>
            <div className="stack" style={{ gap: 8 }}>
              {COUNTRY_MODULES.map((m) => {
                const rows = SCENARIO_REGISTRY.filter((s) => s.country === m.code);
                const wonCount = rows.filter((s) => (records[s.scenarioId]?.wins ?? 0) > 0).length;
                const pct = rows.length > 0 ? Math.round((wonCount / rows.length) * 100) : 0;
                return (
                  <div key={m.code} className="kv" style={{ gap: 12, alignItems: "center" }}>
                    <span style={{ minWidth: 140, fontWeight: 600 }}>{m.flag} {m.name}</span>
                    <div className="meter thin" style={{ flex: 1 }}>
                      <div className="meter-fill" style={{ width: `${pct}%`, background: wonCount > 0 ? "var(--positive)" : "var(--surface-4)" }} />
                    </div>
                    <span className="num small muted" style={{ minWidth: 46, textAlign: "right" }}>
                      {wonCount}/{rows.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
        <div className="foot">
          <button className="primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
