import { useState } from 'react';
import {
  MOTIVOS_PERDA,
  ORIGENS,
  STATUSES,
  TIPOS_ATENDIMENTO,
  statusPrecisaMotivoPerdas,
  statusPrecisaTipoAtendimento,
} from '../constants/leadOptions';
import { formatTelefone, normalizeTelefone, soDigitos } from '../utils/normalizeTelefone';
import type { FollowUp } from '../types/followUp';
import type {
  Lead,
  LeadStatus,
  MotivoPerdas,
  Origem,
  TipoAtendimento,
} from '../types/lead';

interface LeadListProps {
  leads: Lead[];
  followUps?: FollowUp[];
  onStatusChange?: (id: string, status: LeadStatus) => void;
  onOrigemChange?: (id: string, origem: Origem) => void;
  onTipoAtendimentoChange?: (id: string, tipo: TipoAtendimento) => void;
  onMotivoPerdaChange?: (id: string, motivo: MotivoPerdas | null) => void;
  onPrimeiroContatoSemRespostaChange?: (id: string, value: boolean) => void;
  onTelefoneChange?: (
    id: string,
    telefone: string
  ) => { sucesso: boolean; erro?: string } | Promise<{ sucesso: boolean; erro?: string }>;
  onDeleteLead?: (id: string) => void;
  onNotaChange?: (id: string, nota: string) => void;
  isLeadEditavel?: (lead: Lead) => boolean;
}

function IconeLapis() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 20h4l10.5-10.5a2.121 2.121 0 0 0-3-3L5 17v3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconeLixeira() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconeNota() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 4h9l3 3v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9 10h6M9 14h6M9 18h3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

async function copiarTelefone(telefone: string) {
  await navigator.clipboard.writeText(telefone);
}

