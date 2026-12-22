import { ORIGENS, TIPOS_ATENDIMENTO } from '../constants/leadOptions';
import type { FollowUp, ResultadoFollowUp } from '../types/followUp';
import type { Lead, MotivoPerdas } from '../types/lead';
import type { Semana } from '../types/semana';
import { nowLocalISO } from './dateTime';

function formatarData(data: string): string {
  const [ano, mes, dia] = data.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

function estaNaSemana(data: string, semana: Semana): boolean {
  const inicio = new Date(semana.inicio);
  inicio.setHours(0, 0, 0, 0);

  const fim = new Date(semana.fim ?? nowLocalISO());
  fim.setHours(23, 59, 59, 999);

  const dataRegistro = new Date(data);
  return dataRegistro >= inicio && dataRegistro <= fim;
}

export function generateReport(
  leads: Lead[],
  followUps: FollowUp[],
  semana: Semana
): string {
  const leadsDaSemana = leads.filter((lead) =>
    estaNaSemana(lead.criadoEm, semana)
  );
  const followUpsDaSemana = followUps.filter((followUp) =>
    estaNaSemana(followUp.criadoEm, semana)
  );

  const leadsPorId = new Map(leads.map((lead) => [lead.id, lead]));
  const leadsComFollowUpNaSemana = new Set(
    followUpsDaSemana.map((followUp) => followUp.leadId)
  );
  const leadsNovosParaContagem = leadsDaSemana.filter(
    (lead) => !leadsComFollowUpNaSemana.has(lead.id)
  );

  function contarNovosPorStatus(status: ResultadoFollowUp): number {
    return leadsNovosParaContagem.filter((lead) => lead.status === status).length;
  }

  function contarFollowUpsPorResultado(resultado: ResultadoFollowUp): number {
    return followUpsDaSemana.filter(
      (followUp) => followUp.resultado === resultado
    ).length;
  }

  function contarResultadoPorOrigem(
    resultado: ResultadoFollowUp,
    origem: string
  ): number {
    const novos = leadsNovosParaContagem.filter(
      (lead) => lead.status === resultado && lead.origem === origem
    ).length;

    const followUpsDaOrigem = followUpsDaSemana.filter(
      (followUp) =>
        followUp.resultado === resultado &&
        leadsPorId.get(followUp.leadId)?.origem === origem
    ).length;

    return novos + followUpsDaOrigem;
  }

  function contarAtendimentoPorTipoEOrigem(
    tipoAtendimento: (typeof TIPOS_ATENDIMENTO)[number],
    origem: string
  ): number {
    const novos = leadsNovosParaContagem.filter(
      (lead) =>
        lead.status === 'Atendimento marcado' &&
        lead.tipoAtendimento === tipoAtendimento &&
        lead.origem === origem
    ).length;

    const followUpsDaOrigem = followUpsDaSemana.filter(
      (followUp) =>
        followUp.resultado === 'Atendimento marcado' &&
        followUp.tipoAtendimento === tipoAtendimento &&
        leadsPorId.get(followUp.leadId)?.origem === origem
    ).length;

    return novos + followUpsDaOrigem;
  }

  function contarMotivoDePerda(motivo: MotivoPerdas): number {
    const novos = leadsNovosParaContagem.filter(
      (lead) => lead.status === 'Perdido' && lead.motivoPerda === motivo
    ).length;

    const followUpsPerdidos = followUpsDaSemana.filter(
      (followUp) =>
        followUp.resultado === 'Perdido' &&
        followUp.motivoPerda === motivo
    ).length;

    return novos + followUpsPerdidos;
  }

  const motivosPresentes = [
    ...new Set([
      ...leadsNovosParaContagem
        .filter((lead) => lead.status === 'Perdido')
        .map((lead) => lead.motivoPerda),
      ...followUpsDaSemana
        .filter((followUp) => followUp.resultado === 'Perdido')
        .map((followUp) => followUp.motivoPerda),
    ].filter((motivo): motivo is MotivoPerdas => motivo !== null)),
  ];

  const periodo = `${formatarData(semana.inicio)} a ${formatarData(
    semana.fim ?? nowLocalISO()
  )}`;

  const totalAtendimentos =
    contarNovosPorStatus('Atendimento marcado') +
    contarFollowUpsPorResultado('Atendimento marcado');

  const totalPropostas =
    contarNovosPorStatus('Proposta enviada por WhatsApp') +
    contarFollowUpsPorResultado('Proposta enviada por WhatsApp');

  const linhas = [
    'Formulário Comercial',
    `Período: ${periodo}`,
    '',
    '➡️ Leads novos por origem:',
    ...ORIGENS.map((origem) => {
      const total = leadsDaSemana.filter((lead) => lead.origem === origem).length;
      return `  ↳ ${origem}: ${total}`;
    }),
    '',
    `➡️ Atendimentos marcados (Lead Novo): ${contarNovosPorStatus('Atendimento marcado')}`,
    `➡️ Atendimentos marcados (Follow-up): ${contarFollowUpsPorResultado('Atendimento marcado')}`,
    '➡️ Atendimentos marcados por origem:',
    ...ORIGENS.map(
      (origem) =>
        `  ↳ ${origem}: ${contarResultadoPorOrigem('Atendimento marcado', origem)}`
    ),
    '',
    ...TIPOS_ATENDIMENTO.flatMap((tipoAtendimento) => [
      `➡️ ${tipoAtendimento} por origem:`,
      ...ORIGENS.map(
        (origem) =>
          `  ↳ ${origem}: ${contarAtendimentoPorTipoEOrigem(tipoAtendimento, origem)}`
      ),
    ]),
    '',
    `➡️ Leads novos sem resposta / não atendidos no primeiro contato: ${
      leadsDaSemana.filter((lead) => lead.primeiroContatoSemResposta).length
    }`,
    '',
    `➡️ Propostas enviadas por WhatsApp (Lead Novo): ${contarNovosPorStatus('Proposta enviada por WhatsApp')}`,
    `➡️ Propostas enviadas por WhatsApp (Follow-up): ${contarFollowUpsPorResultado('Proposta enviada por WhatsApp')}`,
    '',
    `➡️ Perdidos (Lead Novo): ${contarNovosPorStatus('Perdido')}`,
    `➡️ Perdidos (Follow-up): ${contarFollowUpsPorResultado('Perdido')}`,
  ];

  if (motivosPresentes.length > 0) {
    linhas.push('  ↳ Motivos de perda:');

    motivosPresentes.forEach((motivo) => {
      linhas.push(`    • ${motivo}: ${contarMotivoDePerda(motivo)}`);
    });
  }

  if (
    semana.metaLeads !== null &&
    semana.metaReunioes !== null &&
    semana.metaPropostas !== null
  ) {
    linhas.push(
      '',
      `➡️ Meta de leads: ${leadsDaSemana.length}/${semana.metaLeads}`,
      `➡️ Meta de atendimentos: ${totalAtendimentos}/${semana.metaReunioes}`,
      `➡️ Meta de propostas: ${totalPropostas}/${semana.metaPropostas}`
    );
  }

  return linhas.join('\n');
}