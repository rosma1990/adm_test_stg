'use client';

import React, { useState } from 'react';
import { downloadAssessmentPDF } from '@/lib/utils/pdfGenerator';

interface DownloadPDFButtonProps {
  assessmentId: string;
  variant?: 'icon' | 'button';
}

export default function DownloadPDFButton({
  assessmentId,
  variant = 'button',
}: DownloadPDFButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isLoading) return;

    try {
      setIsLoading(true);
      await downloadAssessmentPDF(assessmentId);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Ocurrió un error al generar la constancia en PDF. Por favor, inténtelo de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  if (variant === 'icon') {
    return (
      <button
        onClick={handleDownload}
        disabled={isLoading}
        className={`p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer ${
          isLoading ? 'text-primary animate-pulse' : 'text-slate-400 hover:text-primary'
        }`}
        title={isLoading ? 'Generando Reporte...' : 'Descargar Reporte'}
      >
        {isLoading ? (
          <svg
            className="animate-spin h-[20px] w-[20px] text-primary"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <span className="material-symbols-outlined text-[20px]">download</span>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={handleDownload}
      disabled={isLoading}
      className={`inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all shadow-md active:scale-[0.98] duration-150 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
        isLoading ? 'bg-blue-700' : ''
      }`}
    >
      {isLoading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Generando...
        </>
      ) : (
        <>
          <span className="material-symbols-outlined mr-2 text-[20px]">picture_as_pdf</span>
          Descargar PDF
        </>
      )}
    </button>
  );
}
