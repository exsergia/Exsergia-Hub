begin;

update public.equipamento_manutencoes
set data = data - 'checklist' - 'checklistVersao' - 'checklistCompleto' - 'autorizacaoContratante'
where data ?| array['checklist', 'checklistVersao', 'checklistCompleto', 'autorizacaoContratante'];

delete from public.checklists;

commit;
