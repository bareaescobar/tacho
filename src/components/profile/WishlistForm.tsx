"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveWishlist } from "@/modules/gift-pot/actions";

/** Lista de deseos de cumpleaños: la ve tu gente cuando monta un bote para ti. */
export function WishlistForm({ initial }: { initial: string }) {
  const toast = useTachoToast();
  const [body, setBody] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await saveWishlist(body);
          setError(r.ok ? null : r.message);
          if (r.ok) {
            setSaved(body.trim());
            toast("savedToast");
          }
        });
      }}
    >
      <Label htmlFor="wishlist">Mi lista de deseos</Label>
      <Textarea
        id="wishlist"
        value={body}
        maxLength={1000}
        rows={4}
        placeholder={"Un libro de recetas\nEntradas para un concierto\nNada de calcetines 🙏"}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending || body.trim() === saved}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Guardar lista
        </Button>
        <span className="text-xs text-muted-foreground">{body.length}/1000</span>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}
