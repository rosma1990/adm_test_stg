'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { createUser, updateUser, toggleUserStatus } from './actions';

type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  sede: string;
  status: string;
  lastAccess: string;
  avatar: string;
  phone?: string;
};

type InstitucionOption = {
  id: string;
  nombre: string;
};

type Props = {
  initialUsers: UserData[];
  instituciones: InstitucionOption[];
  currentUserRole: string;
  currentUserSede: string;
};

export default function UsuariosClient({ initialUsers, instituciones, currentUserRole, currentUserSede }: Props) {
  const [users, setUsers] = useState<UserData[]>(initialUsers);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Filtering States
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'todos' | 'superadmin' | 'coordinador' | 'especialista'>('todos');
  const [searchTerm, setSearchTerm] = useState('');

  // Dropdown Action Menu
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Edit Mode
  const [editingUser, setEditingUser] = useState<UserData | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [sede, setSede] = useState(currentUserRole === 'coordinador' ? currentUserSede : '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('Activo');

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const generatePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let pswd = '';
    for (let i = 0; i < 12; i++) {
      pswd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pswd);
  };

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setRole('');
    setSede(currentUserRole === 'coordinador' ? currentUserSede : '');
    setUsername('');
    setPassword('');
    setStatus('Activo');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: UserData) => {
    setEditingUser(user);
    setFullName(user.name);
    setEmail(user.email);
    setPhone(user.phone || '');
    setRole(user.role);
    setSede(user.role?.toLowerCase() === 'superadmin' ? '' : user.sede);
    setUsername('');
    setPassword('');
    setStatus(user.status);
    setDropdownOpen(null);
    setIsModalOpen(true);
  };

  const handleToggleStatusQuick = async (user: UserData) => {
    setDropdownOpen(null);
    const result = await toggleUserStatus(user.id, user.status);
    if (result.success) {
      setUsers(users.map(u => u.id === user.id ? { ...u, status: user.status === 'Activo' ? 'Inactivo' : 'Activo' } : u));
    } else {
      alert(result.error || 'Ocurrió un error al cambiar el estado.');
    }
  };

  const handlePhoneChange = (val: string) => {
    const digits = val.replace(/\D/g, '');
    const truncated = digits.slice(0, 8);
    let formatted = truncated;
    if (truncated.length > 4) {
      formatted = `${truncated.slice(0, 4)}-${truncated.slice(4)}`;
    }
    setPhone(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMsg('Por favor ingresa un correo electrónico válido (ej. usuario@dominio.com).');
      setLoading(false);
      return;
    }

    if (phone && !/^\d{4}-\d{4}$/.test(phone)) {
      setErrorMsg('Por favor ingresa un número de teléfono válido en el formato XXXX-XXXX.');
      setLoading(false);
      return;
    }

    const resolvedSede = role.toLowerCase() === 'superadmin' ? '' : sede;

    const formData = new FormData();
    formData.append('fullName', fullName);
    formData.append('email', email);
    formData.append('phone', phone);
    formData.append('role', role);
    formData.append('sede', resolvedSede);
    formData.append('username', username);
    formData.append('password', password);
    formData.append('status', status);

    if (editingUser) {
      // Edit User
      const result = await updateUser(editingUser.id, formData);
      if (result.success) {
        setUsers(users.map(u => u.id === editingUser.id ? {
          ...u,
          name: fullName,
          phone: phone,
          role: role,
          sede: resolvedSede || 'No asignada',
          status: status
        } : u));
        closeModal();
      } else {
        setErrorMsg(result.error || 'Ocurrió un error al actualizar el usuario.');
      }
    } else {
      // Create User
      if (!fullName || !email || !role || !password) {
        setErrorMsg('Por favor completa todos los campos requeridos (Nombre, Email, Rol, Contraseña).');
        setLoading(false);
        return;
      }
      const result = await createUser(formData);
      if (result.success && result.data) {
        const newUser: UserData = {
          id: result.data.id,
          name: result.data.user_metadata?.full_name || email,
          email: email,
          role: result.data.user_metadata?.role || role,
          sede: resolvedSede || 'No asignada',
          status: 'Activo',
          lastAccess: 'Nunca',
          avatar: result.data.user_metadata?.avatar_url || '',
          phone: phone,
        };
        setUsers([newUser, ...users]);
        closeModal();
      } else {
        setErrorMsg(result.error || 'Ocurrió un error al crear el usuario.');
      }
    }
    setLoading(false);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setRole('');
    setSede(currentUserRole === 'coordinador' ? currentUserSede : '');
    setUsername('');
    setPassword('');
    setStatus('Activo');
    setErrorMsg('');
  };

  // Derive active filters
  const filteredUsers = users.filter((user) => {
    // 1. Search term filter (by name or email)
    const nameLower = user.name?.toLowerCase() || '';
    const emailLower = user.email?.toLowerCase() || '';
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = nameLower.includes(searchLower) || emailLower.includes(searchLower);

    if (!matchesSearch) return false;

    // 2. Role filter
    if (selectedRoleFilter === 'todos') {
      return true;
    }

    const roleLower = user.role?.toLowerCase() || '';
    if (selectedRoleFilter === 'superadmin') {
      return roleLower === 'superadmin' || roleLower === 'admin';
    }
    if (selectedRoleFilter === 'coordinador') {
      return roleLower === 'coordinador';
    }
    if (selectedRoleFilter === 'especialista') {
      return roleLower === 'especialista';
    }

    return true;
  });

  return (
    <div className="p-xl max-w-container-max mx-auto relative">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-xl">
        <div>
          <h2 className="font-h2 text-h2 text-slate-900 mb-xs">Gestión de Personal</h2>
          <p className="font-body-sm text-body-sm text-slate-500">Administra los usuarios y niveles de acceso de la institución.</p>
        </div>
        <button 
          onClick={handleOpenCreate}
          className="bg-primary hover:bg-primary-container text-white px-lg py-2.5 rounded-xl font-label-md flex items-center gap-2 transition-all shadow-md active:scale-95"
        >
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>person_add</span>
          <span>Agregar Usuario</span>
        </button>
      </div>

      {/* Dashboard Filters & Search */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-md mb-lg">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex p-1 bg-slate-100 rounded-lg w-full md:w-auto overflow-x-auto">
            <button 
              onClick={() => setSelectedRoleFilter('todos')}
              className={`px-lg py-2 text-sm whitespace-nowrap transition-all duration-200 rounded-md ${
                selectedRoleFilter === 'todos' 
                  ? 'bg-white text-primary font-semibold shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700 font-medium'
              }`}
            >
              Todos
            </button>
            <button 
              onClick={() => setSelectedRoleFilter('superadmin')}
              className={`px-lg py-2 text-sm whitespace-nowrap transition-all duration-200 rounded-md ${
                selectedRoleFilter === 'superadmin' 
                  ? 'bg-white text-primary font-semibold shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700 font-medium'
              }`}
            >
              Superadmins
            </button>
            <button 
              onClick={() => setSelectedRoleFilter('coordinador')}
              className={`px-lg py-2 text-sm whitespace-nowrap transition-all duration-200 rounded-md ${
                selectedRoleFilter === 'coordinador' 
                  ? 'bg-white text-primary font-semibold shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700 font-medium'
              }`}
            >
              Coordinadores
            </button>
            <button 
              onClick={() => setSelectedRoleFilter('especialista')}
              className={`px-lg py-2 text-sm whitespace-nowrap transition-all duration-200 rounded-md ${
                selectedRoleFilter === 'especialista' 
                  ? 'bg-white text-primary font-semibold shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700 font-medium'
              }`}
            >
              Especialistas
            </button>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>filter_list</span>
              <input 
                className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-primary/20 focus:border-primary outline-none" 
                placeholder="Filtrar por nombre..." 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Users Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-visible" ref={dropdownRef}>
        <div className="overflow-x-visible pb-[120px] -mb-[120px]">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-lg py-4 font-label-md text-slate-600">Usuario</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Rol</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Institución</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Estado</th>
                <th className="px-lg py-4 font-label-md text-slate-600">Último Acceso</th>
                <th className="px-lg py-4 font-label-md text-slate-600 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-lg py-4">
                    <div className="flex items-center gap-3">
                      {user.avatar ? (
                        <img alt={user.name} className="w-10 h-10 rounded-full object-cover" src={user.avatar} />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="font-label-md text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-lg py-4">
                    {(user.role?.toLowerCase() === 'superadmin' || user.role?.toLowerCase() === 'admin') && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                        {user.role}
                      </span>
                    )}
                    {user.role?.toLowerCase() === 'coordinador' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                        {user.role}
                      </span>
                    )}
                    {user.role?.toLowerCase() === 'especialista' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-700">
                        {user.role}
                      </span>
                    )}
                    {!['superadmin', 'admin', 'coordinador', 'especialista'].includes(user.role?.toLowerCase()) && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {user.role || 'Usuario'}
                      </span>
                    )}
                  </td>
                  <td className="px-lg py-4 text-sm text-slate-600">
                    {user.role?.toLowerCase() === 'superadmin' ? <span className="text-slate-400 italic">N/A</span> : (user.sede || 'No asignada')}
                  </td>
                  <td className="px-lg py-4">
                    {user.status === 'Activo' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Activo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                        <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-lg py-4 text-sm text-slate-500 italic">{user.lastAccess}</td>
                  <td className="px-lg py-4 text-right relative">
                    <button 
                      onClick={() => setDropdownOpen(dropdownOpen === user.id ? null : user.id)}
                      className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all focus:outline-none"
                    >
                      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>more_vert</span>
                    </button>
                    
                    {/* Action Dropdown Menu */}
                    {dropdownOpen === user.id && (
                      <div className="absolute right-8 top-10 w-48 bg-white border border-slate-200 shadow-lg rounded-xl z-10 py-1 text-left">
                        <button 
                          onClick={() => handleOpenEdit(user)}
                          className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                          Modificar
                        </button>
                        <button 
                          onClick={() => handleToggleStatusQuick(user)}
                          className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2 ${user.status === 'Activo' ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">{user.status === 'Activo' ? 'block' : 'check_circle'}</span>
                          {user.status === 'Activo' ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-lg py-8 text-center text-slate-500">No hay usuarios registrados.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="px-lg py-4 bg-slate-50 flex items-center justify-between border-t border-slate-200 mt-[120px]">
          <p className="text-sm text-slate-500">Mostrando {filteredUsers.length} usuarios</p>
          <div className="flex gap-2">
            <button className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600 disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_left</span>
            </button>
            <button className="px-3 py-1 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900">1</button>
            <button className="p-2 border border-slate-200 rounded-lg bg-white text-slate-400 hover:text-slate-600 disabled:opacity-50" disabled>
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Role Permissions Overview Card */}
      <div className="mt-xl grid grid-cols-1 lg:grid-cols-3 gap-lg mb-xl">
        <div className={`${currentUserRole?.toLowerCase() === 'superadmin' ? 'lg:col-span-2' : 'lg:col-span-3'} bg-gradient-to-br from-primary to-blue-600 rounded-2xl p-xl text-white shadow-xl flex flex-col justify-between`}>
          <div>
            <h3 className="text-h3 font-h3 mb-sm">Resumen de Permisos</h3>
            <p className="text-blue-100 text-sm mb-lg max-w-2xl">Cada rol tiene accesos específicos definidos para garantizar la seguridad de la información de los pacientes y la integridad institucional.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-md">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-200 mb-1">Superadmins</p>
              <p className="text-xl font-bold">Total Control</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-md">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-200 mb-1">Coordinadores</p>
              <p className="text-xl font-bold">Gestión Institucional</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-md">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-200 mb-1">Especialistas</p>
              <p className="text-xl font-bold">Uso Clínico</p>
            </div>
          </div>
        </div>
        {currentUserRole?.toLowerCase() === 'superadmin' && (
          <div className="bg-white rounded-2xl p-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-blue-50 text-primary flex items-center justify-center mb-md">
              <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
            </div>
            <h3 className="font-h3 text-h3 text-slate-900 mb-xs">Seguridad</h3>
            <p className="text-sm text-slate-500 mb-lg">Revisa los registros de auditoría para ver quién accedió a qué información y cuándo.</p>
            <Link href="/admin_dashboard/seguridad" className="text-primary font-semibold text-sm hover:underline">Ver Registros de Auditoría</Link>
          </div>
        )}
      </div>

      {/* Contextual FAB */}
      <button 
        onClick={handleOpenCreate}
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50"
      >
        <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24" }}>add</span>
      </button>

      {/* NEW/EDIT USER MODAL (Slide-in Panel) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm flex justify-end transition-opacity duration-300">
          <div className="w-full max-w-[500px] bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-slide-in-right">
            
            {/* Panel Header */}
            <div className="p-lg border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="font-h3 text-h3 text-primary font-bold">
                  {editingUser ? 'Modificar Usuario' : 'Nuevo Usuario'}
                </h3>
                <p className="font-body-sm text-body-sm text-slate-500 mt-1">
                  {editingUser ? 'Actualiza los datos, estado o contraseña del usuario.' : 'Completa los datos para el nuevo miembro del equipo.'}
                </p>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-full hover:bg-slate-200">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Panel Body (Form) */}
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-lg space-y-8">
                
                {errorMsg && (
                  <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
                    {errorMsg}
                  </div>
                )}

                {/* Section: Personal Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary border-b border-blue-100 pb-2 mb-4">
                    <span className="material-symbols-outlined text-sm">person</span>
                    <span className="font-label-md uppercase tracking-wider font-semibold text-xs">Información Personal</span>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 block">Nombre Completo <span className="text-red-500">*</span></label>
                    <input 
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={!!editingUser}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none text-slate-800 disabled:bg-slate-50 disabled:text-slate-500" 
                      placeholder="Ej. Ana Lucía Pérez" 
                      type="text"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 block">Correo Electrónico <span className="text-red-500">*</span></label>
                      <input 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={!!editingUser}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none text-slate-800 disabled:bg-slate-50 disabled:text-slate-500" 
                        placeholder="Correo Electrónico" 
                        type="email"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 block">Teléfono</label>
                      <input 
                        value={phone}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none text-slate-800" 
                        placeholder="0000-0000" 
                        type="tel"
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Institutional Details */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary border-b border-blue-100 pb-2 mb-4">
                    <span className="material-symbols-outlined text-sm">business_center</span>
                    <span className="font-label-md uppercase tracking-wider font-semibold text-xs">Detalles Institucionales</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 block">Rol de Usuario <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <select 
                          required
                          value={role}
                          onChange={(e) => {
                            const newRole = e.target.value;
                            setRole(newRole);
                            if (newRole.toLowerCase() === 'superadmin') {
                              setSede('');
                            }
                          }}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none bg-white appearance-none text-slate-800"
                        >
                          <option value="">Selecciona un rol</option>
                          {currentUserRole !== 'coordinador' && (
                            <option value="Superadmin">Superadmin</option>
                          )}
                          <option value="Coordinador">Coordinador</option>
                          <option value="Especialista">Especialista</option>
                        </select>
                        <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">expand_more</span>
                      </div>
                    </div>
                    {editingUser && (
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 block">Estado del Usuario <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <select 
                            required
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 transition-all text-sm outline-none appearance-none font-medium ${status === 'Activo' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 focus:ring-emerald-200' : 'bg-slate-100 border-slate-300 text-slate-600 focus:ring-slate-200'}`}
                          >
                            <option value="Activo">🟢 Activo (Permitir Acceso)</option>
                            <option value="Inactivo">⚪️ Inactivo (Bloquear)</option>
                          </select>
                          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">expand_more</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 block">Institución {role.toLowerCase() !== 'superadmin' && <span className="text-red-500">*</span>}</label>
                    {role.toLowerCase() === 'superadmin' ? (
                      <p className="text-sm text-slate-400 italic px-4 py-2">Los Superadmins no tienen institución asociada.</p>
                    ) : (
                      <div className="relative">
                        <select
                          required={role.toLowerCase() !== 'superadmin'}
                          value={sede}
                          onChange={(e) => setSede(e.target.value)}
                          disabled={currentUserRole === 'coordinador' || (!!editingUser && currentUserRole !== 'superadmin')}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none bg-white appearance-none text-slate-800 disabled:bg-slate-50 disabled:text-slate-500"
                        >
                          <option value="">Selecciona la institución</option>
                          {currentUserRole === 'coordinador'
                            ? <option value={currentUserSede}>{currentUserSede}</option>
                            : instituciones.map((inst) => (
                                <option key={inst.id} value={inst.nombre}>{inst.nombre}</option>
                              ))
                          }
                        </select>
                        <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">expand_more</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section: Access Credentials */}
                <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-primary mb-2">
                    <span className="material-symbols-outlined text-sm">lock_open</span>
                    <span className="font-label-md uppercase tracking-wider font-semibold text-xs">Credenciales de Acceso</span>
                  </div>
                  {!editingUser && (
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 block">Nombre de Usuario</label>
                      <input 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm outline-none text-slate-800" 
                        placeholder="Nombre de Usuario" 
                        type="text"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 block">
                      {editingUser ? 'Restablecer Contraseña (Opcional)' : 'Contraseña Temporal *'}
                    </label>
                    <div className="flex gap-2">
                      <input 
                        required={!editingUser}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="flex-1 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm outline-none font-mono text-slate-800" 
                        placeholder={editingUser ? "Dejar en blanco para no cambiar" : "••••••••••••"} 
                        type="text"
                      />
                      <button 
                        type="button"
                        onClick={generatePassword}
                        className="px-4 py-2 bg-[#7548a9] text-white rounded-lg text-sm font-medium hover:bg-purple-800 transition-colors flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px]">key</span>
                        Generar
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 italic mt-1">
                      {editingUser 
                        ? 'Genera una nueva contraseña solo si el usuario requiere restablecerla.' 
                        : 'El usuario deberá usar esta contraseña para iniciar sesión.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Panel Footer */}
              <div className="p-6 border-t border-slate-200 bg-white flex gap-4">
                <button 
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="flex-1 px-6 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="flex-[2] px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold shadow-md shadow-primary/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {loading ? (
                    <span className="material-symbols-outlined text-[18px] animate-spin">refresh</span>
                  ) : (
                    <span className="material-symbols-outlined text-[18px]">save</span>
                  )}
                  <span>{loading ? 'Guardando...' : (editingUser ? 'Guardar Cambios' : 'Guardar Usuario')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slideInRight 0.3s ease-out forwards;
        }
      `}} />
    </div>
  );
}
