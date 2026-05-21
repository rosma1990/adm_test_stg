-- ============================================================
-- MIGRACIÓN: Agregar columnas de edad a institution_schedule_slots
-- Ejecutar en el SQL Editor de Supabase si ya creaste las tablas
-- con la versión anterior del script (sin columnas de edad).
-- ============================================================

-- Si la tabla institution_schedule_slots ya existe pero no tiene
-- las columnas age_min_months, age_max_months, age_group_label,
-- ejecuta este script para agregarlas sin perder datos.

ALTER TABLE public.institution_schedule_slots
  ADD COLUMN IF NOT EXISTS age_min_months  INTEGER DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS age_max_months  INTEGER DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS age_group_label VARCHAR(60) DEFAULT NULL;

-- Agregar validaciones (CHECK constraints)
-- Nota: ALTER TABLE ... ADD CONSTRAINT IF NOT EXISTS no existe en Postgres,
-- se usa DO $$ para verificar antes de agregar.

DO $$
BEGIN
  -- CHECK age_min_months >= 0
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'institution_schedule_slots_age_min_check'
      AND conrelid = 'public.institution_schedule_slots'::regclass
  ) THEN
    ALTER TABLE public.institution_schedule_slots
      ADD CONSTRAINT institution_schedule_slots_age_min_check
      CHECK (age_min_months IS NULL OR age_min_months >= 0);
  END IF;

  -- CHECK age_max_months > 0
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'institution_schedule_slots_age_max_check'
      AND conrelid = 'public.institution_schedule_slots'::regclass
  ) THEN
    ALTER TABLE public.institution_schedule_slots
      ADD CONSTRAINT institution_schedule_slots_age_max_check
      CHECK (age_max_months IS NULL OR age_max_months > 0);
  END IF;

  -- CHECK age_min < age_max when both set
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'institution_schedule_slots_age_range_check'
      AND conrelid = 'public.institution_schedule_slots'::regclass
  ) THEN
    ALTER TABLE public.institution_schedule_slots
      ADD CONSTRAINT institution_schedule_slots_age_range_check
      CHECK (
        age_min_months IS NULL OR
        age_max_months IS NULL OR
        age_min_months < age_max_months
      );
  END IF;
END $$;

-- Agregar índice de edad si no existe
CREATE INDEX IF NOT EXISTS idx_institution_schedule_slots_age
  ON public.institution_schedule_slots (age_min_months, age_max_months);

-- Comentarios
COMMENT ON COLUMN public.institution_schedule_slots.age_min_months IS
  'Edad mínima del niño en meses para este bloque. NULL = sin límite inferior.';
COMMENT ON COLUMN public.institution_schedule_slots.age_max_months IS
  'Edad máxima del niño en meses para este bloque. NULL = sin límite superior.';
COMMENT ON COLUMN public.institution_schedule_slots.age_group_label IS
  'Etiqueta legible del grupo de edad, ej: "0 – 36 meses", "Todas las edades".';

-- Verificación: confirma que las columnas fueron agregadas
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'institution_schedule_slots'
ORDER BY ordinal_position;
