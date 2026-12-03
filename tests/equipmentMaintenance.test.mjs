import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { format } from 'date-fns';
import {
  buildMaintenanceDetails, getLatestMaintenance, getMaintenanceSchedule,
  maintenanceDescription,
} from '../src/lib/equipmentMaintenance.ts';
import {
  EquipmentMaintenanceOverview, MaintenanceCardSummary,
} from '../src/components/EquipmentMaintenance.tsx';

const today = new Date(2026, 10, 16, 12);
const equipment = { id: 'gerador-teste', nome: 'Gerador de teste', tag: 'GMG TESTE', categoria: 'Grupo motogerador', status: 'Ativo' };
const form = {
  data: '2026-11-05', periodicidade: 'mensal', servicoRealizado: '', horimetro: '',
  responsavelNome: '',
};

function maintenance(periodicidade, data, extra = {}) {
  return {
    id: `${periodicidade}-${data}`,
    equipamentoId: equipment.id,
    tipo: 'Preventiva',
    periodicidade,
    data,
    servicoRealizado: 'Manutenção registrada',
    ...extra,
  };
}

test('Registros de manutenção periódica determinam os prazos sem checklist', () => {
  const monthly = maintenance('mensal', '2026-08-31');
  const semi = maintenance('semestral', '2026-07-31');
  const legacyPartial = maintenance('mensal', '2026-11-15', {
    checklist: [{ id: 'item-antigo', resultado: 'pendente' }],
    checklistCompleto: false,
  });
  const [monthSchedule, semiSchedule] = getMaintenanceSchedule([monthly, semi, legacyPartial], today);

  assert.equal(monthSchedule.last.id, legacyPartial.id);
  assert.equal(format(monthSchedule.nextDate, 'yyyy-MM-dd'), '2026-12-15');
  assert.equal(monthSchedule.state, 'em_dia');
  assert.equal(format(semiSchedule.nextDate, 'yyyy-MM-dd'), '2027-01-31');
  assert.equal(semiSchedule.state, 'em_dia');
  const leap = maintenance('mensal', '2028-01-31');
  assert.equal(format(getMaintenanceSchedule([leap], new Date(2028, 0, 31))[0].nextDate, 'yyyy-MM-dd'), '2028-02-29');
});

test('O formulário gera somente campos da manutenção e preserva validações de data e horímetro', () => {
  const details = buildMaintenanceDetails({ ...form, horimetro: '1250,5', responsavelNome: ' Técnico Exemplo ' }, today);
  assert.deepEqual(details, {
    periodicidade: 'mensal',
    servicoRealizado: '',
    horimetro: 1250.5,
    responsavelNome: 'Técnico Exemplo',
  });
  assert.doesNotMatch(Object.keys(details).join(','), /checklist|autorizacao/i);

  const avulsa = { ...form, periodicidade: 'avulsa', servicoRealizado: 'Troca da mangueira de combustível' };
  for (const data of ['', '2026-02-30', '2026-11-17', 'data-inválida']) {
    assert.throws(() => buildMaintenanceDetails({ ...avulsa, data }, today));
  }
  for (const horimetro of ['-1', 'Infinity', 'abc']) {
    assert.throws(() => buildMaintenanceDetails({ ...avulsa, horimetro }, today), /horímetro/);
  }
  assert.throws(() => buildMaintenanceDetails({ ...avulsa, servicoRealizado: ' ' }, today), /Descreva qual serviço/);
  assert.equal(buildMaintenanceDetails({ ...avulsa, horimetro: '0' }, today).horimetro, 0);
});

test('O histórico e o resumo não exibem nem dependem de checklist legado', () => {
  const record = maintenance('semestral', '2026-11-05', {
    servicoRealizado: '',
    checklist: [{ descricao: 'Item legado', resultado: 'realizado' }],
    observacoes: 'Inspeção realizada',
  });
  assert.equal(getLatestMaintenance([record], equipment.id)?.id, record.id);
  assert.equal(maintenanceDescription(record), 'Inspeção realizada');

  const summary = renderToStaticMarkup(createElement(MaintenanceCardSummary, { latest: record }));
  assert.match(summary, /Manutenção semestral/);
  assert.match(summary, /05\/11\/2026/);
  const failure = renderToStaticMarkup(createElement(MaintenanceCardSummary, { error: true }));
  assert.match(failure, /Histórico indisponível/);
  const empty = renderToStaticMarkup(createElement(EquipmentMaintenanceOverview, { equipamento: equipment, records: [], onAdd() {} }));
  assert.match(empty, /Ainda não há manutenção registrada/);
  assert.match(empty, /Manutenção mensal/);
  assert.doesNotMatch(empty, /Checklist|verificação completa/i);
});
