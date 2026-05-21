'use client';

import React, { useState, useTransition, useCallback } from 'react';
import {
  saveInstitutionSchedule,
  fetchInstitutionSchedule,
  type ScheduleSlot,
  type DaySchedule,
} from './actions';

// ── Types ────────────────────────────────────────────────────
type Institution = { id: string; nombre: string };
type DayConfig = { active: boolean; slots: ScheduleSlot[] };
type WeekConfig = { [dayOfWeek: number]: DayConfig };

type Props = {
  instituciones: Institution[];
  initialInstitucionId: string | null;
  initialSchedule: DaySchedule[];
  currentUserRole: string;
  currentUserSedeId: string | null;
};

// ── Day Constants ─────────────────────────────────────────────
const DAYS = [
  { label: 'Lunes',     short: 'Lun', value: 1, activeBtn: 'bg-[#005ea1] text-white border-[#005ea1]',      bar: 'bg-[#005ea1]',    label_color: 'text-[#005ea1]',    card_bg: 'bg-[#005ea1]/5',   preview_bg: 'bg-[#005ea1]/15',   preview_text: 'text-[#005ea1]' },
  { label: 'Martes',    short: 'Mar', value: 2, activeBtn: 'bg-[#7548a9] text-white border-[#7548a9]',      bar: 'bg-[#7548a9]',    label_color: 'text-[#7548a9]',    card_bg: 'bg-[#7548a9]/5',   preview_bg: 'bg-[#7548a9]/15',   preview_text: 'text-[#7548a9]' },
  { label: 'Miércoles', short: 'Mié', value: 3, activeBtn: 'bg-[#4d5d73] text-white border-[#4d5d73]',      bar: 'bg-[#4d5d73]',    label_color: 'text-[#4d5d73]',    card_bg: 'bg-[#4d5d73]/5',   preview_bg: 'bg-[#4d5d73]/15',   preview_text: 'text-[#4d5d73]' },
  { label: 'Jueves',    short: 'Jue', value: 4, activeBtn: 'bg-emerald-600 text-white border-emerald-600',  bar: 'bg-emerald-500',   label_color: 'text-emerald-600',  card_bg: 'bg-emerald-50',    preview_bg: 'bg-emerald-100',    preview_text: 'text-emerald-700' },
  { label: 'Viernes',   short: 'Vie', value: 5, activeBtn: 'bg-amber-500 text-white border-amber-500',      bar: 'bg-amber-500',     label_color: 'text-amber-600',    card_bg: 'bg-amber-50',      preview_bg: 'bg-amber-100',      preview_text: 'text-amber-700' },
  { label: 'Sábado',    short: 'Sáb', value: 6, activeBtn: 'bg-rose-500 text-white border-rose-500',        bar: 'bg-rose-500',      label_color: 'text-rose-600',     card_bg: 'bg-rose-50',       preview_bg: 'bg-rose-100',       preview_text: 'text-rose-700' },
  { label: 'Domingo',   short: 'Dom', value: 0, activeBtn: 'bg-slate-500 text-white border-slate-500',      bar: 'bg-slate-400',     label_color: 'text-slate-600',    card_bg: 'bg-slate-50',      preview_bg: 'bg-slate-100',      preview_text: 'text-slate-600' },
];

// ── Age Group Presets ─────────────────────────────────────────
const AGE_GROUPS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Todas las edades',  min: null, max: null },
  { label: '0 – 12 meses',      min: 0,   max: 12   },
  { label: '12 – 24 meses',     min: 12,  max: 24   },
  { label: '24 – 36 meses',     min: 24,  max: 36   },
  { label: '36 – 48 meses',     min: 36,  max: 48   },
  { label: '48 – 60 meses',     min: 48,  max: 60   },
  { label: '60+ meses',         min: 60,  max: null  },
];
const CUSTOM_KEY = 'custom';

