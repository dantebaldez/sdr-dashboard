import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  MOTIVOS_PERDA,
  ORIGENS,
  RESULTADOS_FOLLOW_UP,
  TIPOS_ATENDIMENTO,
} from '../constants/leadOptions';
import { formatTelefone, normalizeTelefone, soDigitos, telefoneValido } from '../utils/normalizeTelefone';
import type { FollowUp, ResultadoFollowUp } from '../types/followUp';
import type { Lead } from '../types/lead';

interface LeadFormProps {
  existingLeads: Lead[];
  onAddLead: (lead: Lead) => void | Promise<void>;
  onAddFollowUp: (followUp: FollowUp) => void | Promise<void>;
}

export function LeadForm({
  existingLeads,
  onAddLead,
  onAddFollowUp,
}: LeadFormProps) {
  const [modo, setModo] = useState<'novo' | 'follow-up'>('novo');
  const [telefone, setTelefone] = useState('');
  const [origem, setOrigem] = useState<(typeof ORIGENS)[number]>(ORIGENS[0]);
  const [leadIdSelecionado, setLeadIdSelecionado] = useState('');
  const [resultado, setResultado] = useState<ResultadoFollowUp>(
    RESULTADOS_FOLLOW_UP[0]
  );
  const [tipoAtendimento, setTipoAtendimento] =
    useState<(typeof TIPOS_ATENDIMENTO)[number] | ''>('');
  const [motivoPerda, setMotivoPerda] =
    useState<(typeof MOTIVOS_PERDA)[number] | ''>('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const telefoneRef = useRef<HTMLInputElement>(null);

  const leadSelecionado = existingLeads.find(
    (lead) => lead.id === leadIdSelecionado
  );

  useEffect(() => {
    if (modo === 'novo') telefoneRef.current?.focus();
  }, [modo]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro('');
    setSucesso(false);

    if (modo === 'novo') {
      if (!telefoneValido(telefone)) {
        setErro('Digite o DDD e o número. Ex: 61 99999-9999');
        return;
      }

      const telefoneNormalizado = normalizeTelefone(telefone);
      const jaExiste = existingLeads.some(
        (lead) => normalizeTelefone(lead.telefone) === telefoneNormalizado
      );

      if (jaExiste) {
        setErro(`O número ${formatTelefone(telefoneNormalizado)} já está cadastrado.`);
        return;
      }

      await onAddLead({
        id: crypto.randomUUID(),
        telefone: telefoneNormalizado,
        origem,
        status: 'Lead Novo',
        tipoAtendimento: null,
        motivoPerda: null,
        primeiroContatoSemResposta: false,
        nota: '',
        criadoEm: new Date().toISOString(),
      });

      setTelefone('');
      setOrigem(ORIGENS[0]);
    } else {
      if (!leadSelecionado) {
        setErro('Selecione um lead para registrar o follow-up.');
        return;
      }

      if (resultado === 'Atendimento marcado' && !tipoAtendimento) {
        setErro('Selecione se o atendimento será visita técnica ou reunião online.');
        return;
      }

      await onAddFollowUp({
        id: crypto.randomUUID(),
        leadId: leadSelecionado.id,
        resultado,
        tipoAtendimento:
          resultado === 'Atendimento marcado' ? tipoAtendimento || null : null,
        motivoPerda: resultado === 'Perdido' ? motivoPerda || null : null,
        criadoEm: new Date().toISOString(),
      });

      setLeadIdSelecionado('');
      setResultado(RESULTADOS_FOLLOW_UP[0]);
      setTipoAtendimento('');
      setMotivoPerda('');
    }

    setSucesso(true);
    window.setTimeout(() => setSucesso(false), 2000);
  }

  return (
    <form className="lead-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="modo-cadastro">Tipo de registro</label>
        <select
          id="modo-cadastro"
          value={modo}
          onChange={(event) => {
            setModo(event.target.value as typeof modo);
            setErro('');
          }}
        >
          <option value="novo">Lead novo</option>
          <option value="follow-up">Follow-up</option>
        </select>
      </div>

      {modo === 'novo' ? (
        <>
          <div className="form-field">
            <label htmlFor="telefone">Telefone (com DDD)</label>
            <input
              id="telefone"
              ref={telefoneRef}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={telefone}
              onChange={(event) => {
                setTelefone(soDigitos(event.target.value));
                setErro('');
              }}
              placeholder="Ex: 61999999999"
              className={erro ? 'input-erro' : undefined}
            />
            {telefoneValido(telefone) && (
              <p className="field-hint">{formatTelefone(telefone)}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="origem">Origem</label>
            <select
              id="origem"
              value={origem}
              onChange={(event) =>
                setOrigem(event.target.value as (typeof ORIGENS)[number])
              }
            >
              {ORIGENS.map((opcao) => (
                <option key={opcao} value={opcao}>{opcao}</option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <>
          <div className="form-field">
            <label htmlFor="lead-existente">Lead</label>
            <select
              id="lead-existente"
              value={leadIdSelecionado}
              onChange={(event) => setLeadIdSelecionado(event.target.value)}
            >
              <option value="">Selecione um lead</option>
              {existingLeads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {formatTelefone(lead.telefone)} — {lead.origem ?? 'Origem não informada'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="resultado-follow-up">Resultado do follow-up</label>
            <select
              id="resultado-follow-up"
              value={resultado}
              onChange={(event) =>
                setResultado(event.target.value as ResultadoFollowUp)
              }
            >
              {RESULTADOS_FOLLOW_UP.map((opcao) => (
                <option key={opcao} value={opcao}>{opcao}</option>
              ))}
            </select>
          </div>

          {resultado === 'Atendimento marcado' && (
            <div className="form-field">
              <label htmlFor="tipo-atendimento">Tipo de atendimento</label>
              <select
                id="tipo-atendimento"
                value={tipoAtendimento}
                onChange={(event) =>
                  setTipoAtendimento(
                    event.target.value as (typeof TIPOS_ATENDIMENTO)[number] | ''
                  )
                }
                required
              >
                <option value="">Selecione</option>
                {TIPOS_ATENDIMENTO.map((opcao) => (
                  <option key={opcao} value={opcao}>{opcao}</option>
                ))}
              </select>
            </div>
          )}

          {resultado === 'Perdido' && (
            <div className="form-field">
              <label htmlFor="motivo-perda">Motivo da perda (opcional)</label>
              <select
                id="motivo-perda"
                value={motivoPerda}
                onChange={(event) =>
                  setMotivoPerda(event.target.value as (typeof MOTIVOS_PERDA)[number] | '')
                }
              >
                <option value="">Sem motivo informado</option>
                {MOTIVOS_PERDA.map((opcao) => (
                  <option key={opcao} value={opcao}>{opcao}</option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      {erro && <p className="field-error">⚠ {erro}</p>}
      {sucesso && (
        <p className="field-success">
          ✓ {modo === 'novo' ? 'Lead cadastrado!' : 'Follow-up registrado!'}
        </p>
      )}

      <button type="submit" className="btn-primary">
        {modo === 'novo' ? 'Adicionar lead' : 'Registrar follow-up'}
      </button>
    </form>
  );
}