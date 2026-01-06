
import { Patient } from '../types';

const STORAGE_KEY = 'sicp_patients_db';
const BROADCAST_CHANNEL_NAME = 'sicp_updates_v1';

// Canal para comunicação em tempo real entre diferentes instâncias da app
const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);

export const getPatients = (): Patient[] => {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const savePatient = (patient: Patient): void => {
  const patients = getPatients();
  const index = patients.findIndex(p => p.id === patient.id);
  
  const updatedPatient = { 
    ...patient, 
    updatedAt: new Date().toISOString() 
  };

  if (index >= 0) {
    patients[index] = updatedPatient;
  } else {
    patients.push({ 
      ...updatedPatient, 
      createdAt: new Date().toISOString() 
    });
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  
  // Notifica todas as outras abas abertas
  channel.postMessage({ type: 'UPDATE_DATA' });
};

export const deletePatient = (id: string): void => {
  const patients = getPatients();
  const filtered = patients.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  
  // Notifica todas as outras abas abertas
  channel.postMessage({ type: 'UPDATE_DATA' });
};

export const getNextSICP = (): number => {
  const patients = getPatients();
  if (patients.length === 0) return 1;
  const max = Math.max(...patients.map(p => p.sicpNumber));
  return max + 1;
};

export const subscribeToUpdates = (callback: () => void) => {
  // Escuta o canal de broadcast
  channel.onmessage = (event) => {
    if (event.data.type === 'UPDATE_DATA') {
      callback();
    }
  };

  // Escuta alterações diretas no storage (fallback nativo)
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      callback();
    }
  });
};

export const importData = (jsonData: string): boolean => {
  try {
    const data = JSON.parse(jsonData);
    if (Array.isArray(data)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      channel.postMessage({ type: 'UPDATE_DATA' });
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
};

export const exportDataCSV = (): string => {
  const patients = getPatients();
  if (patients.length === 0) return '';
  
  const headers = [
    "SICP", "Nome", "SNS", "Data Pedido", "Origem", "Diagnóstico", "Alta", "Motivo Alta"
  ];

  const rows = patients.map(p => [
    p.sicpNumber,
    `"${p.name}"`,
    p.sns,
    p.requestDate,
    `"${p.origin}"`,
    `"${p.diagnosis}"`,
    p.teamDischargeDate || '',
    `"${p.dischargeReason || ''}"`
  ].join(','));

  return "\ufeff" + [headers.join(','), ...rows].join('\n');
};
