import { ORIGENS, STATUSES } from '../constants/leadOptions';
import type { FollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';

interface OriginSummaryProps {
  leads: Lead[];
  followUps: FollowUp[];
  allLeads: Lead[];
}

export function OriginSummary({
  leads,
  followUps,
  allLeads,
}: OriginSummaryProps) {
  const leadsPorId = new Map(allLeads.map((lead) => [lead.id, lead]));
  const followUpLeadIds = new Set(followUps.map((followUp) => followUp.leadId));
  const leadsSemFollowUp = leads.filter((lead) => !followUpLeadIds.has(lead.id));

  const origensPresentes = ORIGENS.filter((origem) =>
    leads.some((lead) => lead.origem === origem) ||
    followUps.some(
      (followUp) => leadsPorId.get(followUp.leadId)?.origem === origem
    )
  );

  function contar(origem: string, status: string) {
    const leadsNovos = leadsSemFollowUp.filter(
      (lead) => lead.origem === origem && lead.status === status
    ).length;

    const resultadosFollowUp = followUps.filter(
      (followUp) =>
        followUp.resultado === status &&
        leadsPorId.get(followUp.leadId)?.origem === origem
    ).length;

    return leadsNovos + resultadosFollowUp;
  }

  if (origensPresentes.length === 0) {
    return <p className="empty-state">Nenhum lead nessa semana.</p>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="matrix-table">
        <thead>
          <tr>
            <th>Origem</th>
            {STATUSES.map((status) => (
              <th key={status}>{status}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {origensPresentes.map((origem) => (
            <tr key={origem}>
              <td>{origem}</td>
              {STATUSES.map((status) => (
                <td key={status}>{contar(origem, status)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}