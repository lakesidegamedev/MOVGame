import type { ReactNode } from "react";
import { PAYWALL_ENABLED, SCENARIO_REGISTRY, type ScenarioMeta } from "@content/scenarioRegistry";
import { packCovered, STORE_PACKS } from "@content/packs";
import { countryCover } from "@content/covers";
import { COUNTRY_MODULES } from "@content/countries";
import {
  COUNTRY_COUNT, ELECTION_COUNT, FREE_COUNTRY_COUNT, FREE_ELECTION_COUNT, FREE_ELECTIONS_LINE, PAID_ELECTION_COUNT,
  VOTING_SYSTEM_COUNT, countryInSentence, electionCountFor, firstYearFor, joinList,
} from "@content/facts";
import { useAuthStore } from "@store/authStore";
import { useStoreNav } from "@store/storeNav";
import { SIGN_IN_TO_PLAY_FREE, startFreeSignIn, useFreeAccess, type FreeAccess } from "@lib/freeAccess";
import { usePackPrices, type PackPrices } from "@lib/usePackPrices";
import { packFacts, COMPLETE_ID, PRICE_UNAVAILABLE } from "@lib/storeModel";
import { BUILD_COMMIT, DISTRIBUTION } from "@lib/distribution";
import { UserMenu } from "@ui/auth/UserMenu";
import { DailyCard } from "@ui/DailyCard";
import { LakesideMark } from "@ui/LakesideMark";
import { ExternalLink } from "@ui/ExternalLink";
import { ElectionLibrary, LibraryCard } from "@ui/library/ElectionLibrary";
import { EvBar } from "@ui/EvBar";
import { Sparkline } from "@ui/Sparkline";
import {
  Play, Trophy, Check, X, ShoppingBag,
  LineChart, Mic2, Globe2, RefreshCw,
} from "lucide-react";
import { BRAND, LAKESIDE_LINKS } from "../brand";
import type { LegalTab } from "./view";
import { useSavesStore } from "@store/savesStore";
import { sessionGame } from "@store/sessions";
import type { GameState } from "@engine/types";
import { listResumableCampaigns, type ResumeTarget } from "@persistence/resume";
import { useState } from "react";
import { AtlasModal } from "@ui/AtlasModal";

// "the UK, Canada, ..., and Japan": every registered country after the US.
function otherCountriesList(): string {
  return joinList(COUNTRY_MODULES.filter((m) => m.code !== "US").map((m) => countryInSentence(m.code, m.name)));
}
const COUNTRY_FLAGS = COUNTRY_MODULES.map((m) => m.flag);
const VOTING_SYSTEMS_LINE = `${COUNTRY_COUNT} countries, ${VOTING_SYSTEM_COUNT} voting systems`;
// "15 free elections, at least one in every country": one phrase everywhere.
const FREE_LINE = FREE_ELECTIONS_LINE;
// The hero has just named the totals, so it says "15 of them, at least one in
// every country" rather than repeating the word "elections".
const HERO_FREE_LINE = FREE_COUNTRY_COUNT === COUNTRY_COUNT
  ? `${FREE_ELECTION_COUNT} of them, at least one in every country`
  : FREE_LINE;

// Prices in running copy: the live numbers when the platform answered, and
// wording with no number at all otherwise. Never a bundled or remembered price.
function eachCountryText(prices: PackPrices): string {
  return prices.country ? `a ${prices.country} bundle` : "a one-time bundle";
}
function everythingText(prices: PackPrices): string {
  return prices.complete ? `for ${prices.complete}` : "in one purchase";
}

/** Where a price would go when there is no live one: a short note and a way to ask again. */
function PriceUnavailable({ prices, compact = false }: { prices: PackPrices; compact?: boolean }) {
  if (prices.loading) return <span className="price-pending">Checking the price…</span>;
  return (
    <span className="price-unavailable" role="status">
      {compact ? "Price unavailable" : PRICE_UNAVAILABLE}
      {!compact && (
        <button type="button" className="ghost small price-retry" onClick={prices.retry}>
          <RefreshCw size={12} aria-hidden="true" /> Try again
        </button>
      )}
    </span>
  );
}

export type LandingDestination =
  | { kind: "us"; scenarioId: string }   // native id, e.g. "2024"
  | { kind: "uk"; electionId?: string }
  | { kind: "country"; countryId: string; electionId?: string }
  | { kind: "leaderboard" }
  | { kind: "daily" }                    // App resolves via dailyAssignment()
  | { kind: "legal"; tab?: LegalTab };

