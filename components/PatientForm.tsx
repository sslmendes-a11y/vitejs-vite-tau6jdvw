import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { differenceInYears, isValid, parseISO } from 'date-fns';
import {
  Patient,
  OriginType,
  DiseaseType,
  DischargeReason,
  DeathLocation,
} from '../types';
import {
  ONCOLOGY_DISEASES,
  NON_ONCOLOGY_DISEASES,
  ORIGIN_INTERNAMENTO,
  ORIGIN_CONSULTA_EXTERNA,
  ORIGIN_CSP,
  ORIGIN_RNCCI_ERPI,
  ORIGIN_OUTRO_HOSPITAL,
} from '../constants';
import { getNextSICP, savePatient } from '../services/patientService';

interface Props {
  existingPatient?: Patient;
  onClose: () => void;
}

export const PatientForm: React.FC<Props> = ({ existingPatient, onClose }) => {
  const [dobDay, setDobDay] = useState<string>('');
  const [dobMonth, setDobMonth] = useState<string>('');
  const [dobYear, setDobYear] = useState<string>('');

  const [formData, setFormData] = useState<Partial<Patient>>({
    sex: 'M',
    concelho: '',
    concelhoOutro: '',
    diseaseType: DiseaseType.Oncologico,
    origin: OriginType.Internamento,
    suResource: false,
    phoneSupport: false,
    socialWorker: false,
    psychologyEnabled: false,
    typology: '',
    activity: {
      EIHSCP: { enabled: false, count: 0 },
      CExt: { enabled: false, count: 0 },
      ECSCP: { enabled: false, count: 0 },
      HDia: { enabled: false, count: 0 },
      CAberta: { enabled: false, count: 0 },
    },
  });

  useEffect(() => {
    if (existingPatient) {
      setFormData(existingPatient);
      if (existingPatient.dob) {
        const [y, m, d] = existingPatient.dob.split('-');
        setDobYear(y);
        setDobMonth(m);
        setDobDay(d);
      }
    } else {
      const nextSICP = getNextSICP();
      setFormData((prev) => ({ ...prev, sicpNumber: nextSICP }));
    }
  }, [existingPatient]);

  useEffect(() => {
    if (dobDay && dobMonth && dobYear) {
      let finalYear = dobYear;
      if (dobYear.length === 2) {
        const yr = parseInt(dobYear);
        finalYear = yr > 25 ? `19${dobYear}` : `20${dobYear}`;
      }

      const d = parseInt(dobDay);
      const m = parseInt(dobMonth);
      if (d > 0 && d <= 31 && m > 0 && m <= 12 && finalYear.length === 4) {
        const dateStr = `${finalYear}-${dobMonth.padStart(
          2,
          '0'
        )}-${dobDay.padStart(2, '0')}`;
        if (isValid(parseISO(dateStr))) {
          const age = differenceInYears(new Date(), parseISO(dateStr));
          setFormData((prev) => ({ ...prev, dob: dateStr, age }));
        }
      }
    }
  }, [dobDay, dobMonth, dobYear]);

  const handleChange = (field: keyof Patient, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleActivityChange = (
    valence: keyof Patient['activity'],
    field: 'enabled' | 'count',
    value: any
  ) => {
    setFormData((prev) => ({
      ...prev,
      activity: {
        ...prev.activity!,
        [valence]: {
          ...prev.activity![valence],
          [field]: value,
        },
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.sns || formData.sns.length !== 9) {
      alert(
        'Erro: O Nome e o SNS (exatamente 9 dígitos) são campos obrigatórios.'
      );
      return;
    }

    const patientToSave: Patient = {
      ...(formData as Patient),
      id: existingPatient?.id || uuidv4(),
      createdAt: existingPatient?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    savePatient(patientToSave);
    onClose();
  };

  const getOriginDetailList = () => {
    switch (formData.origin) {
      case OriginType.Internamento:
        return ORIGIN_INTERNAMENTO;
      case OriginType.ConsultaExterna:
        return ORIGIN_CONSULTA_EXTERNA;
      case OriginType.CSP:
        return ORIGIN_CSP;
      case OriginType.RNCCI_ERPI:
        return ORIGIN_RNCCI_ERPI;
      case OriginType.OutroHospital:
        return ORIGIN_OUTRO_HOSPITAL;
      default:
        return [];
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-[60] overflow-y-auto backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-y-auto p-10 border-t-[16px] border-medical-600 animate-in fade-in zoom-in duration-300"
      >
        <div className="flex justify-between items-center mb-12 border-b-4 border-slate-50 pb-8">
          <div>
            <h2 className="text-4xl font-black text-slate-900 italic tracking-tighter uppercase">
              {existingPatient ? '📝 Edição Clínica' : '➕ Novo Ingresso'}
            </h2>
            <p className="text-xl text-slate-500 font-bold mt-1">
             {} 'N.º SICP'
              <span className="font-mono text-medical-600 text-3xl">
                #{formData.sicpNumber}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-3 hover:bg-slate-100 rounded-2xl transition-all"
          >
            <svg
              className="h-12 w-12 text-slate-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          <div className="space-y-12">
            <section className="space-y-8 bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
              <h3 className="text-xl font-black text-medical-800 uppercase tracking-[0.2em] border-l-8 border-medical-600 pl-4">
                Identificação
              </h3>
              <div className="grid grid-cols-2 gap-8">
                <div className="col-span-2">
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Nome Completo
                  </label>
                  <input
                    required
                    type="text"
                    className="w-full text-2xl border-4 border-slate-200 rounded-2xl p-4 focus:ring-8 focus:ring-medical-500/10 focus:border-medical-500 outline-none font-bold"
                    value={formData.name || ''}
                    onChange={(e) => handleChange('name', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 col-span-2">
  {/* Campo Sexo */}
  <div>
    <label className="block text-lg font-black text-slate-700 mb-2">Sexo</label>
    <div className="flex gap-4 p-2 bg-white rounded-2xl border-4 border-slate-200">
      <label className="flex items-center gap-3 cursor-pointer p-2 flex-1 hover:bg-slate-50 rounded-xl transition-colors">
        <input 
          type="radio" 
          name="sex"
          className="w-6 h-6 text-medical-600" 
          checked={formData.sex === 'M'} 
          onChange={() => handleChange('sex', 'M')} 
        />
        <span className="text-lg font-bold">Masculino</span>
      </label>
      <label className="flex items-center gap-3 cursor-pointer p-2 flex-1 hover:bg-slate-50 rounded-xl transition-colors">
        <input 
          type="radio" 
          name="sex"
          className="w-6 h-6 text-medical-600" 
          checked={formData.sex === 'F'} 
          onChange={() => handleChange('sex', 'F')} 
        />
        <span className="text-lg font-bold">Feminino</span>
      </label>
    </div>
  </div>

    {/* Campo Concelho */}
    <div>
    <label className="block text-lg font-black text-slate-700 mb-2">Concelho de Residência</label>
    <select 
      className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold outline-none focus:border-medical-500"
      value={formData.concelho || ''} 
      onChange={e => {
        handleChange('concelho', e.target.value);
        if (e.target.value !== 'Outros') handleChange('concelhoOutro', '');
      }}
    >
      <option value="">Selecione...</option>
      <option value="Arcos Valdevez">Arcos de Valdevez</option>
      <option value="Caminha">Caminha</option>
      <option value="Melgaço">Melgaço</option>
      <option value="Monção">Monção</option>
      <option value="Paredes de Coura">Paredes de Coura</option>
      <option value="Ponte da Barca">Ponte da Barca</option>
      <option value="Ponte de Lima">Ponte de Lima</option>
      <option value="Valença">Valença</option>
      <option value="Viana do Castelo">Viana do Castelo</option>
      <option value="Vila Nova Cerveira">Vila Nova de Cerveira</option>
      <option value="Outros">Outros (Especificar)</option>
    </select>
  </div>

   {/* Campo condicional para "Outro" Concelho */}
   {formData.concelho === 'Outros' && (
    <div className="col-span-2 animate-in slide-in-from-top-2 duration-300">
      <label className="block text-lg font-black text-medical-700 mb-2">Especifique o Concelho</label>
      <input 
        type="text" 
        placeholder="Escreva o nome do concelho..."
        className="w-full text-xl border-4 border-medical-200 rounded-2xl p-4 font-bold outline-none focus:border-medical-500 bg-medical-50"
        value={formData.concelhoOutro || ''} 
        onChange={e => handleChange('concelhoOutro', e.target.value)} 
      />
         </div>  )}
</div>
                <div>
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Nº SNS (9 algarismos)
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={9}
                    className="w-full text-2xl border-4 border-slate-200 rounded-2xl p-4 font-mono font-bold"
                    value={formData.sns || ''}
                    onChange={(e) =>
                      handleChange(
                        'sns',
                        e.target.value.replace(/\D/g, '').slice(0, 9)
                      )
                    }
                  />
                </div>
                <div>
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Nº Processo (max 10)
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    className="w-full text-2xl border-4 border-slate-200 rounded-2xl p-4 font-mono font-bold"
                    value={formData.processNumber || ''}
                    onChange={(e) =>
                      handleChange(
                        'processNumber',
                        e.target.value.replace(/\D/g, '').slice(0, 10)
                      )
                    }
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Data Nascimento (DD/MM/AA)
                  </label>
                  <div className="flex gap-4">
                    <input
                      placeholder="Dia"
                      maxLength={2}
                      className="w-24 text-center text-2xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                      value={dobDay}
                      onChange={(e) =>
                        setDobDay(e.target.value.replace(/\D/g, '').slice(0, 2))
                      }
                    />
                    <input
                      placeholder="Mês"
                      maxLength={2}
                      className="w-24 text-center text-2xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                      value={dobMonth}
                      onChange={(e) =>
                        setDobMonth(
                          e.target.value.replace(/\D/g, '').slice(0, 2)
                        )
                      }
                    />
                    <input
                      placeholder="Ano"
                      maxLength={4}
                      className="w-32 text-center text-2xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                      value={dobYear}
                      onChange={(e) =>
                        setDobYear(
                          e.target.value.replace(/\D/g, '').slice(0, 4)
                        )
                      }
                    />
                    <div className="bg-medical-100 flex items-center px-6 rounded-2xl font-black text-3xl text-medical-700">
                      {formData.age || '-'}{' '}
                      <span className="text-sm ml-2 uppercase">Anos</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-8 bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
              <h3 className="text-xl font-black text-medical-800 uppercase tracking-[0.2em] border-l-8 border-medical-600 pl-4">
                Clínica
              </h3>
              <div className="space-y-8">
                <div className="flex gap-8 p-4 bg-white rounded-2xl border-2 border-slate-200">
                  <label className="flex items-center gap-4 cursor-pointer p-2 flex-1 hover:bg-slate-50 rounded-xl transition-colors">
                    <input
                      type="radio"
                      className="w-8 h-8 text-medical-600"
                      checked={formData.diseaseType === DiseaseType.Oncologico}
                      onChange={() =>
                        handleChange('diseaseType', DiseaseType.Oncologico)
                      }
                    />
                    <span className="text-xl font-black">Oncológico</span>
                  </label>
                  <label className="flex items-center gap-4 cursor-pointer p-2 flex-1 hover:bg-slate-50 rounded-xl transition-colors">
                    <input
                      type="radio"
                      className="w-8 h-8 text-medical-600"
                      checked={
                        formData.diseaseType === DiseaseType.NaoOncologico
                      }
                      onChange={() =>
                        handleChange('diseaseType', DiseaseType.NaoOncologico)
                      }
                    />
                    <span className="text-xl font-black">Não Oncológico</span>
                  </label>
                </div>

                {formData.diseaseType === DiseaseType.Oncologico && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 bg-medical-50 border-2 border-medical-200 rounded-2xl animate-in slide-in-from-top-4">
                    <div className="flex items-center gap-4">
                      <input
                        type="checkbox"
                        id="treatment"
                        className="w-8 h-8 rounded-lg"
                        checked={formData.inTreatment || false}
                        onChange={(e) =>
                          handleChange('inTreatment', e.target.checked)
                        }
                      />
                      <label
                        htmlFor="treatment"
                        className="text-lg font-black text-medical-900 leading-tight"
                      >
                        Em tratamento dirigido à doença
                      </label>
                    </div>
                    <div>
                      <label className="block text-sm font-black text-medical-700 uppercase mb-1">
                        Mês/Ano Diagnóstico
                      </label>
                      <input
                        type="month"
                        className="w-full text-lg border-2 border-medical-200 rounded-xl p-3 font-bold"
                        value={formData.diagnosisDate || ''}
                        onChange={(e) =>
                          handleChange('diagnosisDate', e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Diagnóstico Principal
                  </label>
                  <select
                    className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                    value={formData.diagnosis || ''}
                    onChange={(e) => handleChange('diagnosis', e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {(formData.diseaseType === DiseaseType.Oncologico
                      ? ONCOLOGY_DISEASES
                      : NON_ONCOLOGY_DISEASES
                    ).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-12">
            <section className="space-y-8 bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
              <h3 className="text-xl font-black text-medical-800 uppercase tracking-[0.2em] border-l-8 border-medical-600 pl-4">
                Fluxo
              </h3>
              <div className="grid grid-cols-2 gap-8">
                <div className="col-span-2">
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Tipo de Origem
                  </label>
                  <select
                    className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                    value={formData.origin}
                    onChange={(e) => {
                      handleChange('origin', e.target.value);
                      handleChange('originDetail', '');
                    }}
                  >
                    {Object.values(OriginType).map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                {getOriginDetailList().length > 0 && (
                  <div className="col-span-2 animate-in fade-in duration-300">
                    <label className="block text-lg font-black text-slate-700 mb-2">
                      Serviço / Unidade de Origem
                    </label>
                    <select
                      className="w-full text-xl border-4 border-medical-200 bg-white rounded-2xl p-4 font-bold"
                      value={formData.originDetail || ''}
                      onChange={(e) =>
                        handleChange('originDetail', e.target.value)
                      }
                    >
                      <option value="">Selecione o serviço...</option>
                      {getOriginDetailList().map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Data Pedido
                  </label>
                  <input
                    type="date"
                    className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                    value={formData.requestDate || ''}
                    onChange={(e) =>
                      handleChange('requestDate', e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Tipologia 1ª Aval.
                  </label>
                  <select
                    className="w-full text-xl border-4 border-medical-300 bg-medical-50 rounded-2xl p-4 font-black"
                    value={formData.typology || ''}
                    onChange={(e) => handleChange('typology', e.target.value)}
                  >
                    <option value="">(Pendente)</option>
                    <option value="EIHSCP">EIHSCP</option>
                    <option value="C.Ext">C.Ext</option>
                    <option value="ECSCP">ECSCP</option>
                    <option value="H. Dia">H. Dia</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-8 bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
              <h3 className="text-xl font-black text-emerald-800 uppercase tracking-[0.2em] border-l-8 border-emerald-600 pl-4">
                Atividade Assistencial
              </h3>
              <div className="grid grid-cols-1 gap-6">
                {(['EIHSCP', 'CExt', 'ECSCP', 'HDia', 'CAberta'] as const).map(
                  (v) => (
                    <div
                      key={v}
                      className="flex items-center justify-between bg-white p-4 rounded-2xl border-2 border-slate-100 shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <input
                          type="checkbox"
                          className="w-8 h-8 rounded-lg"
                          checked={formData.activity?.[v]?.enabled || false}
                          onChange={(e) =>
                            handleActivityChange(v, 'enabled', e.target.checked)
                          }
                        />
                        <span className="text-xl font-black text-slate-800">
                          {v === 'CExt'
                            ? 'Consulta Externa'
                            : v === 'HDia'
                            ? 'Hospital Dia'
                            : v === 'CAberta'
                            ? 'Consulta Aberta'
                            : v}
                        </span>
                      </div>
                      {formData.activity?.[v]?.enabled && (
                        <div className="flex items-center gap-4 animate-in slide-in-from-right-4">
                          <span className="text-sm font-black text-slate-400 uppercase">
                            Nº Avaliações:
                          </span>
                          <input
                            type="text"
                            maxLength={2}
                            className="w-20 text-center text-xl border-2 border-medical-200 rounded-xl p-2 font-mono font-bold"
                            value={formData.activity[v].count || ''}
                            onChange={(e) =>
                              handleActivityChange(
                                v,
                                'count',
                                parseInt(e.target.value.replace(/\D/g, '')) || 0
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            </section>

            <section className="space-y-8 bg-slate-50 p-8 rounded-3xl border-2 border-slate-100">
              <h3 className="text-xl font-black text-medical-800 uppercase tracking-[0.2em] border-l-8 border-medical-600 pl-4">
                Saída / Alta
              </h3>
              <div className="grid grid-cols-2 gap-8">
                <div className="col-span-2">
                  <label className="block text-lg font-black text-slate-700 mb-2">
                    Data Alta Equipa
                  </label>
                  <input
                    type="date"
                    className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                    value={formData.teamDischargeDate || ''}
                    onChange={(e) =>
                      handleChange('teamDischargeDate', e.target.value)
                    }
                  />
                </div>

                {formData.teamDischargeDate && (
                  <>
                    <div className="col-span-2">
                      <label className="block text-lg font-black text-slate-700 mb-2">
                        Motivo de Alta
                      </label>
                      <select
                        className="w-full text-xl border-4 border-slate-200 rounded-2xl p-4 font-bold"
                        value={formData.dischargeReason || ''}
                        onChange={(e) =>
                          handleChange('dischargeReason', e.target.value)
                        }
                      >
                        <option value="">Selecione...</option>
                        {Object.values(DischargeReason).map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    {formData.dischargeReason === DischargeReason.Obito && (
                      <div className="col-span-2 space-y-8 animate-in slide-in-from-top-6">
                        <div className="p-6 bg-slate-100 border-2 border-slate-300 rounded-2xl">
                          <label className="block text-lg font-black text-slate-800 mb-2 italic">
                            Local de Óbito
                          </label>
                          <select
                            className="w-full text-xl border-4 border-white rounded-2xl p-4 font-bold shadow-sm"
                            value={formData.deathLocation || ''}
                            onChange={(e) =>
                              handleChange('deathLocation', e.target.value)
                            }
                          >
                            <option value="">Selecione local...</option>
                            {Object.values(DeathLocation).map((l) => (
                              <option key={l} value={l}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </div>

                        {formData.typology ? (
                          <div className="p-8 bg-red-50 border-4 border-red-100 rounded-[2.5rem] space-y-6 shadow-xl">
                            <h4 className="text-2xl font-black text-red-800 flex items-center gap-4 italic tracking-tighter">
                              🕊️ Familiar de Referência (Luto)
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="col-span-2">
                                <label className="block text-base font-black text-red-900 uppercase">
                                  Nome Completo do Familiar
                                </label>
                                <input
                                  type="text"
                                  className="w-full border-2 border-red-200 rounded-2xl p-4 text-xl font-bold focus:ring-4 focus:ring-red-200"
                                  value={formData.familiarRef || ''}
                                  onChange={(e) =>
                                    handleChange('familiarRef', e.target.value)
                                  }
                                />
                              </div>
                              <div>
                                <label className="block text-base font-black text-red-900 uppercase">
                                  Parentesco
                                </label>
                                <input
                                  type="text"
                                  className="w-full border-2 border-red-200 rounded-2xl p-4 text-xl font-bold"
                                  value={formData.parentescoRef || ''}
                                  onChange={(e) =>
                                    handleChange(
                                      'parentescoRef',
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                              <div>
                                <label className="block text-base font-black text-red-900 uppercase">
                                  Número de Contacto (9 dígitos)
                                </label>
                                <input
                                  type="text"
                                  maxLength={9}
                                  className="w-full border-2 border-red-200 rounded-2xl p-4 text-xl font-bold font-mono"
                                  value={formData.contactoRef || ''}
                                  onChange={(e) =>
                                    handleChange(
                                      'contactoRef',
                                      e.target.value
                                        .replace(/\D/g, '')
                                        .slice(0, 9)
                                    )
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-8 bg-slate-100 border-4 border-slate-200 border-dashed rounded-[2.5rem] text-center">
                            <p className="text-slate-500 font-bold italic">
                              ⚠️ Preencha a 'Tipologia 1ª Aval.' para
                              desbloquear os dados de familiar de referência.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="mt-20 pt-10 border-t-4 flex justify-end gap-10">
          <button
            type="button"
            onClick={onClose}
            className="px-14 py-6 bg-slate-100 text-slate-500 rounded-3xl font-black text-2xl hover:bg-slate-200 transition-all uppercase tracking-[0.2em]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-16 py-6 bg-medical-600 text-white rounded-3xl font-black text-2xl shadow-2xl shadow-medical-600/30 hover:bg-medical-700 hover:-translate-y-1 transition-all uppercase tracking-[0.2em]"
          >
            Gravar Registo
          </button>
        </div>
      </form>
    </div>
  );
};
