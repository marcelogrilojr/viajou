import {hojeNoFuso, listarDias} from "@/lib/datas";
import type {Viagem} from "@/lib/viagens/tipos";

export function diasGerados(v: Viagem, agora = new Date()) {
  const hoje = hojeNoFuso(v.fuso_horario, agora);
  const inicio = hoje > v.data_inicio ? hoje : v.data_inicio;
  return {hoje, dias: inicio > v.data_fim ? [] : listarDias(inicio, v.data_fim)};
}
