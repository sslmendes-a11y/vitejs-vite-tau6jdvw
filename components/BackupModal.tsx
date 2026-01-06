import React, { useRef, useState } from 'react';
import { getPatients, importData, exportDataCSV } from '../services/patientService';

interface Props {
  onClose: () => void;
}

export const BackupModal: React.FC<Props> = ({ onClose }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string>('');

  const handleDownloadJSON = () => {
    const data = JSON.stringify(getPatients(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sicp_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleDownloadCSV = () => {
    const data = exportDataCSV();
    const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sicp_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importData(content);
      setImportStatus(success ? 'Sucesso! Dados importados.' : 'Erro: Ficheiro inválido.');
      if (success) setTimeout(onClose, 1500);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-2xl">
        <h3 className="text-xl font-bold mb-4 text-slate-800">Centro de Segurança</h3>
        
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded border border-slate-200">
             <h4 className="font-bold text-sm mb-2 text-slate-600">Exportar Dados</h4>
             <div className="flex gap-2">
                <button onClick={handleDownloadJSON} className="flex-1 bg-medical-600 text-white px-3 py-2 rounded text-sm hover:bg-medical-700">
                  Backup Completo (.JSON)
                </button>
                <button onClick={handleDownloadCSV} className="flex-1 bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700">
                  Excel (.CSV)
                </button>
             </div>
          </div>

          <div className="p-4 bg-slate-50 rounded border border-slate-200">
             <h4 className="font-bold text-sm mb-2 text-slate-600">Restaurar Backup</h4>
             <input type="file" accept=".json" ref={fileInputRef} onChange={handleImport} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-medical-50 file:text-medical-700 hover:file:bg-medical-100"/>
             {importStatus && <p className={`text-xs mt-2 font-bold ${importStatus.includes('Erro') ? 'text-red-600' : 'text-green-600'}`}>{importStatus}</p>}
          </div>
        </div>

        <button onClick={onClose} className="mt-6 w-full py-2 bg-slate-200 rounded text-slate-700 font-medium hover:bg-slate-300">Fechar</button>
      </div>
    </div>
  );
};