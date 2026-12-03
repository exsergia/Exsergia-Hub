import { format } from 'date-fns';
import { AlertCircle, Calendar, Clock, Plus, Wrench } from 'lucide-react';
import type { Equipamento, EquipamentoManutencao } from '../types';
import {
  getLatestMaintenance, getMaintenanceDate, getMaintenanceSchedule, isGeneratorEquipment,
  maintenanceDescription, maintenanceLabel,
} from '../lib/equipmentMaintenance';
import { cn } from '../lib/utils';

const dateLabel = (record: EquipamentoManutencao) => {
  const date = getMaintenanceDate(record);
  return date ? format(date, 'dd/MM/yyyy') : 'Data não informada';
};

export function MaintenanceCardSummary({ latest, loading, error }: {
  latest?: EquipamentoManutencao | null; loading?: boolean; error?: boolean;
}) {
  return (
    <div className={cn('mt-3 rounded-xl px-3 py-2.5 text-left', error ? 'bg-red-50' : latest ? 'bg-emerald-50' : 'bg-zinc-50')}>
      <div className="flex items-center justify-between gap-3">
        <p className={cn('flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider', error ? 'text-red-700' : latest ? 'text-emerald-700' : 'text-zinc-500')}><Wrench className="h-3 w-3" /> Última manutenção</p>
        {latest && !loading && !error && <span className="shrink-0 text-[10px] font-bold text-emerald-700">{dateLabel(latest)}</span>}
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">Histórico indisponível.</p>
        : loading ? <p className="mt-1 text-xs text-zinc-500">Carregando histórico...</p>
          : latest ? <p className="mt-1 truncate text-xs font-bold text-zinc-800">{maintenanceLabel(latest)}</p>
            : <p className="mt-1 text-xs text-zinc-500">Nenhuma manutenção registrada.</p>}
    </div>
  );
}

export function EquipmentMaintenanceOverview({ equipamento, records, loading, error, onAdd }: {
  equipamento: Equipamento; records: EquipamentoManutencao[]; loading?: boolean; error?: boolean; onAdd: () => void;
}) {
  const latest = getLatestMaintenance(records);
  const schedule = getMaintenanceSchedule(records);
  return (
    <section className="space-y-4 rounded-3xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900"><Wrench className="h-4 w-4 text-blue-600" /> Histórico e rotina preventiva</h3>
        <button type="button" onClick={onAdd} className="flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white"><Plus className="h-4 w-4" /> Registrar manutenção</button>
      </div>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Não foi possível consultar o histórico de manutenção. Atualize a página para tentar novamente.</p>
        : loading ? <p className="text-sm text-zinc-500">Carregando histórico de manutenção...</p> : <>
          {latest ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-700">Última manutenção realizada</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-base font-bold text-zinc-900">{maintenanceLabel(latest)} <span className="flex items-center gap-1 text-sm"><Calendar className="h-4 w-4" /> {dateLabel(latest)}</span></p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{maintenanceDescription(latest)}</p>
              {latest.responsavelNome && <p className="mt-2 text-xs text-zinc-500">Responsável: {latest.responsavelNome}</p>}
              {latest.horimetro != null && <p className="mt-1 text-xs text-zinc-500">Horímetro: {latest.horimetro.toLocaleString('pt-BR')} h</p>}
            </div>
          ) : <p className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-500">Ainda não há manutenção registrada para este equipamento. Registre a execução para iniciar o histórico.</p>}
          {isGeneratorEquipment(equipamento) && <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {schedule.map(item => (
              <div key={item.period} className={cn('rounded-2xl border p-4', item.state === 'atrasada' ? 'border-red-200 bg-red-50' : item.state === 'hoje' ? 'border-amber-200 bg-amber-50' : 'border-zinc-200 bg-zinc-50')}>
                <p className="text-xs font-bold text-zinc-800">{item.label}</p>
                <p className="mt-2 text-[11px] text-zinc-500">Última registrada: {item.lastDate ? format(item.lastDate, 'dd/MM/yyyy') : 'sem registro'}</p>
                <p className="mt-1 text-[11px] font-semibold text-zinc-700">Próxima prevista: {item.nextDate ? format(item.nextDate, 'dd/MM/yyyy') : 'aguardando histórico'}</p>
                <p className={cn('mt-3 flex items-center gap-1 text-[10px] font-bold', item.state === 'atrasada' ? 'text-red-700' : item.state === 'hoje' ? 'text-amber-700' : 'text-zinc-500')}>
                  {item.state === 'atrasada' ? <AlertCircle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {item.state === 'atrasada' ? 'Manutenção em atraso' : item.state === 'hoje' ? 'Manutenção prevista para hoje' : item.state === 'em_dia' ? 'Dentro do prazo' : 'Sem histórico de manutenção'}
                </p>
              </div>
            ))}
          </div>}
          <p className="text-[11px] leading-relaxed text-zinc-400">A última manutenção considera todo o histórico, independentemente do filtro financeiro. A periodicidade usa a data do último registro de cada rotina.</p>
        </>}
    </section>
  );
}
