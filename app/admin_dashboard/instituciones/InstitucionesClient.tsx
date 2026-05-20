'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/utils/supabase/client';
import Image from 'next/image';

interface Institucion {
  id: string;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  email: string | null;
  facebook: string | null;
  instagram: string | null;
  youtube: string | null;
  web_site: string | null;
  latitud: number | null;
  longitud: number | null;
  activa: boolean;
  logo_url: string | null;
  created_at: string;
}

const PAGE_SIZE = 5;
const EMPTY_FORM = { nombre: '', direccion: '', telefono: '', email: '', facebook: '', instagram: '', youtube: '', web_site: '', latitud: '', longitud: '' };

export default function InstitucionesClient() {
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // List state
  const [instituciones, setInstituciones] = useState<Institucion[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Panel state
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(null);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const fetchInstituciones = useCallback(async () => {
    setLoading(true);
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let query = supabase.from('instituciones').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(from, to);
    if (searchTerm.trim()) query = query.or(`nombre.ilike.%${searchTerm}%,direccion.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    if (statusFilter !== 'all') query = query.eq('activa', statusFilter === 'activa');
    const { data, count, error } = await query;
    if (!error) { setInstituciones(data || []); setTotalCount(count || 0); }
    setLoading(false);
  }, [currentPage, searchTerm, statusFilter, supabase]);

  useEffect(() => { fetchInstituciones(); }, [fetchInstituciones]);
  useEffect(() => { setCurrentPage(1); }, [searchTerm, statusFilter]);

  // Panel helpers
  const openCreatePanel = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setLogoPreview(null); setLogoFile(null); setExistingLogoUrl(null);
    setErrorMsg('');
    setPanelOpen(true);
  };

  const openEditPanel = async (inst: Institucion) => {
    setEditingId(inst.id);
    setForm({
      nombre: inst.nombre || '', direccion: inst.direccion || '', telefono: inst.telefono || '',
      email: inst.email || '', facebook: inst.facebook || '', instagram: inst.instagram || '',
      youtube: inst.youtube || '', web_site: inst.web_site || '', latitud: inst.latitud?.toString() || '', longitud: inst.longitud?.toString() || '',
    });
    setLogoPreview(inst.logo_url || null);
    setExistingLogoUrl(inst.logo_url || null);
    setLogoFile(null); setErrorMsg('');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false); setEditingId(null); setForm(EMPTY_FORM);
    setLogoPreview(null); setLogoFile(null); setExistingLogoUrl(null); setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setLogoFile(file); const r = new FileReader(); r.onloadend = () => setLogoPreview(r.result as string); r.readAsDataURL(file); }
  };

  const handleRemoveLogo = () => { setLogoFile(null); setLogoPreview(null); setExistingLogoUrl(null); if (fileInputRef.current) fileInputRef.current.value = ''; };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) { setErrorMsg('El nombre es obligatorio.'); return; }
    setSaving(true); setErrorMsg('');
    try {
      let logoUrl: string | null = existingLogoUrl;
      if (logoFile) {
        const ext = logoFile.name.split('.').pop();
        const name = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('instituciones-logos').upload(name, logoFile, { upsert: true });
        if (upErr) throw new Error(upErr.message);
        logoUrl = supabase.storage.from('instituciones-logos').getPublicUrl(name).data.publicUrl;
      }
      if (!logoPreview) logoUrl = null;

      const payload = {
        nombre: form.nombre.trim(), direccion: form.direccion.trim() || null, telefono: form.telefono.trim() || null,
        email: form.email.trim() || null, facebook: form.facebook.trim() || null, instagram: form.instagram.trim() || null,
        youtube: form.youtube.trim() || null, web_site: form.web_site.trim() || null, latitud: form.latitud ? parseFloat(form.latitud) : null,
        longitud: form.longitud ? parseFloat(form.longitud) : null, logo_url: logoUrl,
      };

      if (editingId) {
        const { error } = await supabase.from('instituciones').update(payload).eq('id', editingId);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('instituciones').insert(payload);
        if (error) throw new Error(error.message);
      }
      closePanel(); fetchInstituciones();
    } catch (err) { setErrorMsg(err instanceof Error ? err.message : 'Error inesperado'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta institución?')) return;
    await supabase.from('instituciones').delete().eq('id', id);
    fetchInstituciones();
  };

  const handleToggleStatus = async (id: string, current: boolean) => {
    await supabase.from('instituciones').update({ activa: !current }).eq('id', id);
    fetchInstituciones();
  };

  // Shared input class
  const inputCls = "w-full h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-body-sm text-body-sm";

  return (
    <div className="max-w-container-max mx-auto space-y-xl relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-h2 text-h2 text-on-surface">Gestión de Instituciones</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Administra las ubicaciones institucionales y centros de atención</p>
        </div>
        <button onClick={openCreatePanel} className="bg-primary hover:bg-surface-tint text-on-primary px-6 py-2 rounded-full font-label-md text-label-md flex items-center gap-2 transition-colors shadow-[0_1px_3px_rgba(0,0,0,0.1)] whitespace-nowrap">
          <span className="material-symbols-outlined">add</span> Nueva Institución
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-lg text-body-sm font-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-surface-bright" placeholder="Buscar por nombre, dirección o contacto..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <select className="border border-outline-variant rounded-lg px-4 py-2 text-body-sm font-body-sm bg-surface-bright text-on-surface focus:outline-none focus:border-primary" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Estado: Todos</option>
          <option value="activa">Activa</option>
          <option value="inactiva">Inactiva</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-[0_1px_3px_rgba(0,0,0,0.05)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low text-on-surface-variant font-label-md text-label-md">
                <th className="py-2 px-4 font-medium whitespace-nowrap">Nombre de la Institución</th>
                <th className="py-2 px-4 font-medium whitespace-nowrap">Dirección</th>
                <th className="py-2 px-4 font-medium whitespace-nowrap">Contacto</th>
                <th className="py-2 px-4 font-medium whitespace-nowrap text-center">Estado</th>
                <th className="py-2 px-4 font-medium whitespace-nowrap text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="text-body-sm font-body-sm">
              {loading ? (
                <tr><td colSpan={5} className="py-12 text-center text-on-surface-variant">
                  <span className="material-symbols-outlined animate-spin">progress_activity</span> Cargando...
                </td></tr>
              ) : instituciones.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-4xl text-outline block mb-2">domain_disabled</span>No se encontraron instituciones
                </td></tr>
              ) : instituciones.map((inst) => (
                <tr key={inst.id} className="border-b border-surface-container hover:bg-surface-bright transition-colors group">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg bg-primary-fixed/20 flex items-center justify-center text-primary shrink-0 overflow-hidden">
                        {inst.logo_url ? <img src={inst.logo_url} alt="" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined">business</span>}
                      </div>
                      <div>
                        <p className="font-label-md text-label-md text-on-surface">{inst.nombre}</p>
                        <p className="text-on-surface-variant text-[12px]">ID: {inst.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">{inst.direccion ? <div className="flex items-start gap-1"><span className="material-symbols-outlined text-[16px] mt-0.5 text-outline">location_on</span><p className="max-w-[200px]">{inst.direccion}</p></div> : '—'}</td>
                  <td className="py-3 px-4 text-on-surface-variant">
                    {inst.email && <p className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px] text-outline">mail</span>{inst.email}</p>}
                    {inst.telefono && <p className="flex items-center gap-1 mt-1"><span className="material-symbols-outlined text-[16px] text-outline">call</span>{inst.telefono}</p>}
                    {!inst.email && !inst.telefono && '—'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button onClick={() => handleToggleStatus(inst.id, inst.activa)} className={`inline-flex items-center px-2 py-1 rounded-full text-label-xs font-label-xs cursor-pointer transition-colors ${inst.activa ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-surface-variant text-on-surface-variant hover:bg-surface-container-high'}`}>
                      {inst.activa ? 'Activa' : 'Inactiva'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditPanel(inst)} className="p-1 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-md transition-colors" title="Editar">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button onClick={() => handleDelete(inst.id)} className="p-1 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-md transition-colors" title="Eliminar">
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalCount > 0 && (
          <div className="border-t border-outline-variant p-2 flex items-center justify-between px-4">
            <span className="text-body-sm text-on-surface-variant">Mostrando {(currentPage - 1) * PAGE_SIZE + 1} a {Math.min(currentPage * PAGE_SIZE, totalCount)} de {totalCount}</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-1 text-outline hover:text-on-surface hover:bg-surface-container rounded transition-colors disabled:opacity-50"><span className="material-symbols-outlined text-[20px]">chevron_left</span></button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setCurrentPage(p)} className={`w-8 h-8 rounded font-label-md flex items-center justify-center transition-colors ${p === currentPage ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface-container'}`}>{p}</button>
              ))}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-1 text-outline hover:text-on-surface hover:bg-surface-container rounded transition-colors disabled:opacity-50"><span className="material-symbols-outlined text-[20px]">chevron_right</span></button>
            </div>
          </div>
        )}
      </div>

      {/* ===== SLIDE-IN PANEL ===== */}
      {panelOpen && (
        <div className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm flex justify-end transition-opacity duration-300">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-outline-variant overflow-hidden animate-slide-in-right">
            {/* Panel Header */}
            <div className="flex items-center justify-between p-6 border-b border-outline-variant bg-surface">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container">
                  <span className="material-symbols-outlined">domain</span>
                </div>
                <div>
                  <h2 className="font-h2 text-h2 text-on-surface">{editingId ? 'Editar Institución' : 'Nueva Institución'}</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Complete los detalles de la ubicación</p>
                </div>
              </div>
              <button type="button" onClick={closePanel} className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-full transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Panel Body */}
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {errorMsg && <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">{errorMsg}</div>}

                {/* Logo */}
                <section>
                  <h3 className="font-h3 text-h3 text-on-surface flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary text-[20px]">image</span> LOGO
                  </h3>
                  <div className="bg-surface p-6 rounded-xl border border-outline-variant flex flex-col items-center gap-4">
                    {logoPreview ? (
                      <div className="relative w-32 h-32 rounded-xl border-2 border-dashed border-outline-variant overflow-hidden bg-surface-container-low">
                        <Image src={logoPreview} alt="Logo" fill className="object-contain p-2" unoptimized />
                        <button type="button" onClick={handleRemoveLogo} className="absolute top-1 right-1 w-6 h-6 bg-error text-on-error rounded-full flex items-center justify-center hover:bg-error/80 transition-colors">
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="w-32 h-32 rounded-xl border-2 border-dashed border-outline-variant flex flex-col items-center justify-center gap-2 text-on-surface-variant hover:border-primary hover:text-primary transition-colors bg-surface-container-low cursor-pointer">
                        <span className="material-symbols-outlined text-[32px]">cloud_upload</span>
                        <span className="text-label-xs font-label-xs">Subir logo</span>
                      </button>
                    )}
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    <p className="font-body-sm text-body-sm text-on-surface-variant">PNG, JPG, SVG. Máx 2MB.</p>
                  </div>
                </section>

                {/* Info General */}
                <section>
                  <h3 className="font-h3 text-h3 text-on-surface flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary text-[20px]">info</span> INFORMACIÓN GENERAL
                  </h3>
                  <div className="bg-surface p-6 rounded-xl border border-outline-variant space-y-4">
                    <div className="flex flex-col gap-1">
                      <label className="font-label-md text-label-md text-on-surface">Nombre <span className="text-error">*</span></label>
                      <input name="nombre" value={form.nombre} onChange={handleChange} className={inputCls} placeholder="Ej. Sede Central Zona 10" required />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-label-md text-label-md text-on-surface">Dirección Física</label>
                      <textarea name="direccion" value={form.direccion} onChange={handleChange} className="w-full p-3 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-body-sm text-body-sm min-h-[80px]" placeholder="Dirección completa" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1">
                        <label className="font-label-md text-label-md text-on-surface">Teléfono</label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">call</span>
                          <input name="telefono" value={form.telefono} onChange={handleChange} className={`${inputCls} !pl-10`} placeholder="+502 0000-0000" type="tel" />
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="font-label-md text-label-md text-on-surface">Correo Electrónico</label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">mail</span>
                          <input name="email" value={form.email} onChange={handleChange} className={`${inputCls} !pl-10`} placeholder="contacto@institucion.com" type="email" />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-label-md text-label-md text-on-surface">Sitio Web</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">language</span>
                        <input
                          name="web_site"
                          value={form.web_site}
                          onChange={handleChange}
                          className={`${inputCls} !pl-10`}
                          placeholder="https://institucion.com"
                          type="url"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Redes Sociales */}
                <section>
                  <h3 className="font-h3 text-h3 text-on-surface flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary text-[20px]">public</span> REDES SOCIALES
                  </h3>
                  <div className="bg-surface p-6 rounded-xl border border-outline-variant space-y-4">
                    <div className="flex flex-col gap-1"><label className="font-label-md text-label-md text-on-surface">Facebook</label><input name="facebook" value={form.facebook} onChange={handleChange} className={inputCls} placeholder="https://facebook.com/..." type="url" /></div>
                    <div className="flex flex-col gap-1"><label className="font-label-md text-label-md text-on-surface">Instagram</label><input name="instagram" value={form.instagram} onChange={handleChange} className={inputCls} placeholder="https://instagram.com/..." type="url" /></div>
                    <div className="flex flex-col gap-1"><label className="font-label-md text-label-md text-on-surface">YouTube</label><input name="youtube" value={form.youtube} onChange={handleChange} className={inputCls} placeholder="https://youtube.com/..." type="url" /></div>
                  </div>
                </section>

                {/* Geolocalización */}
                <section>
                  <h3 className="font-h3 text-h3 text-on-surface flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-primary text-[20px]">my_location</span> GEOLOCALIZACIÓN
                  </h3>
                  <div className="bg-surface p-6 rounded-xl border border-outline-variant space-y-4">
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Coordenadas para mostrar en mapas.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1"><label className="font-label-md text-label-md text-on-surface">Latitud</label><input name="latitud" value={form.latitud} onChange={handleChange} className={inputCls} placeholder="Ej. 14.6349" /></div>
                      <div className="flex flex-col gap-1"><label className="font-label-md text-label-md text-on-surface">Longitud</label><input name="longitud" value={form.longitud} onChange={handleChange} className={inputCls} placeholder="Ej. -90.5069" /></div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Panel Footer */}
              <div className="p-6 border-t border-outline-variant bg-surface-container-lowest flex gap-3 justify-end">
                <button type="button" onClick={closePanel} className="px-6 py-2.5 rounded-lg border border-outline-variant text-on-surface font-label-md text-label-md hover:bg-surface-container-low transition-colors">Cancelar</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:bg-surface-tint shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50">
                  {saving ? <><span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>Guardando...</> : <><span className="material-symbols-outlined text-[18px]">save</span>{editingId ? 'Guardar Cambios' : 'Guardar Institución'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .animate-slide-in-right { animation: slideInRight 0.3s ease-out forwards; }
      `}} />
    </div>
  );
}
