import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { FollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';
import type { Semana } from '../types/semana';

function leadParaDB(lead: Lead) {
  return {
    id: lead.id,
    telefone: lead.telefone,
    origem: lead.origem,
    status: lead.status,
    tipo_atendimento: lead.tipoAtendimento,
    motivo_perda: lead.motivoPerda,
    primeiro_contato_sem_resposta: lead.primeiroContatoSemResposta,
    nota: lead.nota,
    criado_em: lead.criadoEm,
  };
}

function leadDoDB(row: Record<string, unknown>): Lead {
  return {
    id: row.id as string,
    telefone: row.telefone as string,
    origem: (row.origem ?? null) as Lead['origem'],
    status: row.status as Lead['status'],
    tipoAtendimento: (row.tipo_atendimento ?? null) as Lead['tipoAtendimento'],
    motivoPerda: (row.motivo_perda ?? null) as Lead['motivoPerda'],
    primeiroContatoSemResposta:
      (row.primeiro_contato_sem_resposta ?? false) as boolean,
    nota: (row.nota ?? '') as string,
    criadoEm: row.criado_em as string,
  };
}

function followUpParaDB(followUp: FollowUp) {
  return {
    id: followUp.id,
    lead_id: followUp.leadId,
    resultado: followUp.resultado,
    tipo_atendimento: followUp.tipoAtendimento,
    motivo_perda: followUp.motivoPerda,
    criado_em: followUp.criadoEm,
  };
}

function followUpDoDB(row: Record<string, unknown>): FollowUp {
  return {
    id: row.id as string,
    leadId: row.lead_id as string,
    resultado: row.resultado as FollowUp['resultado'],
    tipoAtendimento: (row.tipo_atendimento ?? null) as FollowUp['tipoAtendimento'],
    motivoPerda: (row.motivo_perda ?? null) as FollowUp['motivoPerda'],
    criadoEm: row.criado_em as string,
  };
}

function semanaParaDB(semana: Semana) {
  return {
    id: semana.id,
    inicio: semana.inicio,
    fim: semana.fim,
    meta_leads: semana.metaLeads,
    meta_reunioes: semana.metaReunioes,
    meta_propostas: semana.metaPropostas,
  };
}

function semanaDoDB(row: Record<string, unknown>): Semana {
  return {
    id: row.id as string,
    inicio: row.inicio as string,
    fim: (row.fim ?? null) as string | null,
    metaLeads: (row.meta_leads ?? null) as number | null,
    metaReunioes: (row.meta_reunioes ?? null) as number | null,
    metaPropostas: (row.meta_propostas ?? null) as number | null,
  };
}

function mensagemDoErro(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = error.message;
    if (typeof message === 'string') return message;
  }
  return error instanceof Error ? error.message : String(error);
}

export function useSupabaseData() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [semanas, setSemanas] = useState<Semana[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const [leadsResult, followUpsResult, semanasResult] = await Promise.all([
          supabase.from('leads').select('*').order('criado_em', { ascending: false }),
          supabase.from('lead_followups').select('*').order('criado_em', { ascending: false }),
          supabase.from('semanas').select('*').order('inicio', { ascending: true }),
        ]);

        const erroConsulta =
          leadsResult.error ?? followUpsResult.error ?? semanasResult.error;

        if (erroConsulta) throw erroConsulta;
        if (!ativo) return;

        setLeads((leadsResult.data ?? []).map(leadDoDB));
        setFollowUps((followUpsResult.data ?? []).map(followUpDoDB));
        setSemanas((semanasResult.data ?? []).map(semanaDoDB));
      } catch (error) {
        if (ativo) {
          setErro(mensagemDoErro(error));
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, []);

  const salvarLead = useCallback(async (lead: Lead) => {
    const { error } = await supabase.from('leads').upsert(leadParaDB(lead));
    if (error) throw error;

    setLeads((prev) => {
      const existe = prev.some((item) => item.id === lead.id);
      return existe
        ? prev.map((item) => (item.id === lead.id ? lead : item))
        : [lead, ...prev];
    });
  }, []);

  const atualizarLead = useCallback(async (lead: Lead) => {
    const { error } = await supabase
      .from('leads')
      .update(leadParaDB(lead))
      .eq('id', lead.id);

    if (error) throw error;
    setLeads((prev) => prev.map((item) => (item.id === lead.id ? lead : item)));
  }, []);

  const deletarLead = useCallback(async (id: string) => {
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) throw error;

    setLeads((prev) => prev.filter((lead) => lead.id !== id));
    setFollowUps((prev) => prev.filter((followUp) => followUp.leadId !== id));
  }, []);

  const salvarFollowUp = useCallback(async (followUp: FollowUp) => {
    const { error } = await supabase
      .from('lead_followups')
      .insert(followUpParaDB(followUp));

    if (error) throw error;
    setFollowUps((prev) => [followUp, ...prev]);
  }, []);

  const salvarSemana = useCallback(async (semana: Semana) => {
    const { error } = await supabase.from('semanas').upsert(semanaParaDB(semana));
    if (error) throw error;

    setSemanas((prev) => {
      const existe = prev.some((item) => item.id === semana.id);
      return existe
        ? prev.map((item) => (item.id === semana.id ? semana : item))
        : [...prev, semana];
    });
  }, []);

  const atualizarSemana = useCallback(async (semana: Semana) => {
    const { error } = await supabase
      .from('semanas')
      .update(semanaParaDB(semana))
      .eq('id', semana.id);

    if (error) throw error;
    setSemanas((prev) =>
      prev.map((item) => (item.id === semana.id ? semana : item))
    );
  }, []);

  return {
    leads,
    followUps,
    semanas,
    carregando,
    erro,
    salvarLead,
    atualizarLead,
    deletarLead,
    salvarFollowUp,
    salvarSemana,
    atualizarSemana,
  };
}