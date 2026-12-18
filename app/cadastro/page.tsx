import { AuthShell } from "@/components/auth/auth-shell";
import { CadastroForm } from "@/components/auth/cadastro-form";

export default function CadastroPage() {
  return (
    <AuthShell
      titulo="Criar sua conta"
      subtitulo="Suas viagens e seus gastos ficam visíveis apenas para você."
      rodapeTexto="Já tem uma conta?"
      rodapeLinkTexto="Entrar"
      rodapeHref="/login"
    >
      <CadastroForm />
    </AuthShell>
  );
}
