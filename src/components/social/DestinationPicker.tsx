import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { Check, ChevronDown } from "lucide-react";
import type { Platform } from "@/lib/types";
import { listSocialDestinations, setSocialDestination } from "@/lib/social/social.functions";
import { normalizeLinkedInAuthor } from "@/lib/publishing/platforms";
import { useL, useLocale, type Locale } from "@/lib/i18n";

const LABEL: Partial<Record<Platform, string>> = {
  facebook: "Facebook Page",
  instagram: "Instagram account",
  linkedin: "LinkedIn author",
};

/** French label and its gender, so the sentences around it agree. */
const LABEL_FR: Partial<Record<Platform, { name: string; fem: boolean }>> = {
  facebook: { name: "Page Facebook", fem: true },
  instagram: { name: "compte Instagram", fem: false },
  linkedin: { name: "auteur LinkedIn", fem: false },
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const FOCUSABLE = 'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])';

function emptyHint(platform: Platform, locale: Locale): string {
  const fr = locale === "fr";
  if (platform === "facebook") {
    if (fr)
      return "Aucune Page Facebook trouvée. Lors de la connexion Facebook, choisissez « Modifier l’accès » et activez au moins une Page, puis cliquez sur Synchroniser sur ce compte.";
    return "No Facebook Pages found. During the Facebook login, choose “Edit access” and enable at least one Page, then click Sync on this account.";
  }
  if (platform === "instagram") {
    if (fr)
      return "Aucun compte Instagram trouvé. Pour publier sur Instagram, il faut un compte Instagram professionnel ou créateur relié à une Page Facebook que vous gérez. Reliez-en un, puis cliquez sur Synchroniser sur ce compte.";
    return "No Instagram account found. Instagram publishing needs an Instagram Business/Creator account linked to a Facebook Page you manage. Link one, then click Sync on this account.";
  }
  if (platform === "linkedin") {
    if (fr)
      return "Aucun auteur trouvé. Actualisez le compte, ou saisissez ci-dessous l’identifiant d’une page entreprise pour publier en son nom.";
    return "No author found. Refresh the account, or enter a company page id below to post as a company page.";
  }
  return fr
    ? "Cette connexion n’a renvoyé aucune destination."
    : "This connection returned no destinations.";
}

/**
 * Lets the team pick the concrete destination a connected account publishes to
 * (e.g. a specific Facebook Page). Without a selection a Facebook account
 * cannot publish, so this is required before publishing.
 */
export function DestinationPicker({
  accountId,
  platform,
  currentName,
  onChanged,
}: {
  accountId: string;
  platform: Platform;
  currentName: string | null;
  onChanged: () => void;
}) {
  const L = useL();
  const locale = useLocale();
  const load = useServerFn(listSocialDestinations);
  const save = useServerFn(setSocialDestination);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: string; name: string }[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState("");
  const [manualEnabled, setManualEnabled] = useState(false);
  const [manualHint, setManualHint] = useState<string | null>(null);

  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const label = LABEL[platform] ?? "Destination";
  const fr = LABEL_FR[platform] ?? { name: "destination", fem: true };
  const frThe = `${fr.fem ? "la" : "le"} ${fr.name}`;
  const frCap = capitalize(fr.name);
  const frE = fr.fem ? "e" : "";

  // Move focus into the dialog on open, and restore it to the trigger on close.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      focusables?.[0]?.focus();
    } else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  function onOverlayKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      // Blocked while saving so a failed save is not silently hidden.
      if (!busy) setOpen(false);
      return;
    }
    if (e.key !== "Tab") return;
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey) {
      if (active === first || !panelRef.current?.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  async function openPicker() {
    setOpen(true);
    setLoading(true);
    setManual("");
    setManualEnabled(false);
    setManualHint(null);
    try {
      const res = await load({ data: { accountId } });
      setItems(res.destinations ?? []);
      setSelected(res.selected ?? null);
      const extras = res as { manual?: boolean; manualHint?: string | null };
      setManualEnabled(Boolean(extras.manual));
      setManualHint(extras.manualHint ?? null);
      if ((res.destinations ?? []).length === 0 && !extras.manual) {
        toast.message(
          L(
            `No ${label} found for this connection.`,
            `Aucun${frE} ${fr.name} trouvé${frE} pour cette connexion.`,
          ),
        );
      }
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  async function choose(d: { id: string; name: string }) {
    setBusy(true);
    try {
      await save({ data: { accountId, destinationId: d.id, destinationName: d.name } });
      toast.success(L(`${label} saved`, `${frCap} enregistré${frE}`));
      setOpen(false);
      onChanged();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        onClick={openPicker}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist"
        title={L(`Choose the ${label}`, `Choisir ${frThe}`)}
      >
        <span className="max-w-[10rem] truncate">
          {currentName
            ? L(`${label}: ${currentName}`, `${frCap} : ${currentName}`)
            : L(`Select ${label}`, `Choisir ${frThe}`)}
        </span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="tw-modal-backdrop fixed inset-0 z-[80] flex items-end justify-center bg-ink/45 backdrop-blur-[3px] sm:items-center sm:p-4"
          onClick={() => !busy && setOpen(false)}
          onKeyDown={onOverlayKeyDown}
        >
          <div
            ref={panelRef}
            className="tw-modal max-h-[88vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(34,34,34,0.45)] sm:max-w-sm sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pb-3 pt-6">
              <p className="text-[13px] text-slate">{L(`Choose ${label}`, `Choisir ${frThe}`)}</p>
              <h3 id={titleId} className="font-display text-[1.45rem] leading-tight text-ink">
                {L("Publishing destination", "Destination de publication")}
              </h3>
            </div>

            {loading ? (
              <div className="space-y-2 px-6 pb-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-[16px] bg-canvas" />
                ))}
              </div>
            ) : (
              <>
                {items.length === 0 ? (
                  <p className="mx-6 rounded-[14px] bg-canvas px-3.5 py-3 text-[13px] text-ink-2">
                    {emptyHint(platform, locale)}
                  </p>
                ) : (
                  <ul className="space-y-2 px-6">
                    {items.map((d) => (
                      <li key={d.id}>
                        <button
                          disabled={busy}
                          onClick={() => choose(d)}
                          className={`flex w-full items-center justify-between gap-3 rounded-[16px] border px-3.5 py-3 text-left transition-colors disabled:opacity-50 ${selected === d.id ? "border-ink bg-white" : "border-mist bg-[#FAFAF8] hover:border-ink/30"}`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-semibold text-ink">
                              {d.name}
                            </span>
                            <span className="block truncate font-mono text-[11px] text-slate">
                              {d.id}
                            </span>
                          </span>
                          {selected === d.id && (
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success-ink text-white">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {manualEnabled && (
                  <div className="mx-6 mt-4 rounded-[18px] border border-mist p-4">
                    <label
                      htmlFor="manual-destination"
                      className="text-[13px] font-semibold text-ink"
                    >
                      {L("Or enter it manually", "Ou saisissez-la à la main")}
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="manual-destination"
                        value={manual}
                        onChange={(e) => setManual(e.target.value)}
                        placeholder={L("e.g. 2414183", "ex. 2414183")}
                        className="h-11 min-w-0 flex-1 rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 text-[14px] outline-none focus:border-ink focus:bg-white"
                      />
                      <button
                        type="button"
                        disabled={busy || !manual.trim()}
                        onClick={() =>
                          choose(
                            platform === "linkedin"
                              ? {
                                  id: normalizeLinkedInAuthor(manual.trim()).urn,
                                  name: manual.trim(),
                                }
                              : { id: manual.trim(), name: manual.trim() },
                          )
                        }
                        className={pillClass("ink", "sm", "shrink-0")}
                      >
                        <span className="tw-pill-label relative whitespace-nowrap">
                          {L("Save", "Enregistrer")}
                        </span>
                        <PillKnob tone="ink" size="sm" icon={Check} />
                      </button>
                    </div>
                    {platform === "linkedin" && manual.trim() && (
                      <p className="mt-2 text-[12px] text-slate">
                        {L("Will save as", "Sera enregistré comme")}{" "}
                        {normalizeLinkedInAuthor(manual.trim()).urn}
                      </p>
                    )}
                    {manualHint && <p className="mt-2 text-[12px] text-slate">{manualHint}</p>}
                  </div>
                )}
              </>
            )}

            <div className="mt-5 flex justify-end border-t border-[#F0EFEB] bg-[#FCFCFB] px-6 py-4">
              <button
                onClick={() => setOpen(false)}
                disabled={busy}
                className="inline-flex h-11 items-center rounded-full bg-[#F0EEEA] px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50"
              >
                {L("Cancel", "Annuler")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
