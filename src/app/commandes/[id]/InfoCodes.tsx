"use client";

import { useState } from "react";

function CopyChip({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="inline-flex items-center gap-2 text-xs bg-surface border border-border hover:border-gray-500 rounded-lg px-2.5 py-1 font-mono transition-colors group"
      title={`Copier ${label}`}
    >
      <span className="text-muted/60">{label}</span>
      <span className="text-white font-semibold">{value}</span>
      <span className="text-muted group-hover:text-white transition-colors">
        {copied ? "✓" : "⎘"}
      </span>
    </button>
  );
}

export default function InfoCodes({ commandeId, suiviToken }: { commandeId: number; suiviToken: string | null }) {
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      <CopyChip label="Commande #" value={String(commandeId)} />
      {suiviToken && (
        <CopyChip label="Code de suivi" value={suiviToken} />
      )}
    </div>
  );
}
