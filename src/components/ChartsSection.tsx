import { ORIGENS, STATUSES } from '../constants/leadOptions';
import type { FollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';
import type { Semana } from '../types/semana';
import { BarChart } from './BarChart';

interface ChartsSectionProps {
  leads: Lead[];
  followUps: FollowUp[];
  semana: Semana;
}

export function ChartsSection({
  leads,
  followUps,
  semana,
}: ChartsSectionProps) {
  const followUpLeadIds = new Set(followUps.map((followUp) => followUp.leadId));
  const leadsSemFollowUp = leads.filter((lead) => !followUpLeadIds.has(lead.id));

  const dadosPorOrigem = ORIGENS.map((origem) => ({
    label: origem,
    value: leads.filter((lead) => lead.origem === origem).length,
  }));

  const dadosPorStatus = STATUSES.map((status) => ({
    label: status,
    value:
      leadsSemFollowUp.filter((lead) => lead.status === status).length +
      followUps.filter((followUp) => followUp.resultado === status).length,
  }));

  const totalReunioes =
    leadsSemFollowUp.filter((lead) => lead.status === 'Atendimento marcado').length +
    followUps.filter((followUp) => followUp.resultado === 'Atendimento marcado').length;

  const totalPropostas =
    leadsSemFollowUp.filter(
      (lead) => lead.status === 'Proposta enviada por WhatsApp'
    ).length +
    followUps.filter(
      (followUp) => followUp.resultado === 'Proposta enviada por WhatsApp'
    ).length;

  const metasDefinidas =
    semana.metaLeads !== null &&
    semana.metaReunioes !== null &&
    semana.metaPropostas !== null;

  const dadosMetas = metasDefinidas
    ? [
        { label: 'Leads novos (meta)', value: semana.metaLeads! },
        { label: 'Leads novos (real)', value: leads.length },
        { label: 'Atendimentos (meta)', value: semana.metaReunioes! },
        { label: 'Atendimentos (real)', value: totalReunioes },
        { label: 'Propostas (meta)', value: semana.metaPropostas! },
        { label: 'Propostas (real)', value: totalPropostas },
      ]
    : [];

  return (
    <section className="charts-row">
      <BarChart title="Leads novos por origem" data={dadosPorOrigem} color="#e0973a" />
      <BarChart title="Resultados por status" data={dadosPorStatus} color="#1b4b66" />
      {metasDefinidas && (
        <BarChart title="Metas vs. realizado" data={dadosMetas} color="#e0973a" />
      )}
    </section>
  );
}