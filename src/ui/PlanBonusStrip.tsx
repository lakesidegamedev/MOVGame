import { Check, Circle, Sparkles } from "lucide-react";
import {
  PLAN_BONUSES,
  activePlanBonusIds,
  type PlanActionLike,
  type PlanBonusId,
} from "@engine/planBonuses";

// Setup actions already queued on Days 1 to 6 that can still be followed through
// on a later day to unlock each combo bonus.
function primedPlanBonusIds(plan: readonly PlanActionLike[], active: Set<PlanBonusId>): Set<PlanBonusId> {
  const primed = new Set<PlanBonusId>();
  for (const a of plan) {
    const day = a.day ?? 1;
    if (day >= 7) continue;
    if (a.type === "rally" && !active.has("earned_media")) primed.add("earned_media");
    if (a.type === "ground_game" && !active.has("field_machine")) primed.add("field_machine");
    if (a.type === "policy_prep" && !active.has("message_discipline")) primed.add("message_discipline");
    if (a.type === "oppo_research" && !active.has("attack_line")) primed.add("attack_line");
  }
  return primed;
}

export function PlanBonusStrip({ plan }: { plan: readonly PlanActionLike[] }) {
  const active = activePlanBonusIds(plan);
  const primed = primedPlanBonusIds(plan, active);

  return (
    <div className="plan-bonus-box">
      <div className="plan-bonus-head">
        <strong>Plan bonuses</strong>
        <span>
          {active.size > 0
            ? `${active.size} active this week`
            : primed.size > 0
              ? `${primed.size} ready to finish on a later day`
              : "Set up on an earlier day, follow through later"}
        </span>
      </div>
      <div className="plan-bonus-list">
        {PLAN_BONUSES.map((bonus) => {
          const unlocked = active.has(bonus.id);
          const ready = !unlocked && primed.has(bonus.id);
          return (
            <span
              key={bonus.id}
              className={`plan-bonus${unlocked ? " active" : ""}${ready ? " primed" : ""}`}
              title={`${bonus.recipe}. ${bonus.description}${ready ? " Ready: add the follow-through move on a later day!" : " Bonus applies to the follow-through action only."}`}
            >
              {unlocked ? <Check size={11} aria-hidden="true" /> : ready ? <Sparkles size={11} aria-hidden="true" /> : <Circle size={9} aria-hidden="true" />}
              {bonus.name}
              <strong>+{Math.round((bonus.multiplier - 1) * 100)}%</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
}
