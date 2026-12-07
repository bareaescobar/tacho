-- Listar y borrar fotos antiguas exige poder "ver" los objetos propios
-- vía API (la lectura pública por URL no depende de esta política).
create policy "avatars: ver mi carpeta"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
