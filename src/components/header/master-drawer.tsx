"use client";

/* Super-master quick-access drawer — one console, four dashboard flavours.
   Shared tabs (calendar · pending matters · time & durations · countries & safety ·
   account integrity) plus dashboard-specific tabs (jobs 6 · recruiter 6 ·
   finance 10 · admin 10). Verified prompts ("Is +254… still your number?",
   "Do you still remember your password?") live in Account integrity. */

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

export type MasterDash = "jobs" | "finance" | "recruiter" | "admin";

/* ------------------------------------------------------------------ utils */

/* Shared 30s clock ticker — stable snapshots via useSyncExternalStore. */
const TICK_EVENT = "wm-clock-tick";
const TICK_MS = 30_000;
let tickerStarted = false;
function startTicker() {
  if (tickerStarted || typeof window === "undefined") return;
  tickerStarted = true;
  setInterval(() => window.dispatchEvent(new Event(TICK_EVENT)), TICK_MS);
}
function subscribeTick(onChange: () => void): () => void {
  startTicker();
  const handler = () => onChange();
  window.addEventListener(TICK_EVENT, handler);
  return () => window.removeEventListener(TICK_EVENT, handler);
}
let nowBucket = 0;
function readNowBucket(): number {
  const bucket = Math.floor(Date.now() / TICK_MS) * TICK_MS;
  nowBucket = bucket;
  return nowBucket;
}

function useNow(): Date | null {
  const bucket = useSyncExternalStore(subscribeTick, readNowBucket, () => 0);
  return bucket > 0 ? new Date(bucket) : null;
}

function daysUntil(iso: string, now: Date | null): number | null {
  if (!now) return null;
  return Math.ceil((new Date(iso + "T23:59:59+03:00").getTime() - now.getTime()) / 86_400_000);
}

const fmtKE = (d: Date | null, opts: Intl.DateTimeFormatOptions) =>
  d ? new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", ...opts }).format(d) : "—";

