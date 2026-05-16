'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { createClient } from '@/lib/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { logAuthEvent } from './actions';
import { normalizeRole, getDefaultRoute } from '@/lib/roles';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [institutionLogo, setInstitutionLogo] = useState<string | null>(null);
  const [institutionName, setInstitutionName] = useState<string | null>(null);

  // On mount, check if user is already logged in and fetch their institution logo
  useEffect(() => {
    async function checkSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.sede) {
        fetchInstitutionLogo(user.user_metadata.sede);
      }
    }
    checkSession();
  }, []);

  const fetchInstitutionLogo = async (sedeName: string) => {
    if (!sedeName) return;
    const { data } = await supabase
      .from('instituciones')
      .select('logo_url, nombre')
      .eq('nombre', sedeName)
      .eq('activa', true)
      .single();
    if (data?.logo_url) {
      setInstitutionLogo(data.logo_url);
      setInstitutionName(data.nombre);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        await logAuthEvent('Google Auth', 'Fallido', error.message);
        throw error;
      }
      await logAuthEvent('Google Auth', 'Éxito');
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg('');
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        await logAuthEvent(email, 'Fallido', error.message);
        throw error;
      }
      await logAuthEvent(email, 'Éxito');
      // Redirect to role-appropriate landing page
      const { data: { user } } = await supabase.auth.getUser();
      const role = normalizeRole(user?.user_metadata?.role);
      // Fetch institution logo before redirect (brief visual feedback)
      if (user?.user_metadata?.sede) {
        await fetchInstitutionLogo(user.user_metadata.sede);
      }
      router.push(getDefaultRoute(role));
    } catch (err: any) {
      setErrorMsg('Credenciales inválidas o error en el inicio de sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 w-full min-h-screen flex flex-col items-center justify-center p-md bg-background font-body-lg text-body-lg text-on-surface">
      <main className="w-full max-w-[400px] flex flex-col items-center">
        {/* Logo Area */}
        <div className="mb-xl text-center">
          <div className="w-24 h-24 flex items-center justify-center mx-auto mb-md">
            <Image
              src="/neuro-test-logo.png"
              alt="NEURO TEST Logo"
              width={96}
              height={96}
              priority
            />
          </div>
          <h1 className="text-h1 mb-xs" style={{ fontFamily: 'var(--font-inter-next), Inter, sans-serif', fontWeight: 700, color: '#002D62' }}>NEURO TEST</h1>
          {institutionLogo && (
            <div className="flex items-center justify-center gap-2 mt-2 px-4 py-1.5 bg-slate-50 rounded-full border border-slate-200 shadow-sm">
              <img
                src={institutionLogo}
                alt={institutionName || 'Institución'}
                className="w-6 h-6 object-contain rounded"
              />
              <span className="text-xs font-medium text-slate-600">{institutionName}</span>
            </div>
          )}
          <h2 className="font-h3 text-h3 text-on-surface-variant font-normal mt-2">
            Admin Login
          </h2>
        </div>

        {/* Login Card */}
        <div className="w-full bg-surface-container-lowest rounded-xl shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1)] p-xl border border-surface-container-highest">
          <form className="space-y-lg" onSubmit={handleLogin}>
            
            {errorMsg && (
              <div className="p-3 bg-error-container text-on-error-container rounded-lg text-body-sm mb-4">
                {errorMsg}
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-sm">
              <label className="font-label-md text-label-md text-on-surface block" htmlFor="email">Correo Electrónico</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-sm flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">mail</span>
                </div>
                <input
                  className="block w-full pl-[40px] pr-sm py-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-colors font-body-sm text-body-sm"
                  id="email"
                  name="email"
                  placeholder="Email"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            
            {/* Password Field */}
            <div className="space-y-sm">
              <div className="flex items-center justify-between">
                <label className="font-label-md text-label-md text-on-surface block" htmlFor="password">Contraseña</label>
                <a className="font-label-xs text-label-xs text-primary hover:text-primary-container transition-colors" href="#">¿Olvidaste tu contraseña?</a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-sm flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">lock</span>
                </div>
                <input
                  className="block w-full pl-[40px] pr-sm py-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-colors font-body-sm text-body-sm"
                  id="password"
                  name="password"
                  placeholder="••••••••"
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button 
              className="w-full bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md py-md rounded-lg shadow-sm transition-colors mt-lg flex items-center justify-center gap-sm disabled:opacity-70 disabled:cursor-not-allowed" 
              type="submit"
              disabled={loading}
            >
              <span>Iniciar sesión</span>
              <span className="material-symbols-outlined text-[20px]">login</span>
            </button>

            {/* Divider */}
            <div className="relative flex py-lg items-center">
              <div className="flex-grow border-t border-outline-variant"></div>
              <span className="flex-shrink mx-md text-on-surface-variant font-label-xs">o ingresa con</span>
              <div className="flex-grow border-t border-outline-variant"></div>
            </div>

            {/* Social Login Buttons */}
            <div className="space-y-md">
              <button 
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-sm py-sm border border-outline-variant rounded-lg bg-surface-container-low hover:bg-surface-variant transition-colors text-on-surface font-label-md disabled:opacity-70"
              >
                <span className="material-symbols-outlined text-[20px]">account_circle</span>
                <span>Continuar con Google</span>
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-xl text-center">
          <p className="font-body-sm text-body-sm" style={{ fontFamily: 'var(--font-inter-next), Inter, sans-serif', fontWeight: 700, color: '#002D62' }}>NEURO TEST</p>
        </div>
      </main>
    </div>
  );
}
