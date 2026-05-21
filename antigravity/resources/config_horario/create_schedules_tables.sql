-- ============================================================
-- Configuración de Horarios de Atención por Institución
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================

-- 1. Tabla principal: días en que la institución atiende
CREATE TABLE IF NOT EXISTS public.institution_schedules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institucion_id  UUID NOT NULL REFERENCES public.instituciones(id) ON DELETE CASCADE,
  day_of_week     INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  -- 0=Domingo, 1=Lunes, 2=Martes, 3=Miércoles, 4=Jueves, 5=Viernes, 6=Sábado
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institucion_id, day_of_week)
);

COMMENT ON TABLE public.institution_schedules IS
  'Días de la semana en que una institución ofrece evaluaciones presenciales.';
COMMENT ON COLUMN public.institution_schedules.day_of_week IS
  '0=Domingo, 1=Lunes, 2=Martes, 3=Miércoles, 4=Jueves, 5=Viernes, 6=Sábado';

-- 2. Tabla de bloques horarios por día, condicionados por rango de edad
--    Un mismo día puede tener múltiples bloques, cada uno para un rango
--    de edad distinto (en meses). NULL en age_min/max = sin restricción.
CREATE TABLE IF NOT EXISTS public.institution_schedule_slots (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id      UUID NOT NULL REFERENCES public.institution_schedules(id) ON DELETE CASCADE,
  start_time       TIME NOT NULL,
  end_time         TIME NOT NULL,
  -- Rango de edad en MESES del niño a evaluar
  -- NULL en ambos = aplica a todas las edades
  age_min_months   INTEGER DEFAULT NULL,
  age_max_months   INTEGER DEFAULT NULL,
  -- Etiqueta legible opcional (ej. "0 – 24 meses", "Todas las edades")
  age_group_label  VARCHAR(60) DEFAULT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Validaciones
  CHECK (start_time < end_time),
  CHECK (age_min_months IS NULL OR age_min_months >= 0),
  CHECK (age_max_months IS NULL OR age_max_months > 0),
  CHECK (
    age_min_months IS NULL OR
    age_max_months IS NULL OR
    age_min_months < age_max_months
  )
);

COMMENT ON TABLE public.institution_schedule_slots IS
  'Bloques de horario condicionados por edad (meses). Un mismo día puede tener varios bloques para distintos grupos etarios.';
COMMENT ON COLUMN public.institution_schedule_slots.age_min_months IS
  'Edad mínima del niño en meses para este bloque. NULL = sin límite inferior.';
COMMENT ON COLUMN public.institution_schedule_slots.age_max_months IS
  'Edad máxima del niño en meses para este bloque. NULL = sin límite superior.';
COMMENT ON COLUMN public.institution_schedule_slots.age_group_label IS
  'Etiqueta legible del grupo de edad, ej: "0 – 24 meses", "Todas las edades".';

-- 3. Índices para consultas rápidas desde la app móvil
CREATE INDEX IF NOT EXISTS idx_institution_schedules_inst
  ON public.institution_schedules (institucion_id);

CREATE INDEX IF NOT EXISTS idx_institution_schedules_lookup
  ON public.institution_schedules (institucion_id, day_of_week);

CREATE INDEX IF NOT EXISTS idx_institution_schedule_slots_schedule
  ON public.institution_schedule_slots (schedule_id);

-- Índice para filtrar por edad desde la app móvil
CREATE INDEX IF NOT EXISTS idx_institution_schedule_slots_age
  ON public.institution_schedule_slots (age_min_months, age_max_months);

-- 4. Trigger para auto-actualizar updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_institution_schedules_updated_at ON public.institution_schedules;
CREATE TRIGGER trg_institution_schedules_updated_at
  BEFORE UPDATE ON public.institution_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. RLS (Row Level Security)
ALTER TABLE public.institution_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_schedule_slots ENABLE ROW LEVEL SECURITY;

-- Lectura pública (app móvil sin autenticación)
CREATE POLICY "public_read_institution_schedules"
  ON public.institution_schedules FOR SELECT
  USING (true);

CREATE POLICY "public_read_institution_schedule_slots"
  ON public.institution_schedule_slots FOR SELECT
  USING (true);

-- Escritura: solo usuarios autenticados (coordinador/superadmin)
-- La validación de rol se hace a nivel de aplicación (Server Actions)
CREATE POLICY "auth_write_institution_schedules"
  ON public.institution_schedules FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "auth_write_institution_schedule_slots"
  ON public.institution_schedule_slots FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- CONSULTA DE EJEMPLO PARA LA APP MÓVIL
-- Obtener disponibilidad de una sede en un día específico
-- para un niño de 18 meses:
-- ============================================================
-- SELECT s.day_of_week, sl.start_time, sl.end_time,
--        sl.age_group_label, sl.age_min_months, sl.age_max_months
-- FROM institution_schedules s
-- JOIN institution_schedule_slots sl ON sl.schedule_id = s.id
-- WHERE s.institucion_id = '<uuid-de-la-sede>'
--   AND s.day_of_week = 1  -- Lunes
--   AND (sl.age_min_months IS NULL OR sl.age_min_months <= 18)
--   AND (sl.age_max_months IS NULL OR sl.age_max_months > 18)
-- ORDER BY sl.start_time;
