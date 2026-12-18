import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      titulo="Entrar na sua conta"
      subtitulo="Acompanhe suas viagens, o clima do destino e seus gastos em reais."
      rodapeTexto="Ainda não tem conta?"
      rodapeLinkTexto="Criar conta"
      rodapeHref="/cadastro"
    >
      <LoginForm />
    </AuthShell>
  );
}
