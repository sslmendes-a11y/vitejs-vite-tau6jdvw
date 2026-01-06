
import React, { useState, useMemo } from 'react';
import { Patient, DischargeReason, ProtocolTask } from '../types';
import { addDays, addMonths, format, parseISO, isBefore } from 'date-fns';
import { savePatient } from '../services/patientService';

interface Props {
  patients: Patient[];
  onClose: () => void;
}

export const BereavementPanel: React.FC<Props> = ({ patients, onClose }) => {
  const [view, setView] = useState<'pending' | 'completed'>('pending');

  const processedData = useMemo(() => {
    const list: { p: Patient; protocol: any; hasOverdue: boolean }[] = [];
    let pendingCount = 0;
    let completedCount = 0;
    let overdueCount = 0;

    patients.forEach(p => {
      if (!p.teamDischargeDate || p.dischargeReason !== DischargeReason.Obito) return;
      if (p.psychologyEnabled && (p.psychology === 'Doente' || p.psychology === 'Doente e Família')) return;

      const deathDate = parseISO(p.teamDischargeDate);
      const protocol = p.bereavementProtocol || {
        letter: { completed: false, plannedDate: addDays(deathDate, 15).toISOString() },
        call4m: { completed: false, plannedDate: addMonths(deathDate, 4).toISOString() },
        call8m: { completed: false, plannedDate: addMonths(deathDate, 8).toISOString() }
      };

      const tasks = [protocol.letter, protocol.call4m, protocol.call8m];
      const allTasksCompleted = tasks.every(t => t.completed);
      const hasOverdue = tasks.some(t => !t.completed && isBefore(parseISO(t.plannedDate), new Date()));
      
      if (!allTasksCompleted) pendingCount++;
      else completedCount++;
      if (hasOverdue) overdueCount++;

      list.push({ p, protocol, hasOverdue });
    });

    return { list, pendingCount, completedCount, overdueCount };
  }, [patients]);

  const handleCompleteTask = (patient: Patient, taskKey: 'letter' | 'call4m' | 'call8m', customDate: string) => {
    if (!customDate) {
      alert("⚠️ Por favor, selecione primeiro a data de realização.");
      return;
    }
    const deathDate = parseISO(patient.teamDischargeDate!);
    const currentProtocol = patient.bereavementProtocol || {
      letter: { completed: false, plannedDate: addDays(deathDate, 15).toISOString() },
      call4m: { completed: false, plannedDate: addMonths(deathDate, 4).toISOString() },
      call8m: { completed: false, plannedDate: addMonths(deathDate, 8).toISOString() }
    };

    const updatedPatient: Patient = {
      ...patient,
      bereavementProtocol: {
        ...currentProtocol,
        [taskKey]: {
          ...currentProtocol[taskKey],
          completed: true,
          completionDate: customDate
        }
      }
    };

    savePatient(updatedPatient);
  };

  const exportCSV = (taskType: 'letter' | 'call4m' | 'call8m', label: string) => {
    // Filtro crítico: Apenas tarefas pendentes (completed === false)
    const targets = processedData.list.filter(({ protocol }) => !protocol[taskType].completed);
    
    if (targets.length === 0) {
      alert(`Informação: Não existem tarefas PENDENTES para a categoria: ${label}`);
      return;
    }

    const headers = ["Processo", "SICP #", "Nome Doente", "Data Óbito", "Previsão Tarefa", "Familiar", "Parentesco", "Contacto"];
    const csvContent = targets.map(({ p, protocol }) => {
      return [
        p.processNumber || '---',
        p.sicpNumber,
        `"${p.name}"`,
        p.teamDischargeDate,
        format(parseISO(protocol[taskType].plannedDate), 'dd/MM/yyyy'),
        `"${p.familiarRef || '---'}"`,
        `"${p.parentescoRef || '---'}"`,
        `"${p.contactoRef || '---'}"`
      ].join(',');
    });

    // Inclusão de BOM para compatibilidade Excel com caracteres especiais
    const csvFile = "\ufeff" + [headers.join(','), ...csvContent].join('\n');
    const blob = new Blob([csvFile], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SICP_Luto_PENDENTES_${label.replace(/\s/g, '_')}_${format(new Date(), 'yyyyMMdd')}.csv`);
    link.click();
  };

  const filteredList = processedData.list.filter(({ protocol }) => {
    const allDone = [protocol.letter, protocol.call4m, protocol.call8m].every(t => t.completed);
    return view === 'completed' ? allDone : !allDone;
  });

  return (
    <div className="bg-white rounded-[3rem] shadow-2xl border-4 border-slate-100 flex flex-col min-h-[700px] overflow-hidden">
      <div className="p-10 border-b-4 border-slate-100 bg-slate-900 text-white flex flex-col xl:flex-row justify-between items-start xl:items-center gap-10">
        <div>
           <h2 className="text-5xl font-black uppercase tracking-tighter italic">🕊️ Gestão de Apoio no Luto</h2>
           <p className="text-xl text-slate-400 font-bold mt-2 uppercase tracking-widest italic">Apenas processos de Óbito elegíveis</p>
        </div>
        
        <div className="flex flex-wrap gap-4">
           <ExportButton label="Exportar Pendentes: Cartas" onClick={() => exportCSV('letter', 'Cartas')} color="bg-medical-600" />
           <ExportButton label="Exportar Pendentes: 4M" onClick={() => exportCSV('call4m', '1_Chamada_4M')} color="bg-indigo-600" />
           <ExportButton label="Exportar Pendentes: 8M" onClick={() => exportCSV('call8m', '2_Chamada_8M')} color="bg-purple-600" />
        </div>
      </div>

      {processedData.overdueCount > 0 && (
        <div className="bg-red-600 text-white px-10 py-6 flex items-center justify-between animate-pulse">
           <div className="flex items-center gap-6">
              <span className="text-5xl">🚨</span>
              <div>
                 <p className="text-2xl font-black uppercase tracking-tighter">Atenção: Existem tarefas em atraso!</p>
                 <p className="text-lg font-bold opacity-90">Foram detetados {processedData.overdueCount} processos fora do prazo planeado.</p>
              </div>
           </div>
           <div className="text-right">
              <p className="text-sm font-black uppercase tracking-widest opacity-80">Prioridade</p>
              <p className="text-4xl font-black font-mono leading-none">{processedData.overdueCount}</p>
           </div>
        </div>
      )}

      <div className="flex p-6 gap-6 bg-slate-50 border-b-2">
         <TabButton active={view === 'pending'} onClick={() => setView('pending')} label={`A decorrer (${processedData.pendingCount})`} color="medical" />
         <TabButton active={view === 'completed'} onClick={() => setView('completed')} label={`Histórico Concluído (${processedData.completedCount})`} color="emerald" />
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="min-w-full divide-y-4 divide-slate-100">
           <thead className="bg-slate-50">
             <tr>
               <th className="px-10 py-8 text-left text-base font-black text-slate-400 uppercase tracking-widest">Identificação / Familiar de Referência</th>
               <th className="px-10 py-8 text-center text-base font-black text-slate-400 uppercase tracking-widest border-l-2">Carta (15 dias)</th>
               <th className="px-10 py-8 text-center text-base font-black text-slate-400 uppercase tracking-widest border-l-2">1ª Chamada (4M)</th>
               <th className="px-10 py-8 text-center text-base font-black text-slate-400 uppercase tracking-widest border-l-2">2ª Chamada (8M)</th>
             </tr>
           </thead>
           <tbody className="divide-y-2 divide-slate-50">
             {filteredList.map(({ p, protocol, hasOverdue }) => (
               <tr key={p.id} className={`transition-all ${hasOverdue ? 'bg-red-50/50' : 'hover:bg-slate-50/80'}`}>
                 <td className="px-10 py-10 relative">
                   {hasOverdue && <div className="absolute left-0 top-0 bottom-0 w-2 bg-red-600"></div>}
                   <div className="text-3xl font-black text-slate-900 leading-none mb-2">{p.name}</div>
                   <div className="text-lg font-bold text-red-600 mb-6 uppercase">Óbito em: {format(parseISO(p.teamDischargeDate!), 'dd/MM/yyyy')}</div>
                   
                   <div className="p-6 bg-white border-2 border-slate-200 rounded-3xl shadow-sm space-y-2">
                      <p className="text-xl font-black text-slate-800">👤 {p.familiarRef || 'Familiar não registado'}</p>
                      <div className="flex flex-wrap gap-x-6 text-lg font-bold text-slate-500 italic">
                        <span>Parentesco: {p.parentescoRef || '---'}</span>
                        <span>Contacto: {p.contactoRef || '---'}</span>
                      </div>
                   </div>
                 </td>
                 <TaskControlCell task={protocol.letter} onConfirm={(d) => handleCompleteTask(p, 'letter', d)} />
                 <TaskControlCell task={protocol.call4m} onConfirm={(d) => handleCompleteTask(p, 'call4m', d)} />
                 <TaskControlCell task={protocol.call8m} onConfirm={(d) => handleCompleteTask(p, 'call8m', d)} />
               </tr>
             ))}
           </tbody>
        </table>
      </div>
    </div>
  );
};

const ExportButton = ({ label, onClick, color }: { label: string, onClick: () => void, color: string }) => (
  <button onClick={onClick} className={`px-6 py-4 ${color} hover:brightness-110 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg`}>
    ⬇️ {label}
  </button>
);

const TabButton = ({ active, onClick, label, color }: { active: boolean, onClick: () => void, label: string, color: 'medical' | 'emerald' }) => (
  <button onClick={onClick} className={`flex-1 py-6 rounded-3xl font-black text-xl uppercase tracking-widest transition-all border-4 ${active ? (color === 'medical' ? 'bg-medical-600 border-medical-700 text-white' : 'bg-emerald-600 border-emerald-700 text-white') : 'bg-white border-slate-200 text-slate-400'}`}>
    {label}
  </button>
);

const TaskControlCell = ({ task, onConfirm }: { task: ProtocolTask, onConfirm: (date: string) => void }) => {
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const isOverdue = !task.completed && isBefore(parseISO(task.plannedDate), new Date());
  
  return (
    <td className="px-10 py-10 text-center border-l-2">
      {task.completed ? (
        <div className="flex flex-col items-center">
           <div className="bg-emerald-100 text-emerald-800 w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-2">✔️</div>
           <span className="text-lg font-black text-emerald-700 uppercase">{format(parseISO(task.completionDate!), 'dd/MM/yyyy')}</span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
           <div className={`text-base font-black px-4 py-2 rounded-xl border-2 ${isOverdue ? 'bg-red-600 border-red-700 text-white animate-bounce' : 'bg-white border-slate-200 text-slate-400'}`}>
              PREV: {format(parseISO(task.plannedDate), 'dd/MM/yyyy')}
           </div>
           <input type="date" className="w-full text-sm border-2 rounded-xl p-2 font-bold" value={date} onChange={e => setDate(e.target.value)} />
           <button onClick={() => onConfirm(date)} className="w-full bg-slate-900 text-white text-xs font-black uppercase py-3 rounded-xl hover:bg-medical-600 transition-colors">Confirmar</button>
        </div>
      )}
    </td>
  );
};
