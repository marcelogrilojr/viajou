import "server-only";
import type {createClient} from "@/lib/supabase/server";
import type {Uso} from "@/lib/ia/gerar";
import {identificarModelo} from "@/lib/ia/modelo";

export function controle(db:Awaited<ReturnType<typeof createClient>>, viagem:string) {
  return {
    reservar(interesses:string[],estilo:string) {
      return db.rpc("reservar_geracao",{p_viagem:viagem,p_interesses:interesses,p_estilo:estilo});
    },
    liberar(reserva:string) {
      return db.from("viagens").update({geracao_ia_ate:null})
        .eq("id",viagem).eq("geracao_ia_ate",reserva);
    },
    async registrar(uso:Uso) {
      const {error}=await db.from("geracoes_ia").insert({viagem_id:viagem,...identificarModelo(),...uso});
      if (error) throw Error("Falha no registro");
    }
  };
}