function getAgeGroupKey(min: number | null, max: number | null): string {
  const idx = AGE_GROUPS.findIndex(g => g.min === min && g.max === max);
  return idx >= 0 ? String(idx) : CUSTOM_KEY;
}

function getAgeShortLabel(min: number | null, max: number | null): string {
  if (min === null && max === null) return 'Todas';
  if (min !== null && max === null) return `${min}m+`;
  if (min === null && max !== null) return `0–${max}m`;
  return `${min}–${max}m`;
}

const DEFAULT_SLOT: ScheduleSlot = {
  start_time: '08:00',
  end_time: '12:00',
  age_min_months: null,
  age_max_months: null,
  age_group_label: 'Todas las edades',
};

// ── Helpers ──────────────────────────────────────────────────
function initWeekConfig(schedule: DaySchedule[]): WeekConfig {
  const config: WeekConfig = {};
  for (let i = 0; i <= 6; i++) config[i] = { active: false, slots: [] };
  for (const day of schedule) {
    config[day.day_of_week] = {
      active: true,
      slots: day.slots.length > 0 ? day.slots : [{ ...DEFAULT_SLOT }],
    };
  }
  return config;
}

function weekConfigToSchedules(config: WeekConfig): DaySchedule[] {
  return Object.entries(config)
    .filter(([, c]) => c.active && c.slots.length > 0)
    .map(([day, c]) => ({ day_of_week: parseInt(day), slots: c.slots }));
}

