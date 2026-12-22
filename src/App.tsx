import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { Login } from './components/Login';
import { LeadForm } from './components/LeadForm';
import { LeadList } from './components/LeadList';
import { WeekFilter } from './components/WeekFilter';
import { WeekSelector } from './components/WeekSelector';
import { OriginSummary } from './components/OriginSummary';
import { ConversionRate } from './components/ConversionRate';
import { WeeksComparison } from './components/WeeksComparison';
import { WeeklyGoals } from './components/WeeklyGoals';
import { ReportView } from './components/ReportView';
import { ChartsSection } from './components/ChartsSection';
import { GlobalSearch } from './components/GlobalSearch';
import { KommoPanel } from './components/KommoPanel';
import { useSupabaseData } from './hooks/useSupabaseData';
import { filterLeadsBySemana } from './utils/filterLeadsBySemana';
import { nowLocalISO } from './utils/dateTime';
import { exportLeadsAsCsv } from './utils/exportCsv';
import { normalizeTelefone, telefoneValido } from './utils/normalizeTelefone';
import type { FollowUp } from './types/followUp';
import type {
  Lead,
  LeadStatus,
  MotivoPerdas,
  Origem,
  TipoAtendimento,
} from './types/lead';
import type { Semana } from './types/semana';
import type { KommoLeadImportado } from './types/kommo';
import './App.css';

const TEMA_KEY = 'sdr-dashboard:tema';

function criarSemanaInicial(): Semana {
  return {
    id: crypto.randomUUID(),
    inicio: nowLocalISO(),
    fim: null,
    metaLeads: null,
    metaReunioes: null,
    metaPropostas: null,
  };
}

function loadTema(): 'claro' | 'escuro' {
  try {
    return localStorage.getItem(TEMA_KEY) === 'escuro' ? 'escuro' : 'claro';
  } catch {
    return 'claro';
  }
}

