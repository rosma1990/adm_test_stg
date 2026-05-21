import { createClient } from '@/lib/utils/supabase/server';

/**
 * Normaliza un string removiendo acentos/diacríticos, convirtiendo a minúsculas
 * y eliminando espacios en blanco sobrantes en los extremos.
 */
export function cleanString(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remueve tildes / diacríticos
    .toLowerCase()
    .trim();
}

export interface ResolvedInstitution {
  id: string;
  nombre: string;
  logo_url: string | null;
}

/**
 * Resuelve una institución a partir de la sede del usuario (que puede ser un UUID o un nombre de sede).
 * Utiliza comparación normalizada para evitar fallos por tildes o variaciones de mayúsculas/minúsculas.
 */
export async function resolveInstitution(sede: string | undefined | null): Promise<ResolvedInstitution | null> {
  if (!sede) return null;
  
  const supabase = await createClient();
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sede);
  
  if (isUUID) {
    const { data } = await supabase
      .from('instituciones')
      .select('id, nombre, logo_url')
      .eq('id', sede)
      .eq('activa', true)
      .maybeSingle();
    return data || null;
  }
  
  // Si no es un UUID, obtenemos todas las instituciones activas y hacemos un match robusto por nombre
  const { data: institutions } = await supabase
    .from('instituciones')
    .select('id, nombre, logo_url')
    .eq('activa', true);
    
  if (!institutions) return null;
  
  const cleanedSede = cleanString(sede);
  const matched = institutions.find(inst => cleanString(inst.nombre) === cleanedSede);
  
  return matched || null;
}
