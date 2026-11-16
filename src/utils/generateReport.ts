import { ehLeadNovo, ORIGENS, TIPOS_ATENDIMENTO } from '../constants/leadOptions';
import type { Lead } from '../types/lead';
import type { Semana } from '../types/semana';

function contarPorStatusETipoContato(
  leads: Lead[],
  status: string,
  tipoContato: 'Novo' | 'Follow-up'
) {
  return leads.filter(
    (lead) => lead.status === status && lead.tipoContato === tipoContato
  ).length;
}

function contarPorStatusEOrigem(leads: Lead[], status: string, origem: string) {
  return leads.filter(
    (lead) => lead.status === status && lead.origem === origem
  ).length;
}

function contarAtendimentoPorTipoEOrigem(
  leads: Lead[],
  tipoAtendimento: string,
  origem: string
) {
  return leads.filter(
    (lead) =>
      lead.status === 'Atendimento marcado' &&
      lead.tipoAtendimento === tipoAtendimento &&
      lead.origem === origem
  ).length;
}

function contarMotivoPorPerda(leads: Lead[], motivo: string) {
  return leads.filter(
    (lead) => lead.status === 'Perdido' && lead.motivoPerda === motivo
  ).length;
}

export function generateReport(leads: Lead[], semana: Semana): string {
  const perdidos = leads.filter((lead) => lead.status === 'Perdido');
  const motivosPresentes = [
    ...new Set(perdidos.map((lead) => lead.motivoPerda).filter(Boolean)),
  ];

  const linhas = [
    '➡️ Leads novos por origem:',
    ...ORIGENS.map((origem) => {
      const total = leads.filter(
        (lead) => lead.origem === origem && ehLeadNovo(lead.tipoContato)
      ).length;

      return `  ↳ ${origem}: ${total}`;
    }),
    '',
    `➡️ Atendimentos marcados (Novo): ${contarPorStatusETipoContato(leads, 'Atendimento marcado', 'Novo')}`,
    `➡️ Atendimentos marcados (Follow-up): ${contarPorStatusETipoContato(leads, 'Atendimento marcado', 'Follow-up')}`,
    '➡️ Atendimentos marcados por origem:',
    ...ORIGENS.map(
      (origem) =>
        `  ↳ ${origem}: ${contarPorStatusEOrigem(leads, 'Atendimento marcado', origem)}`
    ),
    '',
    ...TIPOS_ATENDIMENTO.flatMap((tipoAtendimento) => [
      `➡️ ${tipoAtendimento} por origem:`,
      ...ORIGENS.map(
        (origem) =>
          `  ↳ ${origem}: ${contarAtendimentoPorTipoEOrigem(leads, tipoAtendimento, origem)}`
      ),
    ]),
    '',
    `➡️ Follow-ups que não responderam à cadência: ${
      leads.filter(
        (lead) => lead.tipoContato === 'Follow-up' && lead.semCadencia
      ).length
    }`,
    '',
    `➡️ Propostas enviadas (Novo): ${contarPorStatusETipoContato(leads, 'Proposta enviada', 'Novo')}`,
    `➡️ Propostas enviadas (Follow-up): ${contarPorStatusETipoContato(leads, 'Proposta enviada', 'Follow-up')}`,
    '',
    `➡️ Perdidos (Novo): ${contarPorStatusETipoContato(leads, 'Perdido', 'Novo')}`,
    `➡️ Perdidos (Follow-up): ${contarPorStatusETipoContato(leads, 'Perdido', 'Follow-up')}`,
  ];

  if (motivosPresentes.length > 0) {
    linhas.push('  ↳ Motivos de perda:');

    motivosPresentes.forEach((motivo) => {
      if (motivo) {
        linhas.push(`    • ${motivo}: ${contarMotivoPorPerda(leads, motivo)}`);
      }
    });
  }

  if (
    semana.metaLeads !== null &&
    semana.metaReunioes !== null &&
    semana.metaPropostas !== null
  ) {
    const totalAtendimentos = leads.filter(
      (lead) => lead.status === 'Atendimento marcado'
    ).length;
    const totalPropostas = leads.filter(
      (lead) => lead.status === 'Proposta enviada'
    ).length;

    linhas.push(
      '',
      `➡️ Meta de leads: ${leads.length}/${semana.metaLeads}`,
      `➡️ Meta de atendimentos: ${totalAtendimentos}/${semana.metaReunioes}`,
      `➡️ Meta de propostas: ${totalPropostas}/${semana.metaPropostas}`
    );
  }

  return linhas.join('\n');
}