import type { RESULTADOS_FOLLOW_UP } from '../constants/leadOptions';
import type { MotivoPerdas, TipoAtendimento } from './lead';

export type ResultadoFollowUp = (typeof RESULTADOS_FOLLOW_UP)[number];

export interface FollowUp {
  id: string;
  leadId: string;
  resultado: ResultadoFollowUp;
  tipoAtendimento: TipoAtendimento | null;
  motivoPerda: MotivoPerdas | null;
  criadoEm: string;
}