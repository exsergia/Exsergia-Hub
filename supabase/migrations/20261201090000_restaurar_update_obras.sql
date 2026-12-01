drop policy if exists "staff update obras" on public.obras;
create policy "staff update obras" on public.obras
  for update to authenticated
  using (public.is_app_admin() or public.is_app_encarregado())
  with check (public.is_app_admin() or public.is_app_encarregado());
