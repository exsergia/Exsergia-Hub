-- Inclui encarregados no diretório usado para atribuir equipes às obras.
create or replace function public.list_operator_directory()
returns table(id text, data jsonb)
language sql stable security definer set search_path = ''
as $$
  select o.id, jsonb_build_object(
    'nome', coalesce(o.data ->> 'nome', o.nome, ''),
    'sobrenome', coalesce(o.data ->> 'sobrenome', o.sobrenome, ''),
    'funcao', coalesce(o.data ->> 'funcao', o.funcao, ''),
    'email', coalesce(o.data ->> 'email', o.email, ''),
    'role', case when exists (
      select 1
      from public.admin_access a
      left join auth.users u on u.id::text = o.id
      where btrim(a.id) = 'email:' || lower(coalesce(u.email, o.email, o.data ->> 'email'))
        and coalesce((a.data ->> 'ativo')::boolean, true)
    ) then 'admin' else 'operator' end
  )
  from public.operadores o
  where (select auth.uid()) is not null

  union all

  select coalesce(e.operador_id, e.id), jsonb_build_object(
    'nome', coalesce(e.data ->> 'nome', e.nome, ''),
    'sobrenome', coalesce(e.data ->> 'sobrenome', ''),
    'funcao', coalesce(e.data ->> 'funcao', 'Encarregado de Obra'),
    'email', coalesce(e.data ->> 'email', e.email, ''),
    'role', 'operator'
  )
  from public.encarregados e
  where (select auth.uid()) is not null
    and coalesce((e.data ->> 'ativo')::boolean, true)
    and not exists (
      select 1
      from public.operadores o
      where o.id = coalesce(e.operador_id, e.id)
    )
  order by id;
$$;

revoke all on function public.list_operator_directory() from public, anon, authenticated;
grant execute on function public.list_operator_directory() to authenticated;
