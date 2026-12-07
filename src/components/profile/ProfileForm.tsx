"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DISPLAY_NAME_MAX } from "@/lib/profile/schema";
import { saveProfile, type ProfileFormState } from "@/server/profile-actions";

import { compressAvatar } from "./compress-image";
import { UserAvatar } from "./UserAvatar";

type ProfileFormProps = {
  mode: "onboarding" | "edit";
  next?: string;
  defaults: { displayName: string; phone: string | null; avatarUrl: string | null };
  savedLine?: string;
};

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full text-base md:w-auto" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

export function ProfileForm({ mode, next, defaults, savedLine }: ProfileFormProps) {
  const [state, action] = useActionState<ProfileFormState, FormData>(saveProfile, {
    status: "idle",
  });
  const [name, setName] = useState(defaults.displayName);
  const [preview, setPreview] = useState<string | null>(defaults.avatarUrl);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError(null);
    try {
      const blob = await compressAvatar(file);
      setAvatarBlob(blob);
      setRemoveAvatar(false);
      setPreview(URL.createObjectURL(blob));
    } catch (error) {
      console.error("[profile] No se pudo preparar la foto:", error);
      setPhotoError("No hemos podido leer esa foto. Prueba con otra.");
    }
  }

  function submit(formData: FormData) {
    if (avatarBlob) {
      const ext = avatarBlob.type === "image/webp" ? "webp" : "jpg";
      formData.set("avatar", new File([avatarBlob], `avatar.${ext}`, { type: avatarBlob.type }));
    }
    if (removeAvatar) formData.set("removeAvatar", "1");
    action(formData);
  }

  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={submit} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="mode" value={mode} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <div className="flex items-center gap-4">
        <UserAvatar name={name || "?"} src={preview} size="lg" />
        <div className="flex flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            id="avatar-input"
            onChange={onPickFile}
          />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Camera aria-hidden />
            {preview ? "Cambiar foto" : "Añadir foto"}
          </Button>
          {preview ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreview(null);
                setAvatarBlob(null);
                setRemoveAvatar(true);
              }}
            >
              <Trash2 aria-hidden />
              Quitar foto
            </Button>
          ) : null}
          {photoError ? (
            <p role="alert" className="text-sm text-destructive">
              {photoError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="displayName">Nombre</Label>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="nickname"
          maxLength={DISPLAY_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          aria-invalid={errors?.displayName ? true : undefined}
          aria-describedby="displayName-help"
        />
        <p
          id="displayName-help"
          className={
            errors?.displayName ? "text-sm text-destructive" : "text-sm text-muted-foreground"
          }
        >
          {errors?.displayName ?? "Así te verán tus amigos en los planes."}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">
          Teléfono <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="600 123 456"
          defaultValue={defaults.phone ?? ""}
          aria-invalid={errors?.phone ? true : undefined}
          aria-describedby="phone-help"
        />
        <p
          id="phone-help"
          className={errors?.phone ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
        >
          {errors?.phone ?? "Para avisarte por WhatsApp. Solo lo ve quien organiza el plan."}
        </p>
      </div>

      {state.status === "error" && !errors ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}
      {state.status === "saved" && savedLine ? (
        <p role="status" className="text-sm font-medium text-primary">
          {savedLine}
        </p>
      ) : null}

      <SaveButton label={mode === "onboarding" ? "Continuar" : "Guardar cambios"} />
    </form>
  );
}
