import { addMonths, format, startOfDay } from 'date-fns';
import type { Equipamento, EquipamentoManutencao, ManutencaoPeriodicidade } from '../types';
import { parseDate } from './dateUtils';

type MaintenancePlan = { label: string; months: number };

export const GENERATOR_MAINTENANCE_PLANS: Record<Exclude<ManutencaoPeriodicidade, 'avulsa'>, MaintenancePlan> = {
  mensal: { label: 'Manutenção mensal', months: 1 },
  semestral: { label: 'Manutenção semestral', months: 6 },
};

export const MAINTENANCE_PERIODS = Object.keys(GENERATOR_MAINTENANCE_PLANS) as Array<Exclude<ManutencaoPeriodicidade, 'avulsa'>>;

export function isGeneratorEquipment(equipment: Equipamento) {
  return /gerador/i.test(`${equipment.categoria || ''} ${equipment.nome}`) || /^GMG\b/i.test(equipment.tag || '');
}

export function maintenanceLabel(record: Pick<EquipamentoManutencao, 'periodicidade' | 'tipo'>) {
  return record.periodicidade && record.periodicidade !== 'avulsa'
    ? GENERATOR_MAINTENANCE_PLANS[record.periodicidade]?.label || `Manutenção ${record.tipo}`
    : `Manutenção ${record.tipo}`;
}

export function getMaintenanceDate(record: Pick<EquipamentoManutencao, 'data'>) {
  const date = parseDate(record.data);
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

export function getLatestMaintenance(records: EquipamentoManutencao[], equipmentId?: string) {
  return records.filter(record => (!equipmentId || record.equipamentoId === equipmentId) && getMaintenanceDate(record))
    .sort((a, b) => getMaintenanceDate(b)!.getTime() - getMaintenanceDate(a)!.getTime()
      || (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0))[0] || null;
}

export function maintenanceDescription(record: EquipamentoManutencao) {
  return record.servicoRealizado?.trim() || record.observacoes?.trim() || 'Serviço não detalhado no registro anterior.';
}

export function getMaintenanceSchedule(records: EquipamentoManutencao[], today = new Date()) {
  const day = startOfDay(today).getTime();
  return MAINTENANCE_PERIODS.map(period => {
    const last = getLatestMaintenance(records.filter(record => record.periodicidade === period));
    const lastDate = last ? getMaintenanceDate(last) : null;
    const nextDate = lastDate ? addMonths(lastDate, GENERATOR_MAINTENANCE_PLANS[period].months) : null;
    const nextDay = nextDate ? startOfDay(nextDate).getTime() : null;
    const state = nextDay === null ? 'sem_historico' : nextDay < day ? 'atrasada' : nextDay === day ? 'hoje' : 'em_dia';
    return { period, label: GENERATOR_MAINTENANCE_PLANS[period].label, last, lastDate, nextDate, state };
  });
}

export function buildMaintenanceDetails(input: {
  data: string;
  periodicidade: ManutencaoPeriodicidade;
  servicoRealizado: string;
  horimetro: string;
  responsavelNome: string;
}, today = new Date()) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.data) ? parseDate(input.data) : null;
  if (!date || format(date, 'yyyy-MM-dd') !== input.data) throw new Error('Informe uma data válida para a manutenção.');
  if (input.data > format(today, 'yyyy-MM-dd')) throw new Error('A manutenção realizada não pode ter uma data futura.');
  const period = input.periodicidade;
  if (period !== 'avulsa' && !MAINTENANCE_PERIODS.includes(period)) throw new Error('Selecione uma periodicidade válida.');
  if (period === 'avulsa' && !input.servicoRealizado.trim()) throw new Error('Descreva qual serviço de manutenção foi realizado.');
  const horimetro = input.horimetro.trim() ? Number(input.horimetro.trim().replace(',', '.')) : null;
  if (horimetro !== null && (!Number.isFinite(horimetro) || horimetro < 0)) throw new Error('Informe uma leitura válida do horímetro.');
  return {
    periodicidade: period,
    servicoRealizado: input.servicoRealizado.trim(),
    horimetro,
    responsavelNome: input.responsavelNome.trim(),
  };
}
