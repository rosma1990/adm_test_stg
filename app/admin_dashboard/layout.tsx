import React from 'react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background text-on-background font-body-sm text-body-sm h-screen flex w-full">
      {/* SideNavBar */}
      <nav className="hidden md:flex flex-col h-full py-6 px-4 space-y-2 w-[280px] shrink-0 border-r border-outline-variant bg-surface-bright font-medium z-50">
        <div className="mb-8 px-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined">mood</span>
          </div>
          <div>
            <h1 className="font-h2 text-h2 text-primary tracking-tight">AGA</h1>
            <p className="font-label-xs text-label-xs text-outline">Asociación Guatemalteca por el Autismo</p>
          </div>
        </div>

        <div className="flex-1 space-y-1">
          <a className="flex items-center space-x-3 px-3 py-2 bg-primary-fixed text-on-primary-fixed-variant rounded-DEFAULT font-semibold cursor-pointer transition-all duration-200" href="/admin_dashboard">
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </a>
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">folder</span>
            <span>Expedientes</span>
          </a>
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">event</span>
            <span>Citas</span>
          </a>
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">group</span>
            <span>Usuarios</span>
          </a>
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">analytics</span>
            <span>Reportes</span>
          </a>
        </div>

        <div className="mt-auto space-y-1 pt-4 border-t border-outline-variant">
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">help</span>
            <span>Help Center</span>
          </a>
          <a className="flex items-center space-x-3 px-3 py-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all cursor-pointer rounded-DEFAULT" href="#">
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </a>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* TopNavBar */}
        <header className="h-16 shrink-0 flex justify-between items-center px-8 bg-surface-container-lowest border-b border-outline-variant shadow-sm z-30">
          <div className="flex items-center flex-1">
            <div className="relative w-64 mr-4 hidden md:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-outline">search</span>
              <input className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-DEFAULT bg-surface-bright focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-sm transition-all text-on-surface" placeholder="Buscar..." type="text" />
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button className="text-on-surface-variant hover:bg-surface-container hover:text-primary p-2 rounded-full cursor-pointer relative transition-all">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
            </button>
            <button className="text-on-surface-variant hover:bg-surface-container hover:text-primary px-3 py-1.5 rounded-DEFAULT border border-outline-variant cursor-pointer transition-all hidden sm:block">
              Settings
            </button>
            <div className="w-8 h-8 rounded-full bg-primary-fixed-dim overflow-hidden border border-outline-variant cursor-pointer">
              <img alt="User Avatar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDiWHX0bZqtcNQi1gtbl94EmBnIqTOUxTab8pSpXjeiCTa6HE40-hkh2ZnqM0IEI4-mSdqb76VJHoGeylkNCSBgqQfIyBa4B1OASxacHoL6tG26vut_EOX-4ImI1SHkj1Ya-Znfv65Tv2zgpfhz1yS-m-ZvzPNOwd0uwkcq-pZzVW6z9QXP4MoqzUd-tqcUWQT81xIea12SBXavlm6J4Yrqjd4PuRI4DU3THBAJiJJyTprqTNOTALYXrHwA-BLuJYQ0ZfK-s3mrcE5V" />
            </div>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto p-lg bg-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
