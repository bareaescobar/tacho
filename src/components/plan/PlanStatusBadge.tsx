import { Badge } from "@/components/ui/badge";
import { PLAN_STATUS_LABEL, type PlanStatus } from "@/lib/plans/status";

const VARIANT: Record<PlanStatus, "going" | "maybe" | "secondary" | "destructive" | "outline"> = {
  draft: "maybe",
  proposed: "maybe",
  confirmed: "going",
  ongoing: "going",
  done: "secondary",
  cancelled: "destructive",
};

export function PlanStatusBadge({ status }: { status: string }) {
  const s = (status in PLAN_STATUS_LABEL ? status : "draft") as PlanStatus;
  return <Badge variant={VARIANT[s]}>{PLAN_STATUS_LABEL[s]}</Badge>;
}
