import { Skeleton } from "@/components/ui/skeleton";

/** Lo que se ve mientras carga una página: misma forma que el contenido. */
function Busy({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy className="flex flex-col gap-6 pt-4 md:pt-8">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function ListSkeleton({ label = "Cargando…", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <Busy label={label}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex gap-3 rounded-2xl border bg-card p-3">
            <Skeleton className="size-16 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2 py-1">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </Busy>
  );
}

export function PlanSkeleton() {
  return (
    <Busy label="Cargando el plan…">
      <Skeleton className="h-8 w-28" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 shrink-0 rounded-2xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      </div>
    </Busy>
  );
}
