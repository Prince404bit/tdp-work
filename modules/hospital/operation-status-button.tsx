"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { OperationStatus } from "@prisma/client";

const NEXT_STATUS: Record<string, { label: string; status: OperationStatus; className: string } | null> = {
  SCHEDULED:   { label: "Start",    status: "IN_PROGRESS", className: "bg-violet-600 hover:bg-violet-700" },
  IN_PROGRESS: { label: "Complete", status: "COMPLETED",   className: "bg-emerald-600 hover:bg-emerald-700" },
  COMPLETED:   null,
  CANCELLED:   null,
};

export function OperationStatusButton({ operationId, currentStatus }: { operationId: string; currentStatus: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const next = NEXT_STATUS[currentStatus];
  if (!next) return null;

  async function update() {
    setLoading(true);
    try {
      const res = await fetch(`/api/operations/${operationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next!.status }),
      });
      if (!res.ok) {
        const json = await res.json();
        toast.error("Error", json.error ?? "Update failed");
        return;
      }
      toast.success(next!.status === "IN_PROGRESS" ? "Operation started" : "Operation completed");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" onClick={update} disabled={loading} className={`text-xs h-7 text-white ${next.className}`}>
      {loading ? "..." : next.label}
    </Button>
  );
}
