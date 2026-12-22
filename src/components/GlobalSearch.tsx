import { useEffect, useRef, useState } from 'react';
import { LeadList } from './LeadList';
import { leadEstaNaSemana } from '../utils/leadEstaNaSemana';
import { telefoneCorresponde } from '../utils/normalizeTelefone';
import type { FollowUp } from '../types/followUp';
import type {
  Lead,
  LeadStatus,
  MotivoPerdas,
  Origem,
  TipoAtendimento,
} from '../types/lead';
import type { Semana } from '../types/semana';

interface GlobalSearchProps {
  leads: Lead[];
  followUps: FollowUp[];
  semanaAtiva: Semana;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onOrigemChange: (id: string, origem: Origem) => void;
  onTipoAtendimentoChange: (id: string, tipoAtendimento: TipoAtendimento) => void;
  onMotivoPerdaChange: (id: string, motivo: MotivoPerdas | null) => void;
  onPrimeiroContatoSemRespostaChange: (id: string, value: boolean) => void;
  onTelefoneChange: (
    id: string,
    telefone: string
  ) => { sucesso: boolean; erro?: string } | Promise<{ sucesso: boolean; erro?: string }>;
  onDeleteLead: (id: string) => void;
  onNotaChange: (id: string, nota: string) => void;
}

function elementoEhCampoDeTexto(elemento: Element | null): boolean {
  if (!elemento) return false;

  return ['INPUT', 'SELECT', 'TEXTAREA'].includes(elemento.tagName);
}

export function GlobalSearch({
  leads,
  followUps,
  semanaAtiva,
  onStatusChange,
  onOrigemChange,
  onTipoAtendimentoChange,
  onMotivoPerdaChange,
  onPrimeiroContatoSemRespostaChange,
  onTelefoneChange,
  onDeleteLead,
  onNotaChange,
}: GlobalSearchProps) {
  const [termo, setTermo] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const termoLimpo = termo.trim();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || elementoEhCampoDeTexto(document.activeElement)) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const resultados = termoLimpo
    ? leads.filter((lead) =>
        telefoneCorresponde(lead.telefone ?? '', termoLimpo)
      )
    : [];

  return (
    <section className="global-search">
      <div className="search-field">
        <svg
          className="search-icon"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <line
            x1="16.5"
            y1="16.5"
            x2="21"
            y2="21"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={termo}
          onChange={(event) => setTermo(event.target.value)}
          placeholder="Buscar lead por telefone (atalho: /)"
          aria-label="Buscar lead por telefone"
        />
      </div>

      {termoLimpo &&
        (resultados.length === 0 ? (
          <p className="empty-state">Nenhum lead encontrado com esse telefone.</p>
        ) : (
          <LeadList
            leads={resultados}
            followUps={followUps}
            onStatusChange={onStatusChange}
            onOrigemChange={onOrigemChange}
            onTipoAtendimentoChange={onTipoAtendimentoChange}
            onMotivoPerdaChange={onMotivoPerdaChange}
            onPrimeiroContatoSemRespostaChange={onPrimeiroContatoSemRespostaChange}
            onTelefoneChange={onTelefoneChange}
            onDeleteLead={onDeleteLead}
            onNotaChange={onNotaChange}
            isLeadEditavel={(lead) => leadEstaNaSemana(lead, semanaAtiva)}
          />
        ))}
    </section>
  );
}