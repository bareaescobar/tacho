import { ListSkeleton } from "@/components/layout/LoadingSkeletons";

export default function Loading() {
  return <ListSkeleton label="Cargando tu diario…" rows={4} />;
}
