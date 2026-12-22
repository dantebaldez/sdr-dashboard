import type { FollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';

interface ConversionRateProps {
  leads: Lead[];
  followUps: FollowUp[];
}

export function ConversionRate({ leads, followUps }: ConversionRateProps) {
  const followUpLeadIds = new Set(followUps.map((followUp) => followUp.leadId));
  const leadsSemFollowUp = leads.filter((lead) => !followUpLeadIds.has(lead.id));
  const totalRegistros = leads.length + followUps.length;

  if (totalRegistros === 0) return null;

  const agendados =
    leadsSemFollowUp.filter((lead) => lead.status === 'Atendimento marcado').length +
    followUps.filter((followUp) => followUp.resultado === 'Atendimento marcado').length;

  const propostas =
    leadsSemFollowUp.filter(
      (lead) => lead.status === 'Proposta enviada por WhatsApp'
    ).length +
    followUps.filter(
      (followUp) => followUp.resultado === 'Proposta enviada por WhatsApp'
    ).length;

  const taxaAgendamento = Math.round((agendados / totalRegistros) * 100);

  return (
    <div
      style={{
        display: 'flex',
        gap: '1.5rem',
        flexWrap: 'wrap',
        marginTop: '0.75rem',
      }}
    >
      <p className="conversion-rate">
        <strong>{taxaAgendamento}%</strong> dos registros comerciais viraram
        atendimento ({agendados} de {totalRegistros})
      </p>
      <p className="conversion-rate">
        <strong>{propostas}</strong> propostas enviadas por WhatsApp
      </p>
    </div>
  );
}