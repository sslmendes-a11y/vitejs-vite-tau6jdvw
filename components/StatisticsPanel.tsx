import React, { useMemo } from 'react';
import { Patient, DischargeReason } from '../types';

interface Props {
  patients: Patient[];
  isDashboard?: boolean;
  onClose: () => void;
}

export const StatisticsPanel: React.FC<Props> = ({ patients }) => {
  const stats = useMemo(() => {
    // 1. Origin Referencing (Title changed per user request)
    const byOrigin = patients.reduce((acc, curr) => {
      const key = curr.origin || 'Outra';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // 2. New Calculation: Total Interventions by Valence
    const totalActivity = patients.reduce((acc, p) => {
      if (!p.activity) return acc;
      Object.entries(p.activity).forEach(([valence, data]) => {
        if (data.enabled) {
          acc[valence] = (acc[valence] || 0) + (data.count || 0);
        }
      });
      return acc;
    }, {} as Record<string, number>);

    const byTypology = patients.reduce((acc, curr) => {
      const key = curr.typology || 'Em Branco';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const protocolStats = patients.reduce((acc, p) => {
      if (p.dischargeReason === DischargeReason.Obito && p.teamDischargeDate) {
        if (!(p.psychologyEnabled && (p.psychology === 'Doente' || p.psychology === 'Doente e Família'))) {
          acc.totalEligible++;
          const protocol = p.bereavementProtocol;
          if (protocol) {
            if (protocol.letter.completed) acc.lettersDone++;
            if (protocol.call4m.completed) acc.calls4mDone++;
            if (protocol.call8m.completed) acc.calls8mDone++;
          }
        }
      }
      return acc;
    }, { totalEligible: 0, lettersDone: 0, calls4mDone: 0, calls8mDone: 0 });

    return { byOrigin, totalActivity, byTypology, protocol: protocolStats };
  }, [patients]);

  const maxOrigin = Math.max(...(Object.values(stats.byOrigin) as number[]), 1);
  const maxActivity = Math.max(...(Object.values(stats.totalActivity) as number[]), 1);

  return (
    <div className="space-y-16 animate-in fade-in slide-in-from-bottom-12 duration-1000 pb-20">
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
         {/* ORIGEM DA REFERENCIAÇÃO */}
         <div className="bg-white p-12 rounded-[4rem] shadow-2xl border-2 border-slate-50 flex flex-col">
            <h3 className="text-3xl font-black text-slate-800 mb-12 flex items-center gap-6 uppercase tracking-tighter italic">
               🏥 Origem da Referenciação
               <div className="h-4 w-16 bg-medical-500 rounded-full"></div>
            </h3>
            <div className="space-y-8 flex-1">
               {Object.entries(stats.byOrigin).sort(([,a], [,b]) => (b as number) - (a as number)).map(([label, count]) => (
                  <div key={label} className="group">
                    <div className="flex justify-between items-end mb-3">
                       <span className="text-xl font-black text-slate-700 uppercase tracking-tight group-hover:text-medical-600 transition-colors">{label}</span>
                       <span className="text-4xl font-black text-slate-900 font-mono leading-none">{count}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-8 rounded-2xl overflow-hidden shadow-inner border-2 border-slate-200">
                       <div className="bg-gradient-to-r from-medical-400 to-medical-600 h-full rounded-full transition-all duration-1000 ease-out shadow-lg" style={{ width: `${((count as number)/maxOrigin)*100}%` }}></div>
                    </div>
                  </div>
               ))}
            </div>
         </div>

         {/* TOTAL DE AVALIAÇÕES POR VALÊNCIA */}
         <div className="bg-slate-900 p-12 rounded-[4rem] shadow-2xl text-white flex flex-col">
            <h3 className="text-3xl font-black mb-12 flex items-center gap-6 uppercase tracking-tighter italic">
               📈 Total de Avaliações por Valência
               <div className="h-4 w-16 bg-emerald-500 rounded-full"></div>
            </h3>
            <div className="space-y-8 flex-1">
               {Object.entries(stats.totalActivity).sort(([,a], [,b]) => (b as number) - (a as number)).map(([label, count]) => (
                  <div key={label} className="group">
                    <div className="flex justify-between items-end mb-3">
                       <span className="text-xl font-black text-slate-300 uppercase tracking-tight group-hover:text-emerald-400 transition-colors">{label}</span>
                       <span className="text-4xl font-black text-white font-mono leading-none">{count}</span>
                    </div>
                    <div className="w-full bg-white/10 h-8 rounded-2xl overflow-hidden shadow-inner border-2 border-white/5">
                       <div className="bg-gradient-to-r from-emerald-400 to-emerald-600 h-full rounded-full transition-all duration-1000 ease-out shadow-lg shadow-emerald-500/20" style={{ width: `${((count as number)/maxActivity)*100}%` }}></div>
                    </div>
                  </div>
               ))}
               {Object.keys(stats.totalActivity).length === 0 && (
                 <div className="text-center py-20 text-slate-500 font-bold text-2xl italic">Nenhuma atividade registada...</div>
               )}
            </div>
         </div>
      </div>

      {/* TYPOLOGY OVERVIEW */}
      <div className="bg-medical-50 p-12 rounded-[4rem] border-4 border-medical-100 shadow-xl">
         <h3 className="text-3xl font-black text-medical-900 mb-12 flex items-center gap-6 uppercase tracking-tighter italic">
            🏷️ Tipologia de Avaliação
         </h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {Object.entries(stats.byTypology).map(([label, count]) => (
               <div key={label} className="bg-white border-2 border-medical-200 p-10 rounded-[3rem] shadow-md hover:-translate-y-2 transition-all text-center group">
                  <div className="text-7xl font-black mb-4 tracking-tighter text-medical-600 font-mono">{count}</div>
                  <div className="text-xl font-black text-slate-600 uppercase tracking-[0.3em]">{label}</div>
               </div>
            ))}
         </div>
      </div>

      {/* LUTO INDICATORS */}
      <div className="bg-white p-16 rounded-[5rem] shadow-2xl border-4 border-slate-50">
         <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-16 gap-10">
            <div>
               <h3 className="text-4xl font-black text-slate-800 uppercase tracking-tighter italic">🕊️ Indicadores de Apoio no Luto</h3>
               <p className="text-2xl text-slate-400 font-bold mt-2 uppercase tracking-widest italic">Metas de acompanhamento familiar</p>
            </div>
            <div className="bg-purple-100 px-12 py-8 rounded-[3rem] border-4 border-purple-200 shadow-lg">
               <span className="text-lg font-black text-purple-700 uppercase tracking-[0.4em]">Total Elegível</span>
               <div className="text-7xl font-black text-purple-900 font-mono leading-none mt-2">{stats.protocol.totalEligible}</div>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <ComplianceCard label="Cartas Condolências" done={stats.protocol.lettersDone} total={stats.protocol.totalEligible} color="text-purple-600" bgColor="bg-purple-50" borderColor="border-purple-200" />
            <ComplianceCard label="1ª Chamada (4 Meses)" done={stats.protocol.calls4mDone} total={stats.protocol.totalEligible} color="text-indigo-600" bgColor="bg-indigo-50" borderColor="border-indigo-200" />
            <ComplianceCard label="2ª Chamada (8 Meses)" done={stats.protocol.calls8mDone} total={stats.protocol.totalEligible} color="text-blue-600" bgColor="bg-blue-50" borderColor="border-blue-200" />
         </div>
      </div>
    </div>
  );
};

const ComplianceCard = ({ label, done, total, color, bgColor, borderColor }: { label: string, done: number, total: number, color: string, bgColor: string, borderColor: string }) => {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className={`flex flex-col items-center justify-center gap-6 ${bgColor} ${borderColor} border-4 p-12 rounded-[4rem] transition-all hover:scale-105 shadow-xl`}>
       <div className={`text-8xl font-black tracking-tighter font-mono ${color}`}>{pct}%</div>
       <div className="text-center">
          <div className="text-2xl font-black uppercase text-slate-800 tracking-widest leading-tight mb-2">{label}</div>
          <div className="text-xl font-bold text-slate-500">{done} de {total} concluídas</div>
       </div>
    </div>
  );
};