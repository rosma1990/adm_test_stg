import { createAdminClient } from './supabase/admin';
import { headers } from 'next/headers';

type LogSecurityEventParams = {
  userName?: string;
  userRole?: string;
  action: string;
  module: string;
  details?: string;
  status: 'Éxito' | 'Fallido';
};

export async function logSecurityEvent(params: LogSecurityEventParams) {
  try {
    const supabase = createAdminClient();
    const headersList = await headers();
    
    // Get IP address if possible
    let ipAddress = 'Desconocida';
    const forwardedFor = headersList.get('x-forwarded-for');
    const realIp = headersList.get('x-real-ip');
    
    if (forwardedFor) {
      ipAddress = forwardedFor.split(',')[0].trim();
    } else if (realIp) {
      ipAddress = realIp;
    }

    const { error } = await supabase.from('audit_logs').insert({
      user_name: params.userName || 'Desconocido',
      user_role: params.userRole || 'Ninguno',
      action: params.action,
      module: params.module,
      details: params.details || '',
      ip_address: ipAddress,
      status: params.status,
    });

    if (error) {
      console.error('Failed to write audit log:', error);
    }
  } catch (error) {
    console.error('Exception writing audit log:', error);
  }
}
