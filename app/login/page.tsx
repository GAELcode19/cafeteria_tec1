import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { loginAction } from "@/app/actions/auth";
import { allowedEmailDomain } from "@/lib/auth-core";

export const metadata: Metadata = { title: "Entrar" };

const GOOGLE_ERRORS: Record<string, string> = {
  domain: `Solo puedes entrar con tu cuenta institucional (@${allowedEmailDomain()}).`,
  not_configured: "El acceso con Google todavía no está configurado.",
  error: "No se completó el acceso con Google.",
  invalid_state: "El acceso con Google venció. Inténtalo de nuevo.",
  failed: "No pudimos verificar tu cuenta de Google. Inténtalo de nuevo.",
};

async function GoogleError({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { oauth } = await searchParams;
  const message = typeof oauth === "string" ? GOOGLE_ERRORS[oauth] : undefined;
  if (!message) return null;
  return (
    <p role="alert" className="mb-4 text-sm font-medium text-danger">
      {message}
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto max-w-sm">
      <h1 className="mb-4 text-2xl font-bold">Entrar</h1>
      <Suspense>
        <GoogleError searchParams={searchParams} />
      </Suspense>
      <AuthForm action={loginAction} mode="login" />
      <p className="mt-4 text-center text-sm text-muted">
        ¿Primera vez?{" "}
        <Link href="/registro" className="font-medium text-brand underline">
          Crea tu cuenta
        </Link>
      </p>
    </main>
  );
}