export function LeadList({
  leads,
  followUps = [],
  onStatusChange,
  onOrigemChange,
  onTipoAtendimentoChange,
  onMotivoPerdaChange,
  onPrimeiroContatoSemRespostaChange,
  onTelefoneChange,
  onDeleteLead,
  onNotaChange,
  isLeadEditavel,
}: LeadListProps) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState('');
  const [erroEdicao, setErroEdicao] = useState('');
  const [notaEditandoId, setNotaEditandoId] = useState<string | null>(null);
  const [valorNota, setValorNota] = useState('');

  if (leads.length === 0) {
    return <p className="empty-state">Nenhum lead cadastrado ainda.</p>;
  }

  function handleExcluir(lead: Lead) {
    if (!onDeleteLead) return;

    const confirmou = window.confirm(
      `Excluir o lead ${formatTelefone(lead.telefone)}? Essa ação não pode ser desfeita.`
    );

    if (confirmou) onDeleteLead(lead.id);
  }

  function iniciarEdicao(lead: Lead) {
    setEditandoId(lead.id);
    setValorEdicao(normalizeTelefone(lead.telefone));
    setErroEdicao('');
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setErroEdicao('');
  }

  async function salvarEdicao(id: string) {
    if (!onTelefoneChange) return;

    const resultado = await Promise.resolve(onTelefoneChange(id, valorEdicao.trim()));

    if (!resultado.sucesso) {
      setErroEdicao(resultado.erro ?? 'Não foi possível salvar.');
      return;
    }

    setEditandoId(null);
    setErroEdicao('');
  }

  function iniciarEdicaoNota(lead: Lead) {
    setNotaEditandoId(lead.id);
    setValorNota(lead.nota ?? '');
  }

  function cancelarEdicaoNota() {
    setNotaEditandoId(null);
  }

  function salvarNota(id: string) {
    onNotaChange?.(id, valorNota.trim());
    setNotaEditandoId(null);
  }

  const temAlgumaColunaAcoes = Boolean(onDeleteLead || onTelefoneChange || onNotaChange);

  return (
    <div className="lead-table-wrapper">
      <div className="lead-table" role="table">
        <div className="lead-table-header" role="row">
          <span role="columnheader">Telefone</span>
          <span role="columnheader">Origem</span>
          <span role="columnheader">Status</span>
          <span role="columnheader">Detalhes</span>
          {temAlgumaColunaAcoes && <span role="columnheader" aria-label="Ações" />}
        </div>

        <div role="rowgroup">
          {leads.map((lead) => {
            const telefoneFormatado = formatTelefone(lead.telefone);
            const precisaTipoAtendimento = statusPrecisaTipoAtendimento(lead.status);
            const precisaMotivo = statusPrecisaMotivoPerdas(lead.status);
            const estaEditando = editandoId === lead.id;
            const editavel = isLeadEditavel ? isLeadEditavel(lead) : true;
            const temColunaAcoes = temAlgumaColunaAcoes && editavel;
            const temNota = Boolean(lead.nota);
            const editandoNota = notaEditandoId === lead.id;
            const historico = followUps
              .filter((followUp) => followUp.leadId === lead.id)
              .sort(
                (a, b) =>
                  new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime()
              );

            return (
              <div key={lead.id}>
                <div className="lead-row" role="row">
                  <div role="cell" className="lead-cell-phone">
                    {estaEditando ? (
                      <div className="edit-telefone">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={valorEdicao}
                          onChange={(event) =>
                            setValorEdicao(soDigitos(event.target.value))
                          }
                          aria-label={`Editar telefone de ${telefoneFormatado}`}
                          autoFocus
                        />
                        {erroEdicao && <p className="field-error">{erroEdicao}</p>}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="telefone-link"
                        onClick={() =>
                          copiarTelefone(normalizeTelefone(lead.telefone))
                        }
                        title="Copiar número"
                      >
                        {telefoneFormatado}
                      </button>
                    )}
                  </div>

                  <div role="cell">
                    {onOrigemChange && editavel ? (
                      <select
                        value={lead.origem ?? ''}
                        onChange={(event) =>
                          onOrigemChange(lead.id, event.target.value as Origem)
                        }
                        aria-label={`Origem do lead ${telefoneFormatado}`}
                        className={lead.origem ? undefined : 'select-pendente'}
                      >
                        <option value="" disabled>Selecionar origem</option>
                        {ORIGENS.map((origem) => (
                          <option key={origem} value={origem}>{origem}</option>
                        ))}
                      </select>
                    ) : (
                      lead.origem ?? '—'
                    )}
                  </div>

                  <div role="cell">
                    {onStatusChange && editavel ? (
                      <select
                        value={lead.status}
                        onChange={(event) =>
                          onStatusChange(lead.id, event.target.value as LeadStatus)
                        }
                        aria-label={`Status do lead ${telefoneFormatado}`}
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    ) : (
                      lead.status
                    )}
                  </div>

                  <div role="cell" className="lead-cell-detalhes">
                    <div className="detalhes-stack">
                      {lead.status === 'Lead Novo' && (
                        <label className="checkbox-label">
                          <input
                            type="checkbox"
                            checked={lead.primeiroContatoSemResposta}
                            disabled={!editavel || !onPrimeiroContatoSemRespostaChange}
                            onChange={(event) =>
                              onPrimeiroContatoSemRespostaChange?.(
                                lead.id,
                                event.target.checked
                              )
                            }
                          />
                          Sem resposta / não atendido
                        </label>
                      )}

                      {precisaTipoAtendimento && (
                        onTipoAtendimentoChange && editavel ? (
                          <select
                            value={lead.tipoAtendimento ?? ''}
                            onChange={(event) =>
                              onTipoAtendimentoChange(
                                lead.id,
                                event.target.value as TipoAtendimento
                              )
                            }
                            aria-label={`Tipo de atendimento do lead ${telefoneFormatado}`}
                            className={
                              lead.tipoAtendimento ? undefined : 'select-pendente'
                            }
                          >
                            <option value="" disabled>Tipo de atendimento</option>
                            {TIPOS_ATENDIMENTO.map((tipo) => (
                              <option key={tipo} value={tipo}>{tipo}</option>
                            ))}
                          </select>
                        ) : (
                          lead.tipoAtendimento && (
                            <span className="detalhe-tag">{lead.tipoAtendimento}</span>
                          )
                        )
                      )}

                      {precisaMotivo && (
                        onMotivoPerdaChange && editavel ? (
                          <select
                            value={lead.motivoPerda ?? ''}
                            onChange={(event) =>
                              onMotivoPerdaChange(
                                lead.id,
                                (event.target.value || null) as MotivoPerdas | null
                              )
                            }
                            aria-label={`Motivo de perda do lead ${telefoneFormatado}`}
                          >
                            <option value="">Motivo de perda (opcional)</option>
                            {MOTIVOS_PERDA.map((motivo) => (
                              <option key={motivo} value={motivo}>{motivo}</option>
                            ))}
                          </select>
                        ) : (
                          lead.motivoPerda && (
                            <span className="detalhe-tag">{lead.motivoPerda}</span>
                          )
                        )
                      )}

                      {historico.map((followUp) => (
                        <span className="detalhe-tag" key={followUp.id}>
                          {new Date(followUp.criadoEm).toLocaleDateString('pt-BR')}
                          {' — '}
                          {followUp.resultado}
                          {followUp.tipoAtendimento
                            ? `: ${followUp.tipoAtendimento}`
                            : ''}
                          {followUp.motivoPerda
                            ? ` — ${followUp.motivoPerda}`
                            : ''}
                        </span>
                      ))}

                      {!precisaTipoAtendimento &&
                        !precisaMotivo &&
                        lead.status !== 'Lead Novo' &&
                        historico.length === 0 &&
                        '—'}
                    </div>
                  </div>

                  {temAlgumaColunaAcoes && (
                    <div role="cell" className="row-actions">
                      {onNotaChange && !estaEditando && (
                        <button
                          type="button"
                          className={`icon-btn ${temNota ? 'icon-btn-active' : ''}`}
                          onClick={() =>
                            editandoNota
                              ? cancelarEdicaoNota()
                              : iniciarEdicaoNota(lead)
                          }
                          aria-label={`Nota do lead ${telefoneFormatado}`}
                          title={temNota ? 'Ver/editar nota' : 'Adicionar nota'}
                        >
                          <IconeNota />
                        </button>
                      )}

                      {temColunaAcoes && !editandoNota && (
                        estaEditando ? (
                          <>
                            <button
                              type="button"
                              className="btn-secondary btn-compact"
                              onClick={() => void salvarEdicao(lead.id)}
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-compact"
                              onClick={cancelarEdicao}
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <>
                            {onTelefoneChange && (
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => iniciarEdicao(lead)}
                                aria-label={`Editar lead ${telefoneFormatado}`}
                                title="Editar"
                              >
                                <IconeLapis />
                              </button>
                            )}
                            {onDeleteLead && (
                              <button
                                type="button"
                                className="icon-btn icon-btn-delete"
                                onClick={() => handleExcluir(lead)}
                                aria-label={`Excluir lead ${telefoneFormatado}`}
                                title="Excluir"
                              >
                                <IconeLixeira />
                              </button>
                            )}
                          </>
                        )
                      )}
                    </div>
                  )}
                </div>

                {editandoNota && (
                  <div className="lead-note-editor">
                    <label htmlFor={`nota-${lead.id}`}>Nota</label>
                    <div className="lead-note-editor-row">
                      <input
                        id={`nota-${lead.id}`}
                        type="text"
                        value={valorNota}
                        onChange={(event) => setValorNota(event.target.value)}
                        placeholder="Ex: prefere contato à tarde"
                        autoFocus
                      />
                      <div className="lead-note-editor-actions">
                        <button
                          type="button"
                          className="btn-secondary btn-compact"
                          onClick={cancelarEdicaoNota}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="btn-primary btn-compact"
                          onClick={() => salvarNota(lead.id)}
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}