const eatTime = (d: Date | null) => fmtKE(d, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
const eatDate = (d: Date | null) => fmtKE(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* ------------------------------------------------------- verify prompts */

type VerifyPrompt = { id: string; icon: string; title: string; body: string; yes: string; no: string; noHref?: string; noToast?: string };

const VERIFY_DISMISS = "wm-verify-dismissed";
const VERIFY_EVENT = "wm-verify-change";

let dismissedRaw = "";
let dismissedCache: string[] = [];
function readDismissed(): string[] {
  const raw = typeof window === "undefined" ? "[]" : localStorage.getItem(VERIFY_DISMISS) ?? "[]";
  if (raw !== dismissedRaw) {
    try {
      dismissedCache = JSON.parse(raw) as string[];
    } catch {
      dismissedCache = [];
    }
    dismissedRaw = raw;
  }
  return dismissedCache;
}

function subscribeVerify(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener("storage", handler);
  window.addEventListener(VERIFY_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(VERIFY_EVENT, handler);
  };
}

function dismissPrompt(id: string) {
  const next = [...readDismissed(), id];
  localStorage.setItem(VERIFY_DISMISS, JSON.stringify(next));
  window.dispatchEvent(new Event(VERIFY_EVENT));
}
const PHONE_BY_DASH: Record<MasterDash, string> = {
  jobs: "+254 722 118 402",
  finance: "+254 722 118 402",
  recruiter: "+254 711 204 956",
  admin: "+254 700 555 019",
};

function useVerifyPrompts(dash: MasterDash, onNavigate?: (p: string) => void) {
  const dismissed = useSyncExternalStore(subscribeVerify, readDismissed, () => [] as string[]);
  const [toast, setToast] = useState<string | null>(null);

  const prompts: VerifyPrompt[] = [
    {
      id: `${dash}-phone`, icon: "bi-phone", title: `Is ${PHONE_BY_DASH[dash]} still your number?`,
      body: "Verification codes and SOS callbacks go to this line. Keep it current so nothing bounces.",
      yes: "Yes, it's me", no: "No — change it", noHref: dash === "jobs" ? "/app/account" : undefined,
      noToast: dash === "jobs" ? undefined : "Opening account settings to update your number…",
    },
    {
      id: `${dash}-password`, icon: "bi-key", title: "Do you still remember your password?",
      body: "Last changed 92 days ago. If it's slipping, reset it now rather than locking yourself out during an SOS.",
      yes: "Yes, all good", no: "No — reset it", noHref: "/auth/forgot-password",
      noToast: "Taking you to secure password reset…",
    },
    {
      id: `${dash}-pin`, icon: "bi-shield-lock", title: "Money PIN still private?",
      body: "Your 4-digit wallet PIN guards payouts and loans. WORKMO staff will never ask for it.",
      yes: "Still private", no: "Review PIN", noHref: dash === "jobs" ? "/app/settings" : dash === "finance" ? "/finance/settings" : undefined,
      noToast: "Opening security settings…",
    },
  ];

  const pending = prompts.filter((p) => !dismissed.includes(p.id));
  const dismiss = (id: string) => {
    dismissPrompt(id);
  };
  const act = (p: VerifyPrompt, ok: boolean) => {
    dismiss(p.id);
    if (ok) {
      setToast(p.yes + " — noted, thank you.");
    } else if (p.noHref && onNavigate) {
      onNavigate(p.noHref);
    } else {
      setToast(p.noToast ?? p.no);
    }
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  return { pending, act, toast };
}

/* --------------------------------------------------------- micro parts */

function Stat({ icon, label, value, hint, tone }: { icon: string; label: string; value: ReactNode; hint?: string; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className={`wm-mdraw-stat${tone ? ` wm-mdraw-stat--${tone}` : ""}`}>
      <i className={`bi ${icon}`} aria-hidden="true" />
      <div>
        <span className="wm-mdraw-stat__label">{label}</span>
        <span className="wm-mdraw-stat__value">{value}</span>
        {hint ? <span className="wm-mdraw-stat__hint">{hint}</span> : null}
      </div>
    </div>
  );
}

function Row({ icon, title, sub, right, href, onGo }: { icon: string; title: string; sub?: string; right?: ReactNode; href?: string; onGo?: () => void }) {
  const inner = (
    <>
      <i className={`bi ${icon}`} aria-hidden="true" />
      <span className="wm-mdraw-row__main">
        <span className="wm-mdraw-row__title">{title}</span>
        {sub ? <span className="wm-mdraw-row__sub">{sub}</span> : null}
      </span>
      {right}
    </>
  );
  if (href)
    return (
      <a className="wm-mdraw-row" href={href} onClick={(e) => { e.preventDefault(); onGo?.(); }}>
        {inner}
      </a>
    );
  return (
    <button type="button" className="wm-mdraw-row" onClick={onGo}>
      {inner}
    </button>
  );
}

function Chip({ children, tone }: { children: ReactNode; tone?: "ok" | "warn" | "bad" | "info" }) {
  return <span className={`wm-mdraw-chip${tone ? ` wm-mdraw-chip--${tone}` : ""}`}>{children}</span>;
}

function Bar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="wm-mdraw-bar">
      <div className="wm-mdraw-bar__head">
        <span>{label}</span>
        <span className="wm-mdraw-num">{Math.round(pct)}%</span>
      </div>
      <div className="wm-mdraw-bar__track">
        <div className="wm-mdraw-bar__fill" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ calendar */

type CalEvent = { date: string; label: string; icon: string; tone: "ok" | "warn" | "bad" | "info" };

function MonthCalendar({ events, onGo }: { events: CalEvent[]; onGo?: () => void }) {
  const [cursor, setCursor] = useState(() => new Date());
  const now = useNow();
  const grid = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1);
    const days: (Date | null)[] = Array.from({ length: (first.getDay() + 6) % 7 }, () => null);
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) days.push(new Date(y, m, d));
    return days;
  }, [cursor]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const ev of events) map.set(ev.date, [...(map.get(ev.date) ?? []), ev]);
    return map;
  }, [events]);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const monthEvents = events.filter((e) => e.date.startsWith(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`));

  return (
    <div className="wm-mdraw-cal">
      <div className="wm-mdraw-cal__head">
        <button type="button" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
          <i className="bi bi-chevron-left" />
        </button>
        <strong>{fmtKE(cursor, { month: "long", year: "numeric" })}</strong>
        <button type="button" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
          <i className="bi bi-chevron-right" />
        </button>
      </div>
      <div className="wm-mdraw-cal__grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <span key={d} className="wm-mdraw-cal__dow">{d}</span>
        ))}
        {grid.map((d, i) =>
          d ? (
            <span
              key={i}
              className={[
                "wm-mdraw-cal__day",
                now && iso(d) === iso(now) ? "is-today" : "",
                byDay.has(iso(d)) ? "has-event" : "",
              ].join(" ")}
              title={byDay.get(iso(d))?.map((e) => e.label).join(" · ")}
            >
              {d.getDate()}
            </span>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      {monthEvents.length > 0 && (
        <div className="wm-mdraw-cal__events">
          {monthEvents.map((e) => (
            <Row key={e.date + e.label} icon={e.icon} title={e.label} sub={fmtKE(new Date(e.date + "T12:00:00+03:00"), { weekday: "short", day: "numeric", month: "short" })} right={<Chip tone={e.tone}>this month</Chip>} onGo={onGo} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------ shared tab defs */

interface SharedCtx {
  dash: MasterDash;
  now: Date | null;
  events: CalEvent[];
  pending: { icon: string; title: string; sub: string; chip: ReactNode; go: () => void }[];
  durations: { icon: string; label: string; value: string; until?: string; tone?: "ok" | "warn" | "bad" }[];
  go: (path: string) => void;
}

function TimeTab({ ctx }: { ctx: SharedCtx }) {
  const { now, durations, go } = ctx;
  return (
    <>
      <div className="wm-mdraw-hero">
        <span className="wm-mdraw-hero__clock">{eatTime(now)}</span>
        <span className="wm-mdraw-hero__sub">{eatDate(now)} · East Africa Time (UTC+3) · Africa/Nairobi</span>
      </div>
      <p className="wm-mdraw-note">Durations count down live to their expiry dates.</p>
      {durations.map((d) => {
        const left = d.until ? daysUntil(d.until, now) : null;
        const tone = left == null ? d.tone : left < 30 ? "bad" : left < 90 ? "warn" : "ok";
        return (
          <Stat
            key={d.label}
            icon={d.icon}
            label={d.label}
            tone={tone as "ok" | "warn" | "bad" | undefined}
            value={d.value}
            hint={left != null ? `${left} day${left === 1 ? "" : "s"} remaining · until ${fmtKE(new Date(d.until! + "T12:00:00+03:00"), { day: "numeric", month: "short", year: "numeric" })}` : d.until}
          />
        );
      })}
      <Row icon="bi-clock-history" title="Full timelines & renewals" sub="Open the timeline page for the complete history" right={<i className="bi bi-box-arrow-up-right" />} onGo={() => go(ctx.dash === "finance" ? "/finance/statements" : ctx.dash === "recruiter" ? "/recruiter/logs" : ctx.dash === "admin" ? "/admin/reports" : "/app/timeline")} />
    </>
  );
}

function SafetyTab({ ctx }: { ctx: SharedCtx }) {
  const neighbors = [
    { flag: "🇹🇿", country: "Tanzania", city: "Dodoma · Dar es Salaam", note: "Register travel via M-Pesa Global corridors", tone: "ok" as const },
    { flag: "🇺🇬", country: "Uganda", city: "Kampala · Entebbe", note: "Bus border (Busia/Malaba) — daylight crossings only", tone: "ok" as const },
    { flag: "🇷🇼", country: "Rwanda", city: "Kigali", note: "Lowest risk in the region · East African visa free", tone: "ok" as const },
    { flag: "🇪🇹", country: "Ethiopia", city: "Addis Ababa", note: "Check MoFA advisory before contract travel", tone: "warn" as const },
    { flag: "🇸🇴", country: "Somalia", city: "Mogadishu", note: "Avoid non-essential travel · WORKMO placements suspended", tone: "bad" as const },
  ];
  return (
    <>
      <div className="wm-mdraw-hero wm-mdraw-hero--row">
        <span className="wm-mdraw-hero__flag">🇰🇪</span>
        <div>
          <strong>You are in Kenya — {ctx.dash === "admin" ? "HQ Nairobi" : "Nairobi, Kiambu County"}</strong>
          <span className="wm-mdraw-hero__sub">Safety level: exercise normal precautions · Emergency 999 / 112 · WORKMO SOS in-header</span>
        </div>
      </div>
      <p className="wm-mdraw-note">5 neighbouring countries monitored for placement safety & travel advisories:</p>
      {neighbors.map((n) => (
        <Stat key={n.country} icon="bi-geo-alt" label={`${n.flag} ${n.country}`} tone={n.tone} value={n.city} hint={n.note} />
      ))}
      <Row icon="bi-life-preserver" title="Safety procedures & SOS drill" sub="Country check-in, evacuation protocol, embassy contacts" right={<i className="bi bi-box-arrow-up-right" />} onGo={() => ctx.go(ctx.dash === "admin" ? "/admin/sos" : ctx.dash === "finance" ? "/finance/sos-fund" : ctx.dash === "recruiter" ? "/recruiter/support" : "/app/sos")} />
    </>
  );
}

function PendingTab({ ctx }: { ctx: SharedCtx }) {
  return (
    <>
      <p className="wm-mdraw-note">{ctx.pending.length} matters are waiting on you right now.</p>
      {ctx.pending.map((p) => (
        <Row key={p.title} icon={p.icon} title={p.title} sub={p.sub} right={p.chip} onGo={p.go} />
      ))}
    </>
  );
}

function CalendarTab({ ctx }: { ctx: SharedCtx }) {
  return <MonthCalendar events={ctx.events} onGo={() => ctx.go("/app")} />;
}

/* --------------------------------------------------------- drawer shell */

export function MasterDrawer({
  dashboard,
  open,
  onClose,
  memberId,
  onNavigate,
  adminStats,
}: {
  dashboard: MasterDash;
  open: boolean;
  onClose: () => void;
  memberId?: string | null;
  onNavigate?: (path: string) => void;
  adminStats?: AdminStats | null;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  if (dashboard === "jobs") return <JobsMaster open onClose={onClose} memberId={memberId ?? null} onNavigate={onNavigate} />;
  if (dashboard === "finance") return <FinanceMaster open onClose={onClose} onNavigate={onNavigate} />;
  if (dashboard === "recruiter") return <RecruiterMaster open onClose={onClose} onNavigate={onNavigate} />;
  return <AdminMaster open onClose={onClose} onNavigate={onNavigate} stats={adminStats ?? null} />;
}

function DrawerFrame({ title, sub, tabs, active, setActive, onClose, children, toast }: {
  title: string; sub: string; tabs: { id: string; label: string; icon: string }[]; active: string;
  setActive: (id: string) => void; onClose: () => void; children: ReactNode; toast?: string | null;
}) {
  return (
    <>
      <div className="wm-mdraw-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="wm-mdraw" role="dialog" aria-modal="true" aria-label={`${title} — quick access`}>
        <header className="wm-mdraw__head">
          <div>
            <span className="wm-mdraw__eyebrow">Super master · quick access</span>
            <strong className="wm-mdraw__title">{title}</strong>
            <span className="wm-mdraw__sub">{sub}</span>
          </div>
          <button type="button" className="wm-mdraw__close" onClick={onClose} aria-label="Close quick access">
            <i className="bi bi-x-lg" />
          </button>
        </header>
        <nav className="wm-mdraw__tabs" aria-label="Quick access tabs">
          {tabs.map((t) => (
            <button key={t.id} type="button" className={`wm-mdraw-tab${active === t.id ? " is-active" : ""}`} onClick={() => setActive(t.id)}>
              <i className={`bi ${t.icon}`} aria-hidden="true" /> {t.label}
            </button>
          ))}
        </nav>
        <div className="wm-mdraw__body">{children}</div>
        {toast ? <div className="wm-mdraw-toast">{toast}</div> : null}
      </aside>
    </>
  );
}

function useDrawerTabs(tabs: { id: string; label: string; icon: string; content: ReactNode }[]) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  return { frame: { tabs: tabs.map(({ id, label, icon }) => ({ id, label, icon })), active, setActive }, content: tabs.find((t) => t.id === active)?.content };
}

function useSharedCtx(cfg: Omit<SharedCtx, "dash"> & { dash?: MasterDash }): SharedCtx {
  return { ...(cfg as SharedCtx), dash: cfg.dash ?? "jobs" };
}

function buildSharedTabs(ctx: SharedCtx, integrityExtra: { prompts: ReturnType<typeof useVerifyPrompts>; devices: ReactNode; go: (p: string) => void }) {
  const { pending: prompts, act } = integrityExtra.prompts;
  const shared = [
    { id: "calendar", label: "Calendar", icon: "bi-calendar3", content: <CalendarTab ctx={ctx} /> },
    { id: "pending", label: "Pending matters", icon: "bi-hourglass-split", content: <PendingTab ctx={ctx} /> },
    { id: "time", label: "Time & durations", icon: "bi-clock", content: <TimeTab ctx={ctx} /> },
    { id: "safety", label: "Countries & safety", icon: "bi-globe-africa", content: <SafetyTab ctx={ctx} /> },
  ];
  const integrityContent = (
    <>
      {prompts.length > 0 && <p className="wm-mdraw-note">Quick security checks — confirm or fix in one tap:</p>}
      {prompts.map((p) => (
        <div key={p.id} className="wm-mdraw-verify">
          <div className="wm-mdraw-verify__main">
            <i className={`bi ${p.icon}`} aria-hidden="true" />
            <div>
              <strong>{p.title}</strong>
              <span>{p.body}</span>
            </div>
          </div>
          <div className="wm-mdraw-verify__actions">
            <button type="button" className="wm-mdraw-btn" onClick={() => act(p, true)}>{p.yes}</button>
            <button type="button" className="wm-mdraw-btn wm-mdraw-btn--alt" onClick={() => act(p, false)}>{p.no}</button>
          </div>
        </div>
      ))}
      {integrityExtra.devices}
      <Row icon="bi-box-arrow-up-right" title="Open full account settings" sub="Change number, password, PIN and sessions" onGo={() => integrityExtra.go(ctx.dash === "finance" ? "/finance/settings" : ctx.dash === "recruiter" ? "/recruiter/settings" : ctx.dash === "admin" ? "/admin/settings" : "/app/settings")} />
    </>
  );
  return { shared: [...shared, { id: "integrity", label: "Account integrity", icon: "bi-shield-check", content: integrityContent }] };
}

/* -------------------------------------------------------------- JOBS (6) */

function JobsMaster({ onClose, memberId, onNavigate }: { open: boolean; onClose: () => void; memberId: string | null; onNavigate?: (p: string) => void }) {
  const now = useNow();
  const go = (p: string) => { onClose(); (onNavigate ?? ((path: string) => { window.location.href = path; }))(p); };
  const ctx = useSharedCtx({
    now,
    events: [
      { date: "2026-12-19", label: "Employer interview · Al Maha Group (video)", icon: "bi-camera-video", tone: "info" },
      { date: "2026-12-22", label: "Medical test · IOM Nairobi", icon: "bi-heart-pulse", tone: "warn" },
      { date: "2026-12-24", label: "Contract offer deadline", icon: "bi-file-earmark-check", tone: "bad" },
      { date: "2027-01-08", label: "Pre-departure training begins", icon: "bi-mortarboard", tone: "info" },
      { date: "2027-01-15", label: "Deployment · flight QR1342", icon: "bi-airplane", tone: "ok" },
    ],
    pending: [
      { icon: "bi-file-earmark-check", title: "Sign contract addendum (WM-CT-1042)", sub: "Employer countersigned — waiting on you since 16 Dec", chip: <Chip tone="bad">action</Chip>, go: () => go("/app/contracts") },
      { icon: "bi-upload", title: "Upload renewed police clearance", sub: "Current certificate expires in 41 days", chip: <Chip tone="warn">docs</Chip>, go: () => go("/app/documents") },
      { icon: "bi-activity", title: "Application in step 3 of 5", sub: "Al Maha Group · safety officer — medical booked", chip: <Chip tone="info">in flight</Chip>, go: () => go("/app/status") },
    ],
    durations: [
      { icon: "bi-person-vcard", label: "Passport (BK…8241)", value: "Valid · biometric", until: "2031-08-14" },
      { icon: "bi-airplane", label: "Work visa — Qatar (2-yr employment)", value: "Active", until: "2028-01-14" },
      { icon: "bi-card-checklist", label: "Work permit card", value: "Issued 15 Jan 2026", until: "2027-11-30" },
      { icon: "bi-heart-pulse", label: "Medical certificate (Gulf-approved)", value: "Fit · original with agency", until: "2027-03-05" },
      { icon: "bi-ui-checks-grid", label: "Contract term", value: "24 months · month 11 of 24", until: "2028-02-15" },
    ],
    go,
  });
  const prompts = useVerifyPrompts("jobs", go);
  const { shared } = buildSharedTabs(ctx, {
    prompts,
    go,
    devices: (
      <>
        <Stat icon="bi-laptop" label="This device" value="Chrome · Nairobi, KE" hint="Current session · 2FA app installed" tone="ok" />
        <Stat icon="bi-phone" label="Safari · iPhone" value="Mombasa, KE" hint="Last seen 3 days ago · trusted" tone="ok" />
        <Stat icon="bi-shield-exclamation" label="Credential-leak sweep" value="No leaks found" hint="Last sweep 2 Dec 2026 · pwned-checker v3" tone="ok" />
        <Stat icon="bi-key" label="Password health" value="Strong · changed 92 days ago" hint="Next rotation reminder in 88 days" tone="ok" />
      </>
    ),
  });
  const tabs = [
    ...shared,
    {
      id: "assist", label: "Work quick-assist", icon: "bi-lightning-charge",
      content: (
        <>
          <div className="wm-mdraw-grid">
            <Stat icon="bi-briefcase" label="Saved jobs" value="6" hint="2 match your safety-officer profile" />
            <Stat icon="bi-activity" label="Applications" value="1 in flight" hint="Step 3 of 5 · medical booked" />
            <Stat icon="bi-ui-checks-grid" label="Active contracts" value="1" hint="WM-CT-1042 · awaiting your signature" tone="warn" />
            <Stat icon="bi-cash-coin" label="Next payout" value="KES 24,500" hint="15 Jan · First-Month-Cover cleared" tone="ok" />
          </div>
          <p className="wm-mdraw-note">Jump straight to the busiest corners of your dashboard:</p>
          <Row icon="bi-speedometer2" title="Command center" sub="Alerts, schedule and today's focus" onGo={() => go("/app")} />
          <Row icon="bi-folder2-open" title="Documents vault" sub="Track expiry of passports, permits and certificates" onGo={() => go("/app/documents")} />
          <Row icon="bi-chat-dots" title="Messages" sub="Employer & recruiter threads" onGo={() => go("/app/communications")} />
        </>
      ),
    },
  ];
  const { frame, content } = useDrawerTabs(tabs);
  return (
    <DrawerFrame title="Jobs & Services" sub={`Command console · ${memberId ?? "guest"}`} {...frame} onClose={onClose}>
      {content}
    </DrawerFrame>
  );
}

/* ----------------------------------------------------------- FINANCE (10) */

function FinanceMaster({ onClose, onNavigate }: { open: boolean; onClose: () => void; onNavigate?: (p: string) => void }) {
  const now = useNow();
  const go = (p: string) => { onClose(); (onNavigate ?? ((path: string) => { window.location.href = path; }))(p); };
  const ctx = useSharedCtx({
    dash: "finance" as MasterDash,
    now,
    events: [
      { date: "2027-01-14", label: "Loan instalment KES 15,000 · Equity standing order", icon: "bi-calendar2-check", tone: "warn" },
      { date: "2027-01-01", label: "SOS fund contribution KES 1,500", icon: "bi-heart-pulse", tone: "info" },
      { date: "2026-12-28", label: "Salary advance disbursement", icon: "bi-cash-coin", tone: "ok" },
      { date: "2027-01-31", label: "Statement · December closes", icon: "bi-file-earmark-text", tone: "info" },
    ],
    pending: [
      { icon: "bi-calendar2-check", title: "January instalment KES 15,000", sub: "Due 14 Jan · balance after: KES 122,750", chip: <Chip tone="warn">due</Chip>, go: () => go("/finance/repayment") },
      { icon: "bi-bank", title: "Review linked Equity ••••4190", sub: "First-use review pending since 9 Dec", chip: <Chip tone="bad">review</Chip>, go: () => go("/finance/linked") },
      { icon: "bi-chat-dots", title: "2 unread finance-officer threads", sub: "Repayment schedule · Treasury desk", chip: <Chip tone="info">comms</Chip>, go: () => go("/finance/communications") },
    ],
    durations: [
      { icon: "bi-bank2", label: "Loan WM-LN-4471 (12 months)", value: "KES 137,750 outstanding", until: "2027-11-14" },
      { icon: "bi-heart-pulse", label: "SOS fund tier · Full Repatriation", value: "Active · KES 84,600 pool", until: "2027-12-31" },
      { icon: "bi-wallet2", label: "Virtual account (Equity ••••4190)", value: "Active · collections on", until: "2027-06-30" },
    ],
    go,
  });
  const prompts = useVerifyPrompts("finance", go);
  const { shared } = buildSharedTabs(ctx, {
    prompts,
    go,
    devices: (
      <>
        <Stat icon="bi-laptop" label="This device" value="Chrome · Nairobi, KE" hint="PIN-protected session · current" tone="ok" />
        <Stat icon="bi-phone" label="M-Pesa linked line" value="+254 722 ••• 402" hint="B2C callbacks verified 11 Dec" tone="ok" />
        <Stat icon="bi-shield-exclamation" label="Leak & fraud sweep" value="Clean" hint="No credential hits · no suspicious callbacks" tone="ok" />
        <Stat icon="bi-shield-lock" label="Transaction PIN" value="Set · re-prompt every 15 min" hint="Overshoot limit KES 70,000/day" tone="ok" />
      </>
    ),
  });
  const moneyTabs = [
    {
      id: "money-cal", label: "Money calendar", icon: "bi-calendar2-week",
      content: (
        <>
          <MonthCalendar events={ctx.events} onGo={() => go("/finance")} />
          <Row icon="bi-arrow-left-right" title="See all transactions" sub="Every in/out movement with running balance" onGo={() => go("/finance/transactions")} />
        </>
      ),
    },
    {
      id: "money-pending", label: "Money pending", icon: "bi-hourglass",
      content: (
        <>
          <div className="wm-mdraw-grid">
            <Stat icon="bi-wallet2" label="Wallet balance" value="KES 18,450" tone="ok" />
            <Stat icon="bi-bank2" label="Loan outstanding" value="KES 137,750" tone="warn" />
            <Stat icon="bi-heart-pulse" label="SOS pool share" value="KES 84,600" />
            <Stat icon="bi-box-arrow-in-down" label="Next inflow" value="KES 28,500 · 28 Dec" hint="Salary advance disbursement" />
          </div>
          <Row icon="bi-calendar2-check" title="Pay January instalment early" sub="KES 15,000 · Equity ••••4190 standing order" right={<Chip tone="warn">due 14 Jan</Chip>} onGo={() => go("/finance/repayment")} />
          <Row icon="bi-box-arrow-up-right" title="1 withdrawal pending review" sub="KES 5,000 to M-Pesa · compliance check" right={<Chip tone="info">review</Chip>} onGo={() => go("/finance/withdrawals")} />
          <Row icon="bi-box-arrow-in-down" title="2 deposits awaiting reconciliation" sub="M-Pesa B2C callbacks · auto-matched nightly" onGo={() => go("/finance/deposits")} />
        </>
      ),
    },
    {
      id: "loan-durations", label: "Loan durations", icon: "bi-bar-chart-steps",
      content: (
        <>
          <Bar pct={31} label="WM-LN-4471 repaid (4 of 12 instalments)" />
          <Bar pct={82} label="SOS fund tier progress (Full Repatriation)" />
          <Bar pct={64} label="December budget consumed (KES 18,450 of ~29,000)" />
          <p className="wm-mdraw-note">Fixed dates so nothing surprises you:</p>
          <Stat icon="bi-calendar2-check" label="Next instalment" value="14 Jan 2027" hint="KES 15,000 · auto-debit 08:00 EAT" tone="warn" />
          <Stat icon="bi-flag" label="Loan fully settled by" value="14 Nov 2027" hint="9 instalments remaining" />
          <Stat icon="bi-arrow-repeat" label="Standing order renewal" value="Auto-renews 10 Jan" hint="Equity mandate ••••4190" />
        </>
      ),
    },
    {
      id: "fin-integrity", label: "Financial integrity", icon: "bi-piggy-bank",
      content: (
        <>
          <Stat icon="bi-person-vcard" label="KYC tier" value="Tier 2 · verified" hint="ID + KRA PIN on file · allows KES 70k/day" tone="ok" />
          <Stat icon="bi-bank" label="Linked accounts" value="2 linked · 1 needs review" hint="Equity ••••4190 (review) · M-Pesa OK" tone="warn" />
          <Stat icon="bi-shield-check" label="Ledger reconciliation" value="Balanced · no exception" hint="WM-LED-007118 · treasury co-signed 10 Dec" tone="ok" />
          <Stat icon="bi-graph-up-arrow" label="Credit standing" value="Good · 4/4 on-time" hint="Rate unlock at 8 consecutive on-time" />
          <Row icon="bi-sliders" title="Limits, mandates & statements" sub="Adjust daily limits or export signed statements" onGo={() => go("/finance/settings")} />
        </>
      ),
    },
    {
      id: "money-safety", label: "Money safety", icon: "bi-safe",
      content: (
        <>
          <Stat icon="bi-shield-exclamation" label="Fraud watch" value="0 flagged movements" hint="Rules: odd-hour debits, new beneficiaries, SIM swaps" tone="ok" />
          <Stat icon="bi-phone-vibrate" label="SIM-swap guard" value="Active" hint="Any line change freezes payouts for 24h" tone="ok" />
          <Stat icon="bi-broadcast" label="Corridor coverage" value="M-Pesa in 4 of 5 neighbours" hint="Uganda, Tanzania, Rwanda live · Ethiopia pending" />
          <p className="wm-mdraw-note">If money leaves your account and you did not approve it — press SOS above, then freeze the wallet:</p>
          <Row icon="bi-snow" title="Freeze wallet now" sub="Stops all debits instantly; unfreeze with PIN" right={<Chip tone="bad">emergency</Chip>} onGo={() => go("/finance/wallet")} />
          <Row icon="bi-life-preserver" title="SOS fund & repatriation cover" sub="What the fund pays for and how claims run" onGo={() => go("/finance/sos-fund")} />
        </>
      ),
    },
  ];
  const tabs = [...shared, ...moneyTabs];
  const { frame, content } = useDrawerTabs(tabs);
  return (
    <DrawerFrame title="Financial dashboard" sub="Money console · Oscar Kipkania" {...frame} onClose={onClose}>
      {content}
    </DrawerFrame>
  );
}

/* --------------------------------------------------------- RECRUITER (6) */

function RecruiterMaster({ onClose, onNavigate }: { open: boolean; onClose: () => void; onNavigate?: (p: string) => void }) {
  const now = useNow();
  const [pipeline, setPipeline] = useState<{ solid: number; pending: number; docs: number; commissions: number; sweepable: number } | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      import("@/recruiter-dashboard/services/recruiterService").then((m) => Promise.all([m.recruiterService.listRecruits(), m.recruiterService.listCommissions()] as const)),
    ])
      .then(([[recruits, commissions]]) => {
        if (!alive) return;
        setPipeline({
          solid: recruits.filter((r) => r.status === "active" || r.status === "onboarded").length,
          pending: recruits.filter((r) => r.status === "new" || r.status === "pending").length,
          docs: recruits.filter((r) => r.status === "pending").length,
          commissions: commissions.reduce((s, c) => s + c.amountKes, 0),
          sweepable: commissions.filter((c) => c.status === "credited").length,
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  const go = (p: string) => { onClose(); onNavigate?.(p); };
  const ctx = useSharedCtx({
    dash: "recruiter" as MasterDash,
    now,
    events: [
      { date: "2026-12-19", label: "Interview · Faith Chebet (Kilimani hostels)", icon: "bi-people", tone: "info" },
      { date: "2026-12-21", label: "Document collection · Nakuru cohort", icon: "bi-folder2-open", tone: "warn" },
      { date: "2026-12-31", label: "Commission sweep cutoff", icon: "bi-cash-stack", tone: "bad" },
      { date: "2027-01-05", label: "Ground-team briefing · R-2 command", icon: "bi-mic", tone: "info" },
    ],
    pending: [
      { icon: "bi-people", title: "3 recruits awaiting document upload", sub: "Nakuru cohort · nudges not yet sent", chip: <Chip tone="warn">chase</Chip>, go: () => go("/recruiter/recruits") },
      { icon: "bi-cash-stack", title: "Commission sweep available", sub: "Cleared commissions ready to move to wallet", chip: <Chip tone="ok">money</Chip>, go: () => go("/recruiter/wallet") },
      { icon: "bi-share-fill", title: "2 referrals inactive 14+ days", sub: "Nudge by WhatsApp/SMS or flag for fraud review", chip: <Chip tone="bad">at risk</Chip>, go: () => go("/recruiter/referrals") },
    ],
    durations: [
      { icon: "bi-person-badge", label: "Recruiter licence (WORKMO ground)", value: "Active · tier silver", until: "2027-09-30" },
      { icon: "bi-arrow-repeat", label: "Referral code validity", value: "Rotates quarterly", until: "2026-12-31" },
      { icon: "bi-cash-stack", label: "Next commission sweep window", value: "Opens 1 Jan · closes 31 Jan", until: "2027-01-31" },
    ],
    go,
  });
  const prompts = useVerifyPrompts("recruiter", go);
  const { shared } = buildSharedTabs(ctx, {
    prompts,
    go,
    devices: (
      <>
        <Stat icon="bi-laptop" label="This device" value="Chrome · Nakuru, KE" hint="Current session · recruiter licence bound" tone="ok" />
        <Stat icon="bi-phone" label="Registered line" value="+254 711 ••• 956" hint="Recruit callbacks & OTPs land here" tone="ok" />
        <Stat icon="bi-shield-exclamation" label="Leak sweep" value="No leaks found" hint="Checked 2 Dec · recruiter credentials clean" tone="ok" />
        <Stat icon="bi-key" label="Password health" value="Strong · 92 days old" hint="Rotation reminder in 88 days" tone="ok" />
      </>
    ),
  });
  const tabs = [
    ...shared,
    {
      id: "pipeline", label: "Pipeline & commissions", icon: "bi-diagram-3",
      content: (
        <>
          <div className="wm-mdraw-grid">
            <Stat icon="bi-people-fill" label="Solid recruits" value={pipeline ? String(pipeline.solid) : "…"} hint="Earning recurring commission" tone="ok" />
            <Stat icon="bi-hourglass-split" label="In onboarding" value={pipeline ? String(pipeline.pending) : "…"} hint="Docs, contracts and verification" tone="warn" />
            <Stat icon="bi-cash-coin" label="Commissions (KES)" value={pipeline ? pipeline.commissions.toLocaleString("en-KE") : "…"} hint={`${pipeline?.sweepable ?? 0} entries ready to sweep`} />
            <Stat icon="bi-share-fill" label="Referral ledger" value="Live" hint="Sweeps, audit trail and fraud flags" />
          </div>
          <Row icon="bi-people" title="Users recruited" sub="Chase pending docs, nudge, or flag fraud" onGo={() => go("/recruiter/recruits")} />
          <Row icon="bi-wallet2" title="Payment wallet" sub="Payouts, ledger and tax stubs" onGo={() => go("/recruiter/wallet")} />
          <Row icon="bi-share-fill" title="Referrals" sub="Invites, activation and sweeps" onGo={() => go("/recruiter/referrals")} />
          <Row icon="bi-journal-text" title="Records & logs" sub="Full audit trail of your recruiter actions" onGo={() => go("/recruiter/logs")} />
        </>
      ),
    },
  ];
  const { frame, content } = useDrawerTabs(tabs);
  return (
    <DrawerFrame title="Recruiter portal" sub="Ground-team console · pipeline live" {...frame} onClose={onClose}>
      {content}
    </DrawerFrame>
  );
}

/* ------------------------------------------------------------ ADMIN (10) */

export interface AdminStats {
  unread: number;
  pendingReq: number;
  recruiters: number;
  recruits: number;
  commissionsKes: number;
  payoutsPending: number;
}

function AdminMaster({ onClose, onNavigate, stats }: { open: boolean; onClose: () => void; onNavigate?: (p: string) => void; stats: AdminStats | null }) {
  const now = useNow();
  const go = (p: string) => { onClose(); onNavigate?.(p); };

  const ctx = useSharedCtx({
    dash: "admin" as MasterDash,
    now,
    events: [
      { date: "2026-12-19", label: "Weekly ops review · Nairobi HQ", icon: "bi-kanban", tone: "info" },
      { date: "2026-12-20", label: "Recruiter licence audit deadline", icon: "bi-person-badge", tone: "warn" },
      { date: "2026-12-24", label: "Q1 payout run · treasury sign-off", icon: "bi-cash-stack", tone: "bad" },
      { date: "2027-01-02", label: "SOS drill · all counties", icon: "bi-exclamation-octagon", tone: "warn" },
    ],
    pending: [
      { icon: "bi-file-earmark-text", title: `${stats?.pendingReq ?? 0} access requests pending`, sub: "Teams & RBAC · approve or deny with audit note", chip: <Chip tone="warn">RBAC</Chip>, go: () => go("/admin/teams") },
      { icon: "bi-file-earmark-text", title: "24 applications awaiting verification", sub: "Oldest queued 6 h ago · SLA 24 h", chip: <Chip tone="bad">SLA</Chip>, go: () => go("/admin/applications") },
      { icon: "bi-exclamation-octagon", title: "2 active SOS incidents", sub: "Qatar (critical) · UAE (medium) — agents assigned", chip: <Chip tone="bad">SOS</Chip>, go: () => go("/admin/sos") },
      { icon: "bi-megaphone", title: `${stats?.unread ?? 0} unread ops notices`, sub: "Broadcast digest weekly on Fridays", chip: <Chip tone="info">comms</Chip>, go: () => go("/admin/comms") },
    ],
    durations: [
      { icon: "bi-shield-lock", label: "Super-admin session hard-limit", value: "Re-auth every 8 h", until: "2027-12-31" },
      { icon: "bi-person-badge", label: "Recruiter licences under audit", value: `${stats?.recruiters ?? "—"} on file`, until: "2026-12-20" },
      { icon: "bi-graph-up-arrow", label: "Q1 reporting window", value: "Opens 2 Jan · closes 31 Jan", until: "2027-01-31" },
    ],
    go,
  });
  const prompts = useVerifyPrompts("admin", go);
  const { shared } = buildSharedTabs(ctx, {
    prompts,
    go,
    devices: (
      <>
        <Stat icon="bi-laptop" label="This session" value="Chrome · Nairobi HQ · Super Admin" hint="Hard limit 8 h · re-auth with 2FA 493021" tone="ok" />
        <Stat icon="bi-phone" label="Ops standby line" value="+254 700 ••• 019" hint="Escalation tree: L1 → county lead → you" tone="ok" />
        <Stat icon="bi-shield-exclamation" label="Credential-leak sweep (all staff)" value="No leaks found" hint="44 accounts checked · 2 Dec 2026" tone="ok" />
        <Stat icon="bi-key" label="Password policy" value="Enforced · 90-day rotation" hint="12 chars min · breached-list check on" tone="ok" />
      </>
    ),
  });
  const adminTabs = [
    {
      id: "approvals", label: "Approvals queue", icon: "bi-check2-square",
      content: (
        <>
          <div className="wm-mdraw-grid">
            <Stat icon="bi-file-earmark-text" label="Applications" value="24 queued" hint="SLA 24 h · oldest 6 h" tone="warn" />
            <Stat icon="bi-diagram-3" label="Access requests" value={stats ? `${stats.pendingReq} pending` : "…"} hint="Teams & RBAC" tone={stats && stats.pendingReq > 0 ? "bad" : "ok"} />
            <Stat icon="bi-file-earmark-lock" label="Contracts to countersign" value="3" hint="Employer-side pending" />
            <Stat icon="bi-bank2" label="Loan co-signs" value="2" hint="Treasury waits on you" tone="warn" />
          </div>
          <Row icon="bi-file-earmark-text" title="Open applications queue" onGo={() => go("/admin/applications")} />
          <Row icon="bi-diagram-3" title="Teams & access requests" onGo={() => go("/admin/teams")} />
          <Row icon="bi-file-earmark-lock" title="Contracts desk" onGo={() => go("/admin/contracts")} />
          <Row icon="bi-bank2" title="Loans & co-sign" onGo={() => go("/admin/loans")} />
        </>
      ),
    },
    {
      id: "sessions", label: "Sessions & time", icon: "bi-clock",
      content: (
        <>
          <div className="wm-mdraw-hero">
            <span className="wm-mdraw-hero__clock">{eatTime(now)}</span>
            <span className="wm-mdraw-hero__sub">{eatDate(now)} · server TZ Africa/Nairobi (UTC+3) · NTP synced</span>
          </div>
          <Stat icon="bi-activity" label="Platform uptime" value="99.98% · 30 days" hint="Last incident 23 Nov · 4 min · payout retries" tone="ok" />
          <Stat icon="bi-people" label="Active sessions" value="37 staff · 1,204 members" hint="Peak today 14:05 EAT" />
          <Stat icon="bi-shield-lock" label="2FA coverage" value="31 of 44 staff enrolled" hint="Target 100% by 15 Jan — chase 13 in Teams" tone="warn" />
          <Row icon="bi-diagram-3" title="Force sign-out & session policy" sub="Per-role session limits in Teams & RBAC" onGo={() => go("/admin/teams")} />
        </>
      ),
    },
    {
      id: "rbac", label: "RBAC & access", icon: "bi-shield-fill-check",
      content: (
        <>
          <Stat icon="bi-shield-fill-check" label="Roles live" value="4 lenses · hidden-not-disabled" hint="Super / finance / jobs / recruiter scopes" tone="ok" />
          <Stat icon="bi-diagram-3" label="Team members" value="44 staff" hint="13 pending 2FA enrolment" tone="warn" />
          <Stat icon="bi-journal-text" label="Guardrails" value="Money actions double-keyed" hint="Demo 2FA code 493021 for money moves" />
          <Row icon="bi-shield-check" title="Compliance centre" sub="Licences, audits and policy attestations" onGo={() => go("/admin/compliance")} />
          <Row icon="bi-sliders" title="Admin settings" sub="Roles, keys and platform switches" onGo={() => go("/admin/settings")} />
        </>
      ),
    },
    {
      id: "secops", label: "Security & devices", icon: "bi-hdd-network",
      content: (
        <>
          <Stat icon="bi-hdd-network" label="Devices on platform" value="61 known · 2 new today" hint="New devices quarantined until 2FA" tone="ok" />
          <Stat icon="bi-shield-exclamation" label="Anomaly watch" value="0 open" hint="Rules: off-hours exports, bulk PII, odd geos" tone="ok" />
          <Stat icon="bi-key" label="Credential sweep" value="Clean · 44 accounts" hint="Breached-password list check nightly" tone="ok" />
          <Row icon="bi-journal-text" title="Audit trail" sub="Every sensitive action, actor and reason" onGo={() => go("/admin/reports")} />
        </>
      ),
    },
    {
      id: "sos", label: "SOS oversight", icon: "bi-exclamation-octagon",
      content: (
        <>
          <Stat icon="bi-exclamation-octagon" label="Active incidents" value="2" hint="Qatar · critical · agent ETA 40 min" tone="bad" />
          <Stat icon="bi-telephone" label="Hotlines" value="999 / 112 · WORKMO bridge" hint="Escalation L1 → county → super admin" />
          <Stat icon="bi-heart-pulse" label="SOS fund pool" value="KES 84,600" hint="Full Repatriation tier · 1 claim open" tone="warn" />
          <Row icon="bi-broadcast" title="Open SOS command (AD-9)" sub="Live map, incident feed, assign agents" right={<Chip tone="bad">live</Chip>} onGo={() => go("/admin/sos")} />
          <Row icon="bi-cash-stack" title="Finance lens for claims" sub="Approve SOS disbursements" onGo={() => go("/admin/finance")} />
        </>
      ),
    },
    {
      id: "money", label: "Money oversight", icon: "bi-cash-stack",
      content: (
        <>
          <div className="wm-mdraw-grid">
            <Stat icon="bi-cash-stack" label="Commissions ledger" value={stats ? `KES ${stats.commissionsKes.toLocaleString("en-KE")}` : "…"} hint="This month, all recruiters" />
            <Stat icon="bi-bank2" label="Loan book" value="312 active" hint="4 overdue · auto-reminders on" tone="warn" />
            <Stat icon="bi-safe2" label="Treasury float" value="Healthy" hint="Coverage 1.4× next payout run" tone="ok" />
            <Stat icon="bi-arrow-repeat" label="Pending payouts" value={stats ? String(stats.payoutsPending) : "…"} hint="Next run 24 Dec" />
          </div>
          <Row icon="bi-cash-stack" title="Finance command" onGo={() => go("/admin/finance")} />
          <Row icon="bi-bank2" title="Loans" onGo={() => go("/admin/loans")} />
          <Row icon="bi-safe2" title="Treasury" onGo={() => go("/admin/treasury")} />
          <Row icon="bi-graph-up-arrow" title="Reports & exports" onGo={() => go("/admin/reports")} />
        </>
      ),
    },
    {
      id: "regions", label: "Regions & counties", icon: "bi-geo-alt",
      content: (
        <>
          <Stat icon="bi-geo-alt" label="Coverage" value="47 counties" hint="Top: Nairobi, Kiambu, Nakuru, Mombasa, Bungoma" tone="ok" />
          <Stat icon="bi-airplane" label="Corridors" value="KE → QA · AE · RW · TZ" hint="Ethiopia corridor under review (advisory)" tone="warn" />
          <Stat icon="bi-exclamation-triangle" label="Advisory" value="Somalia — placements suspended" hint="Evacuation protocol drilled quarterly" tone="bad" />
          <Row icon="bi-people" title="Recruiters by county" sub="Licence status and ground performance" onGo={() => go("/admin/recruiters")} />
          <Row icon="bi-briefcase" title="Jobs & employers" sub="Employer licences and active mandates" onGo={() => go("/admin/jobs")} />
        </>
      ),
    },
    {
      id: "comms", label: "Comms & notices", icon: "bi-megaphone",
      content: (
        <>
          <Stat icon="bi-megaphone" label="Unread notices" value={stats ? String(stats.unread) : "…"} hint="Broadcasts, escalations and audit pings" tone={stats && stats.unread > 0 ? "warn" : "ok"} />
          <Stat icon="bi-chat-dots" label="Threads in flight" value="17" hint="6 with recruiters · 11 internal" />
          <Row icon="bi-megaphone" title="Comms centre" sub="Draft, target and schedule broadcasts" onGo={() => go("/admin/comms")} />
          <Row icon="bi-people" title="Clients & contacts" sub="Employer contact book" onGo={() => go("/admin/clients")} />
        </>
      ),
    },
    {
      id: "quick", label: "Quick actions", icon: "bi-lightning-charge",
      content: (
        <>
          <p className="wm-mdraw-note">Every admin page, one tap away:</p>
          <Row icon="bi-speedometer2" title="Command center" onGo={() => go("/admin")} />
          <Row icon="bi-people" title="Clients" onGo={() => go("/admin/clients")} />
          <Row icon="bi-briefcase" title="Jobs" onGo={() => go("/admin/jobs")} />
          <Row icon="bi-file-earmark-text" title="Applications" onGo={() => go("/admin/applications")} />
          <Row icon="bi-file-earmark-lock" title="Contracts" onGo={() => go("/admin/contracts")} />
          <Row icon="bi-cash-stack" title="Finance" onGo={() => go("/admin/finance")} />
          <Row icon="bi-bank2" title="Loans" onGo={() => go("/admin/loans")} />
          <Row icon="bi-safe2" title="Treasury" onGo={() => go("/admin/treasury")} />
          <Row icon="bi-exclamation-octagon" title="SOS command" onGo={() => go("/admin/sos")} />
          <Row icon="bi-person-badge" title="Recruiters" onGo={() => go("/admin/recruiters")} />
          <Row icon="bi-diagram-3" title="Teams & RBAC" onGo={() => go("/admin/teams")} />
          <Row icon="bi-shield-check" title="Compliance" onGo={() => go("/admin/compliance")} />
          <Row icon="bi-megaphone" title="Comms" onGo={() => go("/admin/comms")} />
          <Row icon="bi-graph-up-arrow" title="Reports" onGo={() => go("/admin/reports")} />
          <Row icon="bi-sliders" title="Settings" onGo={() => go("/admin/settings")} />
        </>
      ),
    },
  ];
  const tabs = [...shared, ...adminTabs];
  const { frame, content } = useDrawerTabs(tabs);
  return (
    <DrawerFrame title="Super Admin" sub="Ops command console · Daniel Milimo" {...frame} onClose={onClose}>
      {content}
    </DrawerFrame>
  );
}

function countPendingVerify(): number {
  const matched = readDismissed().filter((d) => d.endsWith("-phone") || d.endsWith("-password") || d.endsWith("-pin")).length;
  return Math.max(0, Math.min(3 - matched, 3));
}

/* convenience: pending-verify dot for the master header button */
export function useMasterPromptCount() {
  return useSyncExternalStore(subscribeVerify, countPendingVerify, () => 0);
}
