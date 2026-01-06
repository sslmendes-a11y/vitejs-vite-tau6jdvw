
import React, { useState, useEffect, useMemo } from 'react';
import { Patient, DischargeReason } from '../types';
import { getPatients, deletePatient, subscribeToUpdates } from '../services/patientService';
import { PatientForm } from './PatientForm';
import { BereavementPanel } from './BereavementPanel';
import { BackupModal } from './BackupModal';
import { StatisticsPanel } from './StatisticsPanel';
import { format, parseISO, isBefore, addDays, addMonths } from 'date-fns';

type ViewMode = 'dashboard' | 'list' | 'luto';

export const PatientList: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewMode>('dashboard');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | undefined>(undefined);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const refreshData = () => {
    const data = getPatients();
    setPatients([...data].sort((a,b) => b.sicpNumber - a.sicpNumber));
  };

  useEffect(() => {
    refreshData();
    subscribeToUpdates(refreshData);
  }, []);

  const handleDelete = (id: string, sicp: number, name: string) => {
    const confirmMsg = `⚠️ SEGURANÇA MÁXIMA: Deseja ELIMINAR DEFINITIVAMENTE o registo de "${name}"?\nEsta ação não pode ser desfeita.`;
    if (window.confirm(confirmMsg)) {
      const input = window.prompt(`Para validar a destruição do registo, introduza o Nº Mecanográfico SICP do doente (${sicp}):`);
      if (input && input.trim() === sicp.toString()) {
        deletePatient(id);
        refreshData();
        alert("✅ Registo destruído com sucesso.");
      } else if (input !== null) {
        alert("❌ Erro de validação: O número introduzido não corresponde ao registo. Operação cancelada.");
      }
    }
  };

  const filteredPatients = useMemo(() => {
    const s = search.toLowerCase();
    return patients.filter(p => {
      if (!s) return true;
      return (p.name?.toLowerCase() || '').includes(s) || 
             (p.sns?.toLowerCase() || '').includes(s) || 
             (p.processNumber?.toLowerCase() || '').includes(s) ||
             p.sicpNumber.toString().includes(s);
    });
  }, [patients, search]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans selection:bg-medical-200">
      <header className="bg-slate-900 text-white shadow-xl sticky top-0 z-50 px-8 py-6">
        <div className="max-w-screen-2xl mx-auto flex flex-col lg:flex-row gap-10 justify-between items-center">
          <div className="flex items-center gap-8 cursor-pointer group" onClick={() => setActiveView('dashboard')}>
             <div className="bg-medical-600 p-5 rounded-[2rem] shadow-2xl group-hover:scale-110 transition-transform duration-300">
                <svg className="h-14 w-14 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
             </div>
             <div>
               <h1 className="text-5xl font-black tracking-tighter uppercase italic leading-none">SICP <span className="text-medical-500 font-bold not-italic">Flux</span></h1>
               <p className="text-base text-slate-400 font-black uppercase tracking-[0.4em] mt-1">Inteligência Assistencial</p>
             </div>
          </div>
          
          <nav className="flex items-center gap-6 bg-slate-800 p-3 rounded-3xl border border-slate-700 shadow-inner">
             <NavButton active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} label="Painel" icon="📊" />
             <NavButton active={activeView === 'list'} onClick={() => setActiveView('list')} label="Doentes" icon="👥" />
             <NavButton 
                active={activeView === 'luto'} 
                onClick={() => setActiveView('luto')} 
                label="Apoio Luto" 
                icon="🕊️" 
             />
          </nav>

          <div className="flex items-center gap-8">
             <button onClick={() => { setSelectedPatient(undefined); setIsFormOpen(true); }} className="px-12 py-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[2rem] font-black text-2xl uppercase tracking-widest shadow-2xl transition-all">
                + Novo Ingresso
             </button>
             <button onClick={() => setIsBackupOpen(true)} className="p-4 text-slate-400 hover:text-white transition-colors bg-slate-800 rounded-2xl border border-slate-700">
                <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
             </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-screen-2xl mx-auto w-full p-10 lg:p-16">
        {activeView === 'dashboard' && (
          <div className="animate-in fade-in duration-700">
             <div className="flex justify-between items-end border-b-8 border-slate-50 pb-12 mb-16">
                <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase italic">Monitorização</h2>
                <div className="bg-medical-50 border-4 border-medical-200 px-12 py-8 rounded-[3rem] text-right">
                   <p className="text-base font-black text-medical-700 uppercase tracking-[0.3em]">Total Registos</p>
                   <p className="text-8xl font-black text-medical-900 font-mono">{patients.length}</p>
                </div>
             </div>
             <StatisticsPanel patients={patients} isDashboard onClose={() => {}} />
          </div>
        )}

        {activeView === 'list' && (
          <div className="space-y-12 animate-in fade-in duration-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
              <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase italic">Repositório</h2>
              <div className="relative w-full md:w-[600px]">
                <input 
                  type="text" 
                  placeholder="Pesquisar por nome, SNS ou SICP..." 
                  className="w-full pl-20 pr-10 py-8 border-4 border-slate-100 rounded-[3rem] shadow-2xl focus:ring-[12px] focus:ring-medical-500/10 transition-all font-black text-3xl outline-none"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                <svg className="h-10 w-10 text-slate-300 absolute left-6 top-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
            </div>

            <div className="bg-white rounded-[4rem] shadow-2xl overflow-hidden border-4 border-slate-50">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y-8 divide-slate-50">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-12 py-10 text-left text-lg font-black text-slate-400 uppercase tracking-widest">SICP #</th>
                      <th className="px-12 py-10 text-left text-lg font-black text-slate-400 uppercase tracking-widest">Doente</th>
                      <th className="px-12 py-10 text-left text-lg font-black text-slate-400 uppercase tracking-widest">SNS</th>
                      <th className="px-12 py-10 text-left text-lg font-black text-slate-400 uppercase tracking-widest">Fluxo</th>
                      <th className="px-12 py-10 text-right text-lg font-black text-slate-400 uppercase tracking-widest">Comando</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-4 divide-slate-50">
                    {filteredPatients.map((patient) => (
                      <tr key={patient.id} className="hover:bg-medical-50 group">
                        <td className="px-12 py-12 font-mono font-black text-slate-300 group-hover:text-medical-600 text-4xl">#{patient.sicpNumber}</td>
                        <td className="px-12 py-12">
                          <div className="text-4xl font-black text-slate-900 leading-none mb-2">{patient.name}</div>
                          <div className="text-xl text-slate-400 font-bold uppercase italic">{patient.diagnosis}</div>
                        </td>
                        <td className="px-12 py-12 text-2xl font-black text-slate-600 font-mono">{patient.sns}</td>
                        <td className="px-12 py-12">
                          {patient.teamDischargeDate ? (
                             <div className="flex flex-col">
                               <span className={`px-4 py-2 text-base font-black rounded-xl text-center ${patient.dischargeReason === DischargeReason.Obito ? 'bg-slate-900 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {patient.dischargeReason === DischargeReason.Obito ? '🕊️ ÓBITO' : '✔️ ALTA'}
                               </span>
                             </div>
                          ) : (
                             <span className="px-4 py-2 text-base font-black rounded-xl bg-blue-100 text-blue-700 text-center">⚡ ATIVO</span>
                          )}
                        </td>
                        <td className="px-12 py-12 text-right">
                          <div className="flex justify-end gap-6 opacity-0 group-hover:opacity-100 transition-all">
                            <button 
                              onClick={(e) => { e.stopPropagation(); setSelectedPatient(patient); setIsFormOpen(true); }} 
                              className="p-6 bg-white border-4 border-slate-100 hover:border-medical-600 hover:text-medical-600 rounded-[2rem] shadow-xl"
                            >
                              <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleDelete(patient.id, patient.sicpNumber, patient.name); }} 
                              className="p-6 bg-white border-4 border-slate-100 hover:border-red-600 hover:text-red-600 rounded-[2rem] shadow-xl"
                            >
                              <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeView === 'luto' && (
          <div className="animate-in fade-in duration-700">
             <BereavementPanel patients={patients} onClose={() => setActiveView('dashboard')} />
          </div>
        )}
      </main>

      {isFormOpen && (
        <PatientForm 
          existingPatient={selectedPatient} 
          onClose={() => { setIsFormOpen(false); setSelectedPatient(undefined); refreshData(); }} 
        />
      )}

      {isBackupOpen && (
        <BackupModal onClose={() => setIsBackupOpen(false)} />
      )}
    </div>
  );
};

const NavButton = ({ active, onClick, label, icon }: { active: boolean, onClick: () => void, label: string, icon: string }) => (
  <button onClick={onClick} className={`px-10 py-5 rounded-2xl font-black text-2xl uppercase tracking-[0.2em] flex items-center gap-6 transition-all ${active ? 'bg-medical-600 text-white shadow-2xl' : 'text-slate-400 hover:text-slate-200'}`}>
     <span className="text-3xl">{icon}</span> {label}
  </button>
);
