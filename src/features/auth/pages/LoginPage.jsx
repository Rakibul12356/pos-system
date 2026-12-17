import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Store } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useLogin } from '../hooks/useAuth';
import { t } from '@/config/strings';
import { env } from '@/config/env';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const DEMO = [
  { label: t.auth.demoAdmin, email: 'admin@dokaan.local', password: 'admin123', tone: 'primary' },
  {
    label: t.auth.demoManager,
    email: 'manager@dokaan.local',
    password: 'manager123',
    tone: 'secondary',
  },
  {
    label: t.auth.demoCashier,
    email: 'cashier@dokaan.local',
    password: 'cashier123',
    tone: 'secondary',
  },
];

export default function LoginPage() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4">
      <div className="pointer-events-none absolute -right-16 top-16 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -left-10 bottom-8 h-56 w-56 rounded-full bg-sky-200/30 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{env.appName}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.auth.loginSubtitle}</p>
        </div>

        <div className="mb-5 grid gap-2">
          {DEMO.map((d) => (
            <Button
              key={d.email}
              variant={d.tone === 'primary' ? 'primary' : 'secondary'}
              disabled={login.isPending}
              onClick={() => login.mutate({ email: d.email, password: d.password })}
            >
              {d.label}
            </Button>
          ))}
        </div>

        <div className="relative my-4 text-center text-xs text-slate-400">
          <span className="bg-white px-2">or</span>
          <div className="absolute inset-x-0 top-1/2 -z-10 border-t border-slate-200" />
        </div>

        <form className="space-y-3" onSubmit={handleSubmit((values) => login.mutate(values))}>
          <Input
            label={t.auth.email}
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label={t.auth.password}
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? t.common.loading : t.auth.login}
          </Button>
        </form>
      </div>
    </div>
  );
}