function filtrarFollowUpsDaSemana(
  followUps: FollowUp[],
  semana: Semana
): FollowUp[] {
  const inicio = new Date(semana.inicio);
  inicio.setHours(0, 0, 0, 0);

  const fim = new Date(semana.fim ?? nowLocalISO());
  fim.setHours(23, 59, 59, 999);

  return followUps
    .filter((followUp) => {
      const criadoEm = new Date(followUp.criadoEm);
      return criadoEm >= inicio && criadoEm <= fim;
    })
    .sort(
      (a, b) =>
        new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
    );
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);
  const [tema, setTema] = useState<'claro' | 'escuro'>(loadTema);
  const [semanaSelecionadaId, setSemanaSelecionadaId] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [erroOperacao, setErroOperacao] = useState<string | null>(null);

  const {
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
  } = useSupabaseData();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: sessao } }) => {
      setSession(sessao);
      setVerificandoAuth(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, sessao) => {
      setSession(sessao);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = tema === 'escuro' ? 'dark' : '';
    localStorage.setItem(TEMA_KEY, tema);
  }, [tema]);

  const semanasOrdenadas = [...semanas].sort((a, b) =>
    a.inicio > b.inicio ? 1 : -1
  );
  const semanaAtiva =
    semanasOrdenadas.find((semana) => semana.fim === null) ??
    semanasOrdenadas[semanasOrdenadas.length - 1];

  useEffect(() => {
    if (semanaAtiva && !semanaSelecionadaId) {
      setSemanaSelecionadaId(semanaAtiva.id);
    }
  }, [semanaAtiva, semanaSelecionadaId]);

  useEffect(() => {
    if (carregando || erro || semanas.length > 0) return;

    const novaSemana = criarSemanaInicial();

    void salvarSemana(novaSemana)
      .then(() => setSemanaSelecionadaId(novaSemana.id))
      .catch((error: unknown) => {
        setErroOperacao(
          error instanceof Error ? error.message : 'Não foi possível criar a semana.'
        );
      });
  }, [carregando, erro, semanas.length, salvarSemana]);

  if (verificandoAuth) return null;
  if (!session) return <Login />;

  if (erro || erroOperacao) {
    return (
      <div className="page">
        <p className="field-error">
          Erro ao carregar os dados: {erro ?? erroOperacao}
        </p>
      </div>
    );
  }

  if (carregando || !semanaAtiva || !semanaSelecionadaId) {
    return (
      <div className="page">
        <p className="empty-state">Carregando...</p>
      </div>
    );
  }

  const semanaSelecionada =
    semanas.find((semana) => semana.id === semanaSelecionadaId) ?? semanaAtiva;
  const visualizandoSemanaAtual = semanaSelecionada.id === semanaAtiva.id;
  const leadsDaSemana = filterLeadsBySemana(leads, semanaSelecionada);
  const followUpsDaSemana = filtrarFollowUpsDaSemana(
    followUps,
    semanaSelecionada
  );

  const leadsComFollowUpNaSemana = new Set(
    followUpsDaSemana.map((followUp) => followUp.leadId)
  );

  const leadsComAtividadeNaSemana = new Map(
    leads
      .filter((lead) => leadsComFollowUpNaSemana.has(lead.id))
      .map((lead) => [lead.id, lead])
  );

  const leadsVisiveis = [
    ...leadsDaSemana,
    ...[...leadsComAtividadeNaSemana.values()].filter(
      (lead) => !leadsDaSemana.some((item) => item.id === lead.id)
    ),
  ];

  const leadsNovosParaContagem = leadsDaSemana.filter(
    (lead) => !leadsComFollowUpNaSemana.has(lead.id)
  );

  const contarFollowUps = (resultado: FollowUp['resultado']) =>
    followUpsDaSemana.filter(
      (followUp) => followUp.resultado === resultado
    ).length;

  const contarLeadsNovosPorStatus = (status: LeadStatus) =>
    leadsNovosParaContagem.filter((lead) => lead.status === status).length;

  const reunioesOnline =
    leadsNovosParaContagem.filter(
      (lead) =>
        lead.status === 'Atendimento marcado' &&
        lead.tipoAtendimento === 'Reunião online'
    ).length +
    followUpsDaSemana.filter(
      (followUp) =>
        followUp.resultado === 'Atendimento marcado' &&
        followUp.tipoAtendimento === 'Reunião online'
    ).length;

  const visitasTecnicas =
    leadsNovosParaContagem.filter(
      (lead) =>
        lead.status === 'Atendimento marcado' &&
        lead.tipoAtendimento === 'Visita técnica'
    ).length +
    followUpsDaSemana.filter(
      (followUp) =>
        followUp.resultado === 'Atendimento marcado' &&
        followUp.tipoAtendimento === 'Visita técnica'
    ).length;

  async function handleAddLead(lead: Lead) {
    await salvarLead(lead);
    setSemanaSelecionadaId(semanaAtiva.id);
  }

  async function handleAddFollowUp(followUp: FollowUp) {
    const lead = leads.find((item) => item.id === followUp.leadId);
    if (!lead) throw new Error('O lead selecionado não foi encontrado.');

    await salvarFollowUp(followUp);
    await atualizarLead({
      ...lead,
      status: followUp.resultado,
      tipoAtendimento: followUp.tipoAtendimento,
      motivoPerda: followUp.motivoPerda,
    });
  }

  async function handleStatusChange(id: string, status: LeadStatus) {
    const lead = leads.find((item) => item.id === id);
    if (!lead) return;

    await atualizarLead({
      ...lead,
      status,
      tipoAtendimento:
        status === 'Atendimento marcado' ? lead.tipoAtendimento : null,
      motivoPerda: status === 'Perdido' ? lead.motivoPerda : null,
    });
  }

  async function handleOrigemChange(id: string, origem: Origem) {
    const lead = leads.find((item) => item.id === id);
    if (lead) await atualizarLead({ ...lead, origem });
  }

  async function handleTipoAtendimentoChange(
    id: string,
    tipoAtendimento: TipoAtendimento
  ) {
    const lead = leads.find((item) => item.id === id);
    if (lead) await atualizarLead({ ...lead, tipoAtendimento });
  }

  async function handleMotivoPerdaChange(
    id: string,
    motivoPerda: MotivoPerdas | null
  ) {
    const lead = leads.find((item) => item.id === id);
    if (lead) await atualizarLead({ ...lead, motivoPerda });
  }

  async function handlePrimeiroContatoChange(id: string, value: boolean) {
    const lead = leads.find((item) => item.id === id);
    if (lead) {
      await atualizarLead({ ...lead, primeiroContatoSemResposta: value });
    }
  }

  async function handleTelefoneChange(
    id: string,
    novoTelefone: string
  ): Promise<{ sucesso: boolean; erro?: string }> {
    if (!telefoneValido(novoTelefone)) {
      return { sucesso: false, erro: 'Digite o DDD e o número. Ex: 61 99999-9999' };
    }

    const telefoneNormalizado = normalizeTelefone(novoTelefone);
    const duplicado = leads.some(
      (lead) =>
        lead.id !== id &&
        normalizeTelefone(lead.telefone) === telefoneNormalizado
    );

    if (duplicado) {
      return { sucesso: false, erro: 'Esse número já está cadastrado.' };
    }

    const lead = leads.find((item) => item.id === id);
    if (!lead) return { sucesso: false, erro: 'Lead não encontrado.' };

    await atualizarLead({ ...lead, telefone: telefoneNormalizado });
    return { sucesso: true };
  }

  async function handleDeleteLead(id: string) {
    await deletarLead(id);
  }

  async function handleNotaChange(id: string, nota: string) {
    const lead = leads.find((item) => item.id === id);
    if (lead) await atualizarLead({ ...lead, nota });
  }

  async function handleDefinirMetas(metas: {
    metaLeads: number;
    metaReunioes: number;
    metaPropostas: number;
  }) {
    if (semanaAtiva.metaLeads !== null) return;
    await atualizarSemana({ ...semanaAtiva, ...metas });
  }

  async function handleImportKommoLeads(
    importados: KommoLeadImportado[],
    mapaStatus: Record<string, LeadStatus>
  ) {
    const existentes = new Set(
      leads.map((lead) => normalizeTelefone(lead.telefone))
    );
    const novos: Lead[] = [];
    let semTelefone = 0;
    let duplicados = 0;

    for (const item of importados) {
      const telefoneNormalizado = normalizeTelefone(item.telefone ?? '');

      if (!telefoneNormalizado) {
        semTelefone += 1;
        continue;
      }

      if (existentes.has(telefoneNormalizado)) {
        duplicados += 1;
        continue;
      }

      novos.push({
        id: crypto.randomUUID(),
        telefone: telefoneNormalizado,
        origem: null,
        status: mapaStatus[item.statusId] ?? 'Lead Novo',
        tipoAtendimento: null,
        motivoPerda: null,
        primeiroContatoSemResposta: false,
        nota: '',
        criadoEm: item.criadoEm,
      });
      existentes.add(telefoneNormalizado);
    }

    for (const lead of novos) await salvarLead(lead);

    return { importados: novos.length, duplicados, semTelefone };
  }

  async function handleInicioChange(novaData: string) {
    await atualizarSemana({ ...semanaAtiva, inicio: `${novaData}T00:00:00` });
  }

  async function handleEncerrarSemana() {
    const confirmou = window.confirm(
      'Encerrar a semana atual? Os contadores vão zerar e uma nova semana vai começar agora.'
    );
    if (!confirmou) return;

    const agora = nowLocalISO();
    await atualizarSemana({ ...semanaAtiva, fim: agora });

    const novaSemana: Semana = {
      id: crypto.randomUUID(),
      inicio: agora,
      fim: null,
      metaLeads: null,
      metaReunioes: null,
      metaPropostas: null,
    };

    await salvarSemana(novaSemana);
    setSemanaSelecionadaId(novaSemana.id);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-top">
          <div>
            <h1>SDR Dashboard - Primária Energia</h1>
            <p className="page-subtitle">Acompanhamento semanal de leads</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              className="btn-secondary"
              onClick={() =>
                setTema((atual) => (atual === 'claro' ? 'escuro' : 'claro'))
              }
            >
              {tema === 'claro' ? '🌙 Modo escuro' : '☀️ Modo claro'}
            </button>
            <button
              className="btn-secondary"
              onClick={() => void supabase.auth.signOut()}
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <GlobalSearch
        leads={leads}
        followUps={followUps}
        semanaAtiva={semanaAtiva}
        onStatusChange={handleStatusChange}
        onOrigemChange={handleOrigemChange}
        onTipoAtendimentoChange={handleTipoAtendimentoChange}
        onMotivoPerdaChange={handleMotivoPerdaChange}
        onPrimeiroContatoSemRespostaChange={handlePrimeiroContatoChange}
        onTelefoneChange={handleTelefoneChange}
        onDeleteLead={handleDeleteLead}
        onNotaChange={handleNotaChange}
      />

      <section className="filter-bar">
        <WeekSelector
          semanas={semanas}
          semanaSelecionadaId={semanaSelecionada.id}
          onChange={setSemanaSelecionadaId}
        />

        {visualizandoSemanaAtual && (
          <WeekFilter
            startDate={semanaAtiva.inicio.slice(0, 10)}
            onChange={handleInicioChange}
          />
        )}

        {visualizandoSemanaAtual && (
          <button
            className="btn-secondary"
            onClick={() => void handleEncerrarSemana()}
          >
            Encerrar semana
          </button>
        )}

        <button className="btn-secondary" onClick={() => setShowReport(true)}>
          Gerar relatório
        </button>

        <button
          className="btn-secondary"
          onClick={() => exportLeadsAsCsv(leads)}
        >
          Exportar CSV
        </button>
      </section>

      {!visualizandoSemanaAtual && (
        <p className="empty-state">
          Visualizando uma semana encerrada — somente consulta, sem edição.
        </p>
      )}

      {showReport && (
        <ReportView
          leads={leads}
          followUps={followUps}
          semana={semanaSelecionada}
          onClose={() => setShowReport(false)}
        />
      )}

      <section className="panel">
        <h2>Resumo da semana</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem',
          }}
        >
          <div>
            <strong>Leads novos</strong>
            <p>{leadsDaSemana.length}</p>
          </div>
          <div>
            <strong>Reuniões online</strong>
            <p>{reunioesOnline}</p>
          </div>
          <div>
            <strong>Visitas técnicas</strong>
            <p>{visitasTecnicas}</p>
          </div>
          <div>
            <strong>Propostas</strong>
            <p>
              {contarLeadsNovosPorStatus('Proposta enviada por WhatsApp') +
                contarFollowUps('Proposta enviada por WhatsApp')}
            </p>
          </div>
          <div>
            <strong>Perdidos</strong>
            <p>
              {contarLeadsNovosPorStatus('Perdido') +
                contarFollowUps('Perdido')}
            </p>
          </div>
          <div>
            <strong>Sem resposta no primeiro contato</strong>
            <p>
              {
                leadsDaSemana.filter(
                  (lead) => lead.primeiroContatoSemResposta
                ).length
              }
            </p>
          </div>
          <div>
            <strong>Follow-ups registrados</strong>
            <p>{followUpsDaSemana.length}</p>
          </div>
        </div>
      </section>

      <div className="dashboard-layout">
        <div className="dashboard-main">
          <div className={`main-grid ${visualizandoSemanaAtual ? '' : 'single-column'}`}>
            {visualizandoSemanaAtual && (
              <section className="panel form-panel">
                <h2>Cadastro comercial</h2>
                <LeadForm
                  existingLeads={leads}
                  onAddLead={handleAddLead}
                  onAddFollowUp={handleAddFollowUp}
                />
              </section>
            )}

            <section className="panel table-panel">
              <h2>Leads e atividades da semana</h2>
              <LeadList
                leads={leadsVisiveis}
                followUps={followUps}
                onStatusChange={visualizandoSemanaAtual ? handleStatusChange : undefined}
                onOrigemChange={visualizandoSemanaAtual ? handleOrigemChange : undefined}
                onTipoAtendimentoChange={
                  visualizandoSemanaAtual ? handleTipoAtendimentoChange : undefined
                }
                onMotivoPerdaChange={
                  visualizandoSemanaAtual ? handleMotivoPerdaChange : undefined
                }
                onPrimeiroContatoSemRespostaChange={
                  visualizandoSemanaAtual ? handlePrimeiroContatoChange : undefined
                }
                onTelefoneChange={visualizandoSemanaAtual ? handleTelefoneChange : undefined}
                onDeleteLead={visualizandoSemanaAtual ? handleDeleteLead : undefined}
                onNotaChange={handleNotaChange}
              />
            </section>
          </div>

         <WeeklyGoals
						semana={semanaSelecionada}
						leads={leadsDaSemana}
						followUps={followUpsDaSemana}
						editavel={visualizandoSemanaAtual}
						onDefinirMetas={handleDefinirMetas}
					/>

          <section className="stats-row">
            <OriginSummary
							leads={leadsDaSemana}
							followUps={followUpsDaSemana}
							allLeads={leads}
						/>
            <ConversionRate
							leads={leadsDaSemana}
							followUps={followUpsDaSemana}
						/>
          </section>

          <section className="panel">
            <h2>Comparativo entre semanas</h2>
            <WeeksComparison leads={leads} semanas={semanas} />
          </section>

          {visualizandoSemanaAtual && (
            <KommoPanel onImportLeads={handleImportKommoLeads} />
          )}
        </div>
      </div>

      {showReport && (
        <ChartsSection
					leads={leadsDaSemana}
					followUps={followUpsDaSemana}
					semana={semanaSelecionada}
				/>
      )}
    </div>
  );
}

export default App;