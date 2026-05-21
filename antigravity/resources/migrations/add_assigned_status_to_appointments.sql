-- Migration: Add 'assigned' to appointments_status_check constraint
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)

-- 1. Drop the existing check constraint
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_check;

-- 2. Recreate the constraint including 'assigned'
ALTER TABLE appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending', 'confirmed', 'cancelled', 'assigned', 'completed'));