function CoverImg({ src, alt, tall }: { src?: string; alt: string; tall?: boolean }) {
  if (!src) return null;
  return (
    <img
      className={`scenario-cover${tall ? " tall" : ""}`}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}

// Sample polling swing used only to illustrate the mechanic on the landing
// page. Not tied to any real scenario or player data.
const SAMPLE_POLL_TREND = [0.47, 0.49, 0.48, 0.51, 0.53, 0.52, 0.55];

// Mock projection shape (same type EvBar takes in-game) used purely as an
// illustration of the electoral tally bar. Numbers are made up.
const SAMPLE_PROJECTION = {
  ev: { dem: 236, rep: 235 },
  tossupEv: 67,
} as unknown as Parameters<typeof EvBar>[0]["projection"];

function FeatureBlock({
  icon, title, blurb, children,
}: { icon: ReactNode; title: string; blurb: string; children: ReactNode }) {
  return (
    <div className="feature-card">
      <div className="feature-illustration">{children}</div>
      <span className="feature-icon">{icon}</span>
      <h3>{title}</h3>
      <p className="small">{blurb}</p>
    </div>
  );
}

function FeaturesSection() {
  return (
    <div className="landing-features">
      <div className="feature-grid">
        <FeatureBlock
          icon={<LineChart size={18} />}
          title="Polling that moves like the real thing"
          blurb="Every rally, ad buy, and news cycle nudges a state's polling average. Track the swing turn by turn instead of watching a single fixed number."
        >
          <Sparkline values={SAMPLE_POLL_TREND} color="var(--dem-bright)" />
        </FeatureBlock>
        <FeatureBlock
          icon={<Mic2 size={18} />}
          title="Debates and events change the race"
          blurb="Scripted debates, scandals, and endorsements land on the calendar and shift the electoral map. The tally bar updates live as tossup states break."
        >
          <EvBar projection={SAMPLE_PROJECTION} />
        </FeatureBlock>
        <FeatureBlock
          icon={<Globe2 size={18} />}
          title={VOTING_SYSTEMS_LINE}
          blurb="US electoral college duels, UK multiparty first-past-the-post with hung parliaments, French two-round runoffs, German proportional Bundestag seats, and more."
        >
          <div className="feature-flags">
            {COUNTRY_FLAGS.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>
        </FeatureBlock>
      </div>
    </div>
  );
}

const BUY_QUESTION = "Where do I buy bundles?";

function faqItems(prices: PackPrices): { q: string; a: string }[] {
  return [
  {
    q: "What's actually free?",
    a: `${FREE_LINE}, so you can try every country before you buy it, plus a new daily challenge every day. No account and no payment required. Nothing is time limited or ad supported.`,
  },
  {
    q: "What do I get if I pay?",
    a: `Each country is ${eachCountryText(prices)} with the rest of its elections: the US back to ${firstYearFor("US")}, ${otherCountriesList()}. The Complete Collection unlocks every country ${everythingText(prices)}. Both are one time purchases, not subscriptions.${prices.ready ? "" : " The Store shows the current prices."}`,
  },
  {
    q: BUY_QUESTION,
    a: "Press Buy on any bundle or locked election. You sign in with your Lakeside account and pay through Stripe; the bundle unlocks on that account on every device. Have an activation code? Choose Redeem in the account menu.",
  },
  {
    q: "Can I play offline or without an account?",
    a: "Yes for the free scenarios and daily challenge: progress saves in your browser. An account is only needed to buy a bundle and to appear on leaderboards.",
  },
  {
    q: "What's your refund policy?",
    a: "Refunds for bundles follow the Lakeside store's standard policy. Contact Lakeside support through the store or reach us directly if a purchase didn't unlock correctly.",
  },
  {
    q: "What platforms does this run on?",
    a: "It's a browser game: desktop and mobile, any modern browser, nothing to install.",
  },
  ];
}

function FaqSection({ prices, fa }: { prices: PackPrices; fa: FreeAccess }) {
  const items = faqItems(prices).map((item) => {
    if (fa.on) {
      if (item.q === "What do I get if I pay?") return { q: "What do I get with free access?", a: `Every country bundle and the Complete Collection are ${fa.untilLine.replace(/^Free/, "free")}, with a free Lakeside account. Sign in and every election opens.` };
      if (item.q === BUY_QUESTION) return { q: "Do I need an account?", a: "Sign in with your Lakeside account to open the paid elections while free access lasts. The free elections and the daily challenge need no account." };
    }
    if (DISTRIBUTION.externalStore) return item;
    if (item.q === "What do I get if I pay?") {
      return { q: item.q, a: `Scenario packs unlock more elections. They are one time purchases managed by ${DISTRIBUTION.nativeStoreName}, not subscriptions.` };
    }
    if (item.q === BUY_QUESTION) {
      return { q: item.q, a: `Purchases and purchase restoration will be handled by ${DISTRIBUTION.nativeStoreName} in this edition.` };
    }
    if (item.q === "What's your refund policy?") {
      return { q: item.q, a: `Purchases in this edition follow ${DISTRIBUTION.nativeStoreName} policies.` };
    }
    if (item.q === "What platforms does this run on?") {
      return { q: item.q, a: "Margin of Victory is available on the web and is being packaged for desktop and mobile." };
    }
    return item;
  });
  return (
    <div className="landing-section">
      <div className="section-head"><h2 className="section-title">Frequently asked</h2></div>
      <div className="faq-list">
        {items.map((item) => (
          <details className="faq-item" key={item.q}>
            <summary>{item.q}</summary>
            <p className="faq-answer">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

// Quiet one-line banner for post-redirect notices (Stripe result, Lakeside
// sign-in). Success gets the green edge; cancel stays neutral.
function NoticeBanner() {
  const notice = useAuthStore((s) => s.notice);
  const dismiss = useAuthStore((s) => s.dismissNotice);
  if (!notice) return null;
  const good = notice.kind === "lakeside-signed-in" || notice.kind === "account-deleted";
  const text =
    notice.kind === "lakeside-signed-in"
      ? `Signed in as ${notice.username} with your Lakeside Games account.`
      : notice.kind === "lakeside-link-needs-login"
        ? "A game account already uses that email. Log in with its password first, then link your Lakeside account from Your Account."
        : notice.kind === "launcher-failed"
          ? "The launcher could not sign you in. You can still play, or use Log In."
          : notice.kind === "account-deleted"
            ? `Your ${BRAND.name} account is deleted and you are signed out. Packs you bought stay with your Lakeside Games account.`
            : "That sign in link expired. Try again from the login screen.";
  return (
    <div className={`notice-banner${good ? " good" : ""}`} role="status">
      {good ? <Check size={14} /> : null}
      <span>{text}</span>
      <button className="notice-close" onClick={dismiss} aria-label="Dismiss"><X size={14} /></button>
    </div>
  );
}

/** Marks an internal preview build so a screenshot can never pass for a release. */
function PreviewBanner() {
  return (
    <div className="preview-banner" role="note" data-testid="preview-banner">
      <strong>Preview build, not for distribution</strong>
      <span>Commit {BUILD_COMMIT}. Every election is unlocked for testing. Nothing can be bought, and scores are not posted.</span>
    </div>
  );
}

export function LandingPage({ onGo, onResume }: { onGo: (dest: LandingDestination) => void; onResume: (target: ResumeTarget) => void }) {
  const usSaves = useSavesStore((s) => s.saves);
  // A US game still in memory (the player came back from the desk) is newer
  // than its autosave. Null when the US shell never loaded.
  const currentUsGame = sessionGame<GameState>("us");
  const resumable = listResumableCampaigns(usSaves);
  if (currentUsGame) {
    const autosaveIndex = resumable.findIndex((option) => option.target.kind === "us" && option.target.saveId === "autosave");
    if (autosaveIndex >= 0) resumable.splice(autosaveIndex, 1);
    resumable.unshift({ target: { kind: "us", saveId: "autosave" }, label: "US campaign", turn: currentUsGame.turn, updatedAt: Date.now() });
  }
  const canPlay = useAuthStore((s) => s.canPlay);
  const ownsScenario = useAuthStore((s) => s.ownsScenario);
  const unlocked = useAuthStore((s) => s.unlocked);
  const openStore = useStoreNav((s) => s.openStore);
  const packPrices = usePackPrices();
  const [atlasOpen, setAtlasOpen] = useState(false);
  const fa = useFreeAccess();
  const freeLine = fa.untilLine.replace(/^Free/, "free");

  const free = SCENARIO_REGISTRY.filter((s) => s.free);

  const play = (s: ScenarioMeta) => {
    if (s.engine === "us") onGo({ kind: "us", scenarioId: s.nativeId });
    else if (s.engine === "uk") onGo({ kind: "uk", electionId: s.nativeId });
    else onGo({ kind: "country", countryId: s.country, electionId: s.nativeId });
  };

  const locked = (s: ScenarioMeta) => {
    if (fa.on && !fa.signedIn) { startFreeSignIn(); return; }
    openStore({ scenarioId: s.scenarioId });
  };

  return (
    <div className="landing">
      {/* Sticky topbar: game brand left, auth right */}
      <div className="landing-topbar">
        <div className="landing-topbar-inner">
          <span className="landing-brand">
            <LakesideMark className="landing-lakeside" label={false} />
            <span className="mark"><img src="brand/margin-of-victory-icon.png" alt="" width={24} height={24} /></span>{BRAND.name}
          </span>
          <span className="row" style={{ gap: 6 }}>
            <button className="ghost small" onClick={() => openStore()}>
              <ShoppingBag size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Store
            </button>
            <button className="ghost small" onClick={() => setAtlasOpen(true)}>
              <Globe2 size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Atlas
            </button>
            <button className="ghost small" onClick={() => onGo({ kind: "leaderboard" })}>
              <Trophy size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Leaderboard
            </button>
            <UserMenu />
          </span>
        </div>
      </div>

      <div className="landing-body">
        {DISTRIBUTION.preview && <PreviewBanner />}
        <NoticeBanner />
        <header className="landing-hero">
          <div className="landing-hero-copy">
            <div className="kicker">Turn-based election campaign sim · {BRAND.eyebrow}</div>
            <h1>{BRAND.name}</h1>
            <p className="sub">
              Run a real campaign turn by turn: allocate a budget, target battlegrounds, survive debates,
              and watch the map move. {ELECTION_COUNT} elections across {COUNTRY_COUNT} countries.
              {PAYWALL_ENABLED && fa.on
                ? ` ${HERO_FREE_LINE}, and the daily challenge are free forever. Every other election is ${freeLine}${fa.signedIn ? "" : ", with a free Lakeside account"}.`
                : PAYWALL_ENABLED
                ? ` ${HERO_FREE_LINE}, and the daily challenge are free forever.${packPrices.country && packPrices.complete ? ` The rest of each country is ${packPrices.country}, or ${packPrices.complete} for everything.` : " The rest of each country is a one-time bundle, or get everything in one purchase."}`
                : " All of them are free to play right now."}
            </p>
            <div className="landing-hero-actions">
              <button className="primary" onClick={() => play(free[0])}><Play size={15} /> Play free</button>
              {fa.on && !fa.signedIn && (
                <button className="ghost" onClick={startFreeSignIn}>{SIGN_IN_TO_PLAY_FREE}</button>
              )}
              {resumable[0] && (
                <button className="ghost" onClick={() => onResume(resumable[0].target)}>
                  Resume {resumable[0].label} · Week {resumable[0].turn + 1}
                </button>
              )}
              <button className="ghost" onClick={() => document.getElementById("election-library")?.scrollIntoView({ behavior: "smooth" })}>
                Browse {SCENARIO_REGISTRY.length} campaigns
              </button>
            </div>
            {resumable.length > 1 && (
              <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 8 }} aria-label="Saved campaigns">
                {resumable.slice(1, 5).map((save) => (
                  <button key={JSON.stringify(save.target)} className="ghost small" onClick={() => onResume(save.target)}>
                    Load {save.label} · Week {save.turn + 1}
                  </button>
                ))}
              </div>
            )}
            <div className="landing-proof" aria-label="Product highlights">
              <span>No account needed</span><span>20 to 40 minute campaigns</span><span>No subscription</span>
            </div>
          </div>
          <div className="landing-hero-art" aria-label="Campaigns from around the world">
            <div className="hero-art-card hero-art-main">
              <CoverImg src={countryCover("US")} alt="United States election campaigns" />
              <span><b>{electionCountFor("US")} US elections</b><small>Fight for 270</small></span>
            </div>
            <div className="hero-art-card hero-art-side hero-art-uk">
              <CoverImg src={countryCover("UK")} alt="United Kingdom election campaigns" />
              <span><b>United Kingdom</b><small>Win a working majority</small></span>
            </div>
            <div className="hero-art-card hero-art-side hero-art-world">
              <CoverImg src={countryCover("FR")} alt="French election campaigns" />
              <span><b>{COUNTRY_COUNT} countries</b><small>{VOTING_SYSTEM_COUNT} voting systems</small></span>
            </div>
          </div>
        </header>

        <FeaturesSection />

        {/* Daily Challenge: one seeded race, same for everyone, every day */}
        <div className="landing-section daily-section">
          <DailyCard onPlay={() => onGo({ kind: "daily" })} />
        </div>

        {/* Featured starters, text-led (portraits live in the setup wizard) */}
        <div className="landing-section" id="campaign-catalog">
          <div className="section-head">
            <h2 className="section-title">{PAYWALL_ENABLED ? "Play free, no account needed" : "Start here, no account needed"}</h2>
          </div>
          <div className="library-grid featured">
            {free.map((s) => (
              <LibraryCard key={s.scenarioId} s={s} unlocked showFree={PAYWALL_ENABLED} onPlay={() => play(s)} onLocked={() => {}} />
            ))}
          </div>
        </div>

        {/* Full library: search, filter and browse every election by country. */}
        <div className="landing-section" id="election-library">
          <div className="section-head">
            <h2 className="section-title">Election library</h2>
            <span className="section-note">Every election, grouped by country</span>
          </div>
          <ElectionLibrary
            rows={SCENARIO_REGISTRY}
            canPlay={canPlay}
            owns={ownsScenario}
            showAccess={PAYWALL_ENABLED}
            onPlay={play}
            onLocked={locked}
          />
        </div>

        {/* Pricing: honest free vs paid, no fake tiers */}
        <div className="field" style={{ textAlign: "left", margin: "44px 0 0" }}>
          <label>Pricing</label>
          <div className="pricing-grid">
            <div className="pricing-card">
              <h3>Free</h3>
              <p className="pricing-price">$0</p>
              <ul className="pricing-list">
                <li><Check size={13} /> {PAYWALL_ENABLED ? FREE_LINE : `All ${ELECTION_COUNT} scenarios`}, no account needed</li>
                <li><Check size={13} /> A new daily challenge every day</li>
                <li><Check size={13} /> Leaderboards with a free account</li>
              </ul>
              <p className="muted small" style={{ marginTop: 8 }}>No ads, no time limit, no trial.</p>
            </div>
            <div className="pricing-card">
              <h3>Country bundles</h3>
              <p className="pricing-price">
                {!PAYWALL_ENABLED ? "Free for now" : fa.on ? fa.untilLine : packPrices.country ? `${packPrices.country} per country` : <PriceUnavailable prices={packPrices} />}
              </p>
              <ul className="pricing-list">
                <li><Check size={13} /> {PAID_ELECTION_COUNT} more elections across {COUNTRY_COUNT} country bundles</li>
                <li><Check size={13} /> {fa.on ? "Complete Collection: every country, included" : <>Complete Collection: every country {everythingText(packPrices)}</>}</li>
                {PAYWALL_ENABLED && fa.on ? (
                  fa.signedIn ? null : <li><Check size={13} /> Sign in with a free Lakeside account to play them</li>
                ) : PAYWALL_ENABLED ? (
                  <>
                    <li><Check size={13} /> One time purchase, yours to keep, no subscription</li>
                    <li><Check size={13} /> {DISTRIBUTION.externalStore ? "Bought and delivered through the Lakeside store" : `Purchased and restored through ${DISTRIBUTION.nativeStoreName}`}</li>
                  </>
                ) : (
                  <li><Check size={13} /> Play every election free while paid tiers are being prepared</li>
                )}
              </ul>
              {PAYWALL_ENABLED && !fa.on && !DISTRIBUTION.externalStore && (
                <p className="muted small" style={{ marginTop: 8 }}>
                  Purchases and restoration will be handled by {DISTRIBUTION.nativeStoreName}.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Packs strip: text-led, no cover art */}
        <div className="field" id="country-bundles" style={{ textAlign: "left", margin: "36px 0 0" }}>
          <label>{PAYWALL_ENABLED ? "Country bundles" : "Scenario packs: free for now, every scenario is playable while we finish the paid tiers"}</label>
          <div className="scenario-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
            {STORE_PACKS.map((p) => {
              const owned = packCovered(p.id, unlocked.packIds);
              return (
                <div key={p.id} className={`scenario-card pack-card${owned ? " sel" : ""}`}
                  style={{ textAlign: "left", alignItems: "flex-start" }}>
                  <span className="scenario-year" style={{ fontSize: 14 }}>
                    {p.name} {owned && <Check size={13} style={{ verticalAlign: "-2px", color: "var(--green)" }} />}
                  </span>
                  <span className="scenario-match">{p.id === COMPLETE_ID ? `${ELECTION_COUNT} elections, every country` : packFacts(p).countLabel}</span>
                  <span className="muted small pack-desc" title={p.description}>{p.description}</span>
                  <span className="pack-foot">
                    <span className="pack-price">
                      {PAYWALL_ENABLED && fa.on ? (
                        <>
                          {packPrices.label(p.id) && <s style={{ opacity: 0.5, fontWeight: 500 }}>{packPrices.label(p.id)}</s>}
                          <span style={{ color: "var(--green)", fontWeight: 800, marginLeft: 6 }}>Free</span>
                        </>
                      ) : PAYWALL_ENABLED ? (
                        packPrices.label(p.id) ?? <PriceUnavailable prices={packPrices} compact />
                      ) : (
                        <>
                          {packPrices.label(p.id) && <s style={{ opacity: 0.5, fontWeight: 500 }}>{packPrices.label(p.id)}</s>}
                          <span style={{ color: "var(--green)", fontWeight: 800, marginLeft: 6 }}>Free</span>
                        </>
                      )}
                    </span>
                    {owned ? (
                      <span className="muted small">Owned</span>
                    ) : PAYWALL_ENABLED && fa.on ? (
                      fa.signedIn
                        ? null
                        : <button className="primary small" onClick={startFreeSignIn}>{SIGN_IN_TO_PLAY_FREE}</button>
                    ) : PAYWALL_ENABLED && DISTRIBUTION.externalStore ? (
                      <button className="primary small" onClick={() => openStore({ packId: p.id })}>
                        View
                      </button>
                    ) : PAYWALL_ENABLED ? (
                      <span className="pack-beta-note">Available through {DISTRIBUTION.nativeStoreName}</span>
                    ) : (
                      <span className="pack-beta-note">Free for now</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <FaqSection prices={packPrices} fa={fa} />

        {/* Footer: legal + studio credit + contact + attribution */}
        <div className="landing-foot">
          <button className="ghost small" onClick={() => onGo({ kind: "legal", tab: "privacy" })}>Privacy</button>
          <button className="ghost small" onClick={() => onGo({ kind: "legal", tab: "terms" })}>Terms</button>
          <button className="ghost small" onClick={() => onGo({ kind: "legal", tab: "credits" })}>Credits</button>
          <a className="ghost small" href={`mailto:${BRAND.supportEmail}`}>Contact</a>
          <a className="ghost small" href="https://ask.lakesidegames.net/?game=electioneer" target="_blank" rel="noopener noreferrer">Ask about the game</a>
          <button className="ghost small" onClick={() => openStore()}>Store</button>
          <span className="muted small" title="Coming soon">Discord (coming soon)</span>
          <nav className="landing-lakeside-links" aria-label="Lakeside Games">
            <ExternalLink className="ghost small" href={LAKESIDE_LINKS.store}>Lakeside store</ExternalLink>
            <ExternalLink className="ghost small" href={LAKESIDE_LINKS.account}>Account</ExternalLink>
            <ExternalLink className="ghost small" href={LAKESIDE_LINKS.games}>Other games</ExternalLink>
            <ExternalLink className="ghost small" href={LAKESIDE_LINKS.support}>Support</ExternalLink>
          </nav>
          <a className="lakeside-credit" href="https://lakesidegames.net" target="_blank" rel="noopener">
            <img src="lakeside-mark.svg" alt="Lakeside Games logo" width={20} height={20} />
            by Lakeside Games
          </a>
          <span>Country photos: Wikimedia Commons / public domain</span>
        </div>
      </div>
      {atlasOpen && (
        <AtlasModal
          onClose={() => setAtlasOpen(false)}
          onSelectScenario={(s) => (canPlay(s.scenarioId) ? play(s) : locked(s))}
        />
      )}
    </div>
  );
}
