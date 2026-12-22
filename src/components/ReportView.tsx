import { useState } from 'react';
import type { FollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';
import type { Semana } from '../types/semana';
import { generateReport } from '../utils/generateReport';

interface ReportViewProps {
  leads: Lead[];
  followUps: FollowUp[];
  semana: Semana;
  onClose: () => void;
}

export function ReportView({
  leads,
  followUps,
  semana,
  onClose,
}: ReportViewProps) {
  const [copiado, setCopiado] = useState(false);
  const relatorio = generateReport(leads, followUps, semana);

  async function handleCopy() {
    await navigator.clipboard.writeText(relatorio);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="report-panel">
      <div className="report-header">
        <h2>Formulário Comercial</h2>
        <button className="btn-secondary" onClick={onClose}>
          Fechar
        </button>
      </div>

      <pre className="report-text">{relatorio}</pre>

      <button className="btn-primary" onClick={() => void handleCopy()}>
        {copiado ? 'Copiado!' : 'Copiar para área de transferência'}
      </button>
    </div>
  );
}