// ── Main Component ───────────────────────────────────────────
export default function HorariosClient({
  instituciones,
  initialInstitucionId,
  initialSchedule,
  currentUserRole,
  currentUserSedeId,
}: Props) {
  const isSuperadmin = currentUserRole === 'superadmin';

  const [selectedInstitucionId, setSelectedInstitucionId] = useState<string>(
    initialInstitucionId || instituciones[0]?.id || ''
  );
  const [weekConfig, setWeekConfig] = useState<WeekConfig>(() => initWeekConfig(initialSchedule));
  const [savedWeekConfig, setSavedWeekConfig] = useState<WeekConfig>(() => initWeekConfig(initialSchedule));
  const [beforeDays, setBeforeDays] = useState<number | null>(() => {
    return initialSchedule[0]?.before_days ?? null;
  });
  const [savedBeforeDays, setSavedBeforeDays] = useState<number | null>(() => {
    return initialSchedule[0]?.before_days ?? null;
  });
  const [isPending, startTransition] = useTransition();
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const handleInstitutionChange = useCallback(async (id: string) => {
    setSelectedInstitucionId(id);
    setIsLoadingSchedule(true);
    const { data } = await fetchInstitutionSchedule(id);
    const newConfig = initWeekConfig(data || []);
    setWeekConfig(newConfig);
    setSavedWeekConfig(newConfig);
    const loadedBeforeDays = data?.[0]?.before_days ?? null;
    setBeforeDays(loadedBeforeDays);
    setSavedBeforeDays(loadedBeforeDays);
    setIsLoadingSchedule(false);
  }, []);

  const toggleDay = (dayValue: number) => {
    setWeekConfig(prev => ({
      ...prev,
      [dayValue]: {
        active: !prev[dayValue].active,
        slots: !prev[dayValue].active && prev[dayValue].slots.length === 0
          ? [{ ...DEFAULT_SLOT }]
          : prev[dayValue].slots,
      },
    }));
  };

  const addSlot = (dayValue: number) => {
    setWeekConfig(prev => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        slots: [...prev[dayValue].slots, { ...DEFAULT_SLOT }],
      },
    }));
  };

  const removeSlot = (dayValue: number, slotIndex: number) => {
    setWeekConfig(prev => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        slots: prev[dayValue].slots.filter((_, i) => i !== slotIndex),
      },
    }));
  };

  const updateSlot = (dayValue: number, slotIndex: number, patch: Partial<ScheduleSlot>) => {
    setWeekConfig(prev => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        slots: prev[dayValue].slots.map((s, i) => (i === slotIndex ? { ...s, ...patch } : s)),
      },
    }));
  };

  const handleReset = () => {
    setWeekConfig({ ...savedWeekConfig });
    setBeforeDays(savedBeforeDays);
  };

  const handleSave = () => {
    if (!selectedInstitucionId) {
      showToast('error', 'Selecciona una institución antes de guardar.');
      return;
    }
    startTransition(async () => {
      const daySchedules = weekConfigToSchedules(weekConfig);
      const { success, error } = await saveInstitutionSchedule(selectedInstitucionId, daySchedules, beforeDays);
      if (success) {
        setSavedWeekConfig({ ...weekConfig });
        setSavedBeforeDays(beforeDays);
        showToast('success', '¡Horario guardado exitosamente!');
      } else {
        showToast('error', error || 'Error al guardar el horario.');
      }
    });
  };

  const selectedInstitution = instituciones.find(i => i.id === selectedInstitucionId);
  const activeDays = DAYS.filter(d => weekConfig[d.value]?.active);
  const totalSlots = Object.values(weekConfig).reduce((sum, c) => sum + (c.active ? c.slots.length : 0), 0);

  return (
    <div className="max-w-container-max mx-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-20 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl border text-sm font-medium ${
          toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span className="material-symbols-outlined text-[18px]">
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {toast.message}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-xl">
        <div>
          <nav className="flex gap-2 text-xs text-on-surface-variant mb-2">
            <span>Configuración</span><span>/</span>
            <span className="text-primary font-medium">Horarios de Atención</span>
          </nav>
          <h1 className="font-h2 text-h2 text-on-surface">Configuración de Horarios</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Define días, bloques de horario y grupos de edad para cada día de atención.
          </p>
        </div>
        <div className="flex gap-md shrink-0">
          <button onClick={handleReset} disabled={isPending || isLoadingSchedule}
            className="px-lg py-sm border border-outline text-primary font-label-md rounded-xl hover:bg-primary/5 transition-all disabled:opacity-50">
            Restablecer
          </button>
          <button onClick={handleSave} disabled={isPending || isLoadingSchedule}
            className="px-xl py-sm bg-primary text-on-primary font-label-md rounded-xl shadow-sm hover:opacity-90 transition-all active:scale-95 flex items-center gap-2 disabled:opacity-60">
            {isPending
              ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <span className="material-symbols-outlined text-[18px]">save</span>}
            {isPending ? 'Guardando…' : 'Guardar Cambios'}
          </button>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-12 gap-lg">

        {/* ════ Left Column (8 cols) ════ */}
        <div className="col-span-12 lg:col-span-8 space-y-lg">

          {/* Top Row: Institution + Anticipation settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {/* Institution Selector */}
            <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant flex flex-col justify-between min-h-[190px]">
              <div className="space-y-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined">location_on</span>
                  </div>
                  <div>
                    <h2 className="font-h3 text-h3 text-on-surface">Institución</h2>
                    <p className="text-[12px] text-on-surface-variant">
                      {isSuperadmin ? 'Selecciona la sede para configurar sus horarios' : 'Horarios para tu sede asignada'}
                    </p>
                  </div>
                </div>

                {isSuperadmin ? (
                  <select id="institution-selector" value={selectedInstitucionId}
                    onChange={e => handleInstitutionChange(e.target.value)}
                    disabled={isLoadingSchedule}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-md py-sm font-label-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition disabled:opacity-60">
                    {instituciones.map(inst => <option key={inst.id} value={inst.id}>{inst.nombre}</option>)}
                  </select>
                ) : (
                  <div className="flex items-center gap-3 p-md bg-surface-container-low rounded-xl border border-outline-variant/50">
                    <span className="material-symbols-outlined text-primary">business</span>
                    <span className="font-label-md text-on-surface font-semibold truncate max-w-[150px] sm:max-w-none">{selectedInstitution?.nombre || 'Mi Institución'}</span>
                    <span className="ml-auto text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium shrink-0">Tu sede</span>
                  </div>
                )}
              </div>

              {isLoadingSchedule && (
                <div className="mt-md flex items-center gap-2 text-on-surface-variant text-sm">
                  <span className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  Cargando horarios…
                </div>
              )}
            </div>

            {/* Anticipation Configuration Card */}
            <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant flex flex-col justify-between min-h-[190px]">
              <div className="space-y-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary shrink-0">
                    <span className="material-symbols-outlined text-secondary">pending_actions</span>
                  </div>
                  <div>
                    <h2 className="font-h3 text-h3 text-on-surface">Anticipación de Citas</h2>
                    <p className="text-[12px] text-on-surface-variant">
                      Días mínimos requeridos para agendar o reasentar.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <input
                    id="before-days-input"
                    type="number"
                    min={0}
                    max={365}
                    value={beforeDays === null ? '' : beforeDays}
                    placeholder="3"
                    disabled={isLoadingSchedule}
                    onChange={e => {
                      const val = e.target.value === '' ? null : Math.max(0, parseInt(e.target.value) || 0);
                      setBeforeDays(val);
                    }}
                    className="w-full bg-white border border-outline-variant rounded-lg pl-3 pr-24 py-2 text-[14px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition disabled:opacity-60"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-on-surface-variant/70 font-semibold bg-surface-container px-2 py-0.5 rounded">
                    {beforeDays === null ? 'Default (3d)' : 'días'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-on-surface-variant leading-relaxed">
                {beforeDays === null || beforeDays === 3 ? (
                  <span className="text-primary font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">info</span>
                    Predeterminado de <strong>3 días</strong> de anticipación.
                  </span>
                ) : (
                  <span className="text-secondary font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    Configurado a <strong>{beforeDays} {beforeDays === 1 ? 'día' : 'días'}</strong> de anticipación.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Day Selector + Per-Day Slot Cards */}
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant">
            <h2 className="font-h3 text-h3 text-on-surface mb-1 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">calendar_today</span>
              Días y Horarios de Atención
            </h2>
            <p className="text-body-sm text-on-surface-variant mb-lg">
              Activa días y agrega bloques de horario independientes por grupo de edad.
            </p>

            {/* Day Toggle Buttons */}
            <div className="flex flex-wrap gap-sm mb-xl">
              {DAYS.map(day => {
                const isActive = weekConfig[day.value]?.active;
                return (
                  <button key={day.value} id={`day-btn-${day.value}`}
                    onClick={() => toggleDay(day.value)} title={day.label}
                    className={`w-14 h-14 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95 select-none font-semibold ${
                      isActive ? `${day.activeBtn} shadow-md` : 'border-outline-variant text-on-surface-variant hover:border-primary/40 bg-white'
                    }`}>
                    <span className="text-[9px] uppercase font-bold opacity-80 tracking-wide">{day.short.charAt(0)}</span>
                    <span className="text-[12px]">{day.short}</span>
                    {isActive && <span className="material-symbols-outlined text-[10px] mt-0.5">check</span>}
                  </button>
                );
              })}
            </div>

            {/* Per-Day Slot Cards */}
            <div className="space-y-md">
              {activeDays.length === 0 ? (
                <div className="py-10 flex flex-col items-center gap-3 text-on-surface-variant border-2 border-dashed border-outline-variant rounded-xl">
                  <span className="material-symbols-outlined text-4xl opacity-30">event_busy</span>
                  <p className="text-sm font-medium">Selecciona al menos un día de atención</p>
                  <p className="text-xs opacity-70">Haz clic en los botones de arriba para activar días</p>
                </div>
              ) : (
                activeDays.map(day => (
                  <DayCard key={day.value} day={day}
                    slots={weekConfig[day.value].slots}
                    onAddSlot={() => addSlot(day.value)}
                    onRemoveSlot={(i) => removeSlot(day.value, i)}
                    onUpdateSlot={(i, patch) => updateSlot(day.value, i, patch)}
                    onDeactivate={() => toggleDay(day.value)}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* ════ Right Column (4 cols) ════ */}
        <div className="col-span-12 lg:col-span-4 space-y-lg">

          {/* Weekly Preview */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
            <div className="bg-primary p-md text-on-primary">
              <h3 className="font-label-md text-label-md flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">visibility</span>
                Vista Previa Semanal
              </h3>
            </div>
            <div className="p-lg space-y-2">
              {DAYS.map(day => {
                const config = weekConfig[day.value];
                const isActive = config?.active;
                return (
                  <div key={day.value} className={`flex gap-md transition-opacity duration-200 ${!isActive ? 'opacity-30' : ''}`}>
                    <div className="w-8 text-[11px] font-bold text-on-surface-variant pt-1 shrink-0">{day.short}</div>
                    <div className="flex-1 space-y-1 min-w-0">
                      {isActive && config.slots.length > 0 ? (
                        config.slots.map((slot, si) => (
                          <div key={si} className={`rounded-lg flex flex-col px-2 py-1 ${day.preview_bg}`}>
                            <span className={`text-[9px] font-bold ${day.preview_text}`}>
                              {slot.start_time || '--:--'} – {slot.end_time || '--:--'}
                            </span>
                            <span className="text-[8px] text-on-surface-variant/70 flex items-center gap-0.5">
                              <span className="material-symbols-outlined text-[8px]">child_care</span>
                              {getAgeShortLabel(slot.age_min_months, slot.age_max_months)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="h-5 border-2 border-dashed border-outline-variant rounded-full flex items-center justify-center">
                          <span className="text-[9px] font-medium text-on-surface-variant">
                            {isActive ? 'Sin bloques' : 'Sin atención'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-md bg-surface-container-low border-t border-outline-variant">
              <p className="text-[11px] text-on-surface-variant leading-tight">
                <span className="font-bold text-primary">Nota:</span> La app móvil filtrará los bloques según la edad del niño en meses.
              </p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="bg-surface-container-lowest p-lg rounded-xl shadow-sm border border-outline-variant">
            <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-md">Resumen</h4>
            <div className="space-y-2">
              <StatRow icon="calendar_month" color="text-primary" label="Días activos" value={`${activeDays.length} / 7`} />
              <StatRow icon="schedule" color="text-secondary" label="Total de bloques" value={totalSlots} />
              <StatRow icon="child_care" color="text-tertiary" label="Grupos etarios únicos"
                value={new Set(Object.values(weekConfig).flatMap(c => c.active ? c.slots.map(s => `${s.age_min_months}|${s.age_max_months}`) : [])).size} />
            </div>
            {activeDays.length > 0 && (
              <div className="mt-md pt-md border-t border-outline-variant space-y-1.5">
                {activeDays.map(day => (
                  <div key={day.value} className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${day.bar}`} />
                      <span className="text-[11px] text-on-surface-variant">{day.label}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-on-surface">
                      {weekConfig[day.value].slots.length} bloque{weekConfig[day.value].slots.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="bg-tertiary-container/10 p-lg rounded-xl border border-tertiary/20 flex flex-col gap-md">
            <div className="w-9 h-9 rounded-lg bg-tertiary/10 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[18px]">info</span>
            </div>
            <h4 className="font-label-md text-label-md font-bold text-tertiary">Grupos de edad</h4>
            {[
              { icon: 'child_care', text: 'Cada bloque puede restringirse a un rango de edad específico.' },
              { icon: 'filter_alt', text: 'La app móvil filtrará los bloques disponibles según la edad del niño.' },
              { icon: 'add_circle', text: 'Agrega múltiples bloques por día para atender distintos grupos etarios.' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="material-symbols-outlined text-primary text-[14px] mt-0.5 shrink-0">{item.icon}</span>
                <span className="text-[11px] text-on-surface-variant leading-relaxed">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Day Card ─────────────────────────────────────────────────
type DayCardProps = {
  day: typeof DAYS[number];
  slots: ScheduleSlot[];
  onAddSlot: () => void;
  onRemoveSlot: (index: number) => void;
  onUpdateSlot: (index: number, patch: Partial<ScheduleSlot>) => void;
  onDeactivate: () => void;
};

function DayCard({ day, slots, onAddSlot, onRemoveSlot, onUpdateSlot, onDeactivate }: DayCardProps) {
  return (
    <div className="rounded-xl border border-outline-variant overflow-hidden">
      {/* Header */}
      <div className={`flex items-center justify-between px-md py-sm ${day.card_bg} border-b border-outline-variant/50`}>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${day.bar}`} />
          <span className={`font-label-md text-label-md font-bold ${day.label_color}`}>{day.label}</span>
          <span className="text-[10px] text-on-surface-variant bg-white/60 px-2 py-0.5 rounded-full border border-outline-variant/40">
            {slots.length} bloque{slots.length !== 1 ? 's' : ''}
          </span>
        </div>
        <button onClick={onDeactivate}
          className="flex items-center gap-1 text-[11px] text-on-surface-variant hover:text-error transition-colors px-2 py-1 rounded-lg hover:bg-error/5">
          <span className="material-symbols-outlined text-[14px]">close</span>Desactivar
        </button>
      </div>

      {/* Slots */}
      <div className="p-md space-y-md bg-white">
        {slots.length === 0 && (
          <p className="text-xs text-on-surface-variant italic text-center py-2">
            Sin bloques — agrega al menos uno para habilitar este día.
          </p>
        )}

        {slots.map((slot, index) => (
          <SlotRow
            key={index}
            slot={slot}
            index={index}
            day={day}
            onUpdate={(patch) => onUpdateSlot(index, patch)}
            onRemove={() => onRemoveSlot(index)}
          />
        ))}

        <button onClick={onAddSlot}
          className={`w-full py-sm border-2 border-dashed rounded-xl text-[12px] font-medium transition-all flex items-center justify-center gap-1.5 group border-outline-variant text-on-surface-variant hover:${day.label_color}`}>
          <span className="material-symbols-outlined text-[16px] group-hover:scale-110 transition-transform">add_circle</span>
          Agregar bloque para {day.label}
        </button>
      </div>
    </div>
  );
}

// ── Slot Row ─────────────────────────────────────────────────
type SlotRowProps = {
  slot: ScheduleSlot;
  index: number;
  day: typeof DAYS[number];
  onUpdate: (patch: Partial<ScheduleSlot>) => void;
  onRemove: () => void;
};

function SlotRow({ slot, index, day, onUpdate, onRemove }: SlotRowProps) {
  const BLOCK_NAMES = ['Bloque Mañana', 'Bloque Tarde', 'Bloque Adicional', 'Bloque Extra', `Bloque ${index + 1}`];
  const blockName = BLOCK_NAMES[index] ?? `Bloque ${index + 1}`;

  const ageKey = getAgeGroupKey(slot.age_min_months, slot.age_max_months);
  const isCustom = ageKey === CUSTOM_KEY;
  const isInvalidTime = slot.start_time && slot.end_time && slot.start_time >= slot.end_time;
  const isInvalidAge = isCustom &&
    slot.age_min_months !== null &&
    slot.age_max_months !== null &&
    slot.age_min_months >= slot.age_max_months;

  const handleAgeGroupChange = (key: string) => {
    if (key === CUSTOM_KEY) {
      onUpdate({ age_min_months: 0, age_max_months: 24, age_group_label: 'Personalizado' });
    } else {
      const group = AGE_GROUPS[parseInt(key)];
      if (group) onUpdate({ age_min_months: group.min, age_max_months: group.max, age_group_label: group.label });
    }
  };

  return (
    <div className={`rounded-xl border relative overflow-hidden transition-colors ${
      isInvalidTime || isInvalidAge ? 'border-error/30 bg-red-50' : 'border-outline-variant/60 bg-surface-container-low'
    }`}>
      {/* Left accent bar */}
      <div className={`absolute left-0 top-0 h-full w-1 ${day.bar}`} />

      <div className="pl-3 pr-md py-sm space-y-sm">
        {/* Block label + delete */}
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-bold uppercase tracking-wide ${day.label_color}`}>{blockName}</span>
          <button onClick={onRemove}
            className="w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors">
            <span className="material-symbols-outlined text-[15px]">delete</span>
          </button>
        </div>

        {/* Time Range */}
        <div className="flex items-center gap-sm">
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <span className="material-symbols-outlined text-[14px] text-on-surface-variant shrink-0">schedule</span>
            <input type="time" value={slot.start_time}
              onChange={e => onUpdate({ start_time: e.target.value })}
              className="flex-1 min-w-0 bg-white border border-outline-variant rounded-lg px-2 py-1 text-[13px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </div>
          <span className="text-on-surface-variant font-bold text-xs shrink-0">—</span>
          <input type="time" value={slot.end_time}
            onChange={e => onUpdate({ end_time: e.target.value })}
            className="flex-1 min-w-0 bg-white border border-outline-variant rounded-lg px-2 py-1 text-[13px] font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>

        {isInvalidTime && (
          <p className="text-[10px] text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-[11px]">warning</span>
            La hora de inicio debe ser anterior a la de fin.
          </p>
        )}

        {/* Age Group */}
        <div className="space-y-sm">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-[14px] text-on-surface-variant shrink-0">child_care</span>
            <select value={ageKey} onChange={e => handleAgeGroupChange(e.target.value)}
              className="flex-1 bg-white border border-outline-variant rounded-lg px-2 py-1 text-[12px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20">
              {AGE_GROUPS.map((g, i) => (
                <option key={i} value={String(i)}>{g.label}</option>
              ))}
              <option value={CUSTOM_KEY}>Personalizado…</option>
            </select>
          </div>

          {/* Custom age inputs */}
          {isCustom && (
            <div className="flex items-center gap-sm pl-5">
              <div className="flex-1 min-w-0">
                <label className="text-[10px] text-on-surface-variant block mb-0.5">Desde (meses)</label>
                <input type="number" min={0} max={999}
                  value={slot.age_min_months ?? ''}
                  placeholder="0"
                  onChange={e => {
                    const v = e.target.value === '' ? null : parseInt(e.target.value);
                    onUpdate({
                      age_min_months: v,
                      age_group_label: `${v ?? 0}–${slot.age_max_months ?? '∞'} meses`,
                    });
                  }}
                  className="w-full bg-white border border-outline-variant rounded-lg px-2 py-1 text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <span className="text-on-surface-variant text-xs shrink-0 mt-4">hasta</span>
              <div className="flex-1 min-w-0">
                <label className="text-[10px] text-on-surface-variant block mb-0.5">Hasta (meses)</label>
                <input type="number" min={1} max={999}
                  value={slot.age_max_months ?? ''}
                  placeholder="∞"
                  onChange={e => {
                    const v = e.target.value === '' ? null : parseInt(e.target.value);
                    onUpdate({
                      age_max_months: v,
                      age_group_label: `${slot.age_min_months ?? 0}–${v ?? '∞'} meses`,
                    });
                  }}
                  className="w-full bg-white border border-outline-variant rounded-lg px-2 py-1 text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
          )}

          {isInvalidAge && (
            <p className="text-[10px] text-error flex items-center gap-1 pl-5">
              <span className="material-symbols-outlined text-[11px]">warning</span>
              La edad mínima debe ser menor que la máxima.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Stat Row ─────────────────────────────────────────────────
function StatRow({ icon, color, label, value }: { icon: string; color: string; label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-on-surface-variant flex items-center gap-1.5">
        <span className={`material-symbols-outlined text-[14px] ${color}`}>{icon}</span>
        {label}
      </span>
      <span className="font-label-md text-on-surface font-bold">{value}</span>
    </div>
  );
}
