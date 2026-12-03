import { BrandIcon, type BrandId } from "@/components/twino/brand-icons";
import type { ComponentType } from "react";
import type { Platform } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useL } from "@/lib/i18n";

const BRAND: Record<Platform, BrandId> = {
  instagram: "instagram",
  tiktok: "tiktok",
  facebook: "facebook",
  twitter: "x",
  linkedin: "linkedin",
};

function Mark({ platform, className }: { platform: Platform; className?: string }) {
  return <BrandIcon id={BRAND[platform]} {...(className ? { className } : {})} />;
}

export const PLATFORM_META: Record<
  Platform,
  { label: string; Icon: ComponentType<{ className?: string }>; chip: string; dot: string }
> = {
  instagram: {
    label: "Instagram",
    Icon: (p) => <Mark platform="instagram" {...p} />,
    chip: "",
    dot: "bg-[#E1306C]",
  },
  tiktok: {
    label: "TikTok",
    Icon: (p) => <Mark platform="tiktok" {...p} />,
    chip: "",
    dot: "bg-[#111111]",
  },
  facebook: {
    label: "Facebook",
    Icon: (p) => <Mark platform="facebook" {...p} />,
    chip: "",
    dot: "bg-[#0866FF]",
  },
  twitter: {
    label: "X",
    Icon: (p) => <Mark platform="twitter" {...p} />,
    chip: "",
    dot: "bg-[#111111]",
  },
  linkedin: {
    label: "LinkedIn",
    Icon: (p) => <Mark platform="linkedin" {...p} />,
    chip: "",
    dot: "bg-[#0A66C2]",
  },
};

/** Official mark on a white tile + platform name (design system: logos never redrawn). */
export function PlatformBadge({ platform, className }: { platform: Platform; className?: string }) {
  const meta = PLATFORM_META[platform];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-[12px] font-semibold text-ink shadow-[0_1px_2px_rgba(34,34,34,0.08)] ring-1 ring-mist",
        className,
      )}
    >
      <span className="grid h-6 w-6 place-items-center rounded-full bg-canvas">
        <Mark platform={platform} className="h-3.5 w-3.5" />
      </span>
      {meta.label}
    </span>
  );
}

export function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  return <Mark platform={platform} className={cn("h-4 w-4", className)} />;
}

export type AccountStatus =
  "connected" | "attention_required" | "expired" | "disconnected" | "error";

const STATUS_META: Record<AccountStatus, { label: string; fr: string; cls: string; dot: string }> =
  {
    connected: {
      label: "Connected",
      fr: "Connecté",
      cls: "bg-success-soft text-success-ink",
      dot: "bg-success",
    },
    attention_required: {
      label: "Attention Required",
      fr: "Action requise",
      cls: "bg-pending-soft text-pending-ink",
      dot: "bg-pending",
    },
    expired: {
      label: "Expired",
      fr: "Expiré",
      cls: "bg-coral-soft text-coral-text",
      dot: "bg-coral",
    },
    disconnected: {
      label: "Disconnected",
      fr: "Déconnecté",
      cls: "bg-canvas text-ink-2",
      dot: "bg-slate",
    },
    error: {
      label: "Error",
      fr: "Erreur",
      cls: "bg-danger-soft text-danger-ink",
      dot: "bg-[#D12E4B]",
    },
  };

export function AccountStatusBadge({ status }: { status: string }) {
  const L = useL();
  const meta = STATUS_META[(status as AccountStatus) ?? "error"] ?? STATUS_META.error;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        meta.cls,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {L(meta.label, meta.fr)}
    </span>
  );
}

export function PublishCapabilityBadge({ canPublish }: { canPublish: boolean }) {
  const L = useL();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        canPublish
          ? "bg-emerald-500/15 text-emerald-700"
          : "bg-foreground/10 text-muted-foreground",
      )}
    >
      {canPublish
        ? L("Publishing available", "Publication disponible")
        : L("Publishing unavailable", "Publication indisponible")}
    </span>
  );
}
