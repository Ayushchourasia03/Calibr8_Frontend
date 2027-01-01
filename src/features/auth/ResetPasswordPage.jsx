import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useResetPassword } from '@/api/hooks';
import { Banner, Button, Card, Field, useToast } from '@/components/ui';
import { LogoMark } from '@/components/layout/Logo';
import { PasswordInput } from './PasswordInput';
import { resetSchema } from './schemas';

/** Opened from the emailed link. The token sits after "#", so it never reaches a server log. */
export function ResetPasswordPage() {
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const reset = useResetPassword();
  const [token] = useState(() => new URLSearchParams(hash.slice(1)).get('token'));
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(resetSchema) });
  // out of the address bar and the history once it has been read
  useEffect(() => { if (hash) navigate(pathname, { replace: true }); }, [hash, pathname, navigate]);
  const submit = handleSubmit(async ({ password }) => {
    const res = await reset.mutateAsync({ token, password }).catch(() => null); // the banner shows the reason
    if (!res) return;
    toast('Password changed. Log in with the new one.');
    navigate('/auth?mode=login', { replace: true });
  });
  const dead = !token || reset.error?.code === 'RESET_LINK_INVALID';
  return (
    <div className="flex min-h-[calc(100vh-90px)] flex-col items-center justify-center px-4 py-8">
      <LogoMark size={52} className="mb-5" title="Calibr8" />
      <Card className="w-[min(460px,100%)]">
        {dead ? (
          <>
            <h1 className="text-[30px]">This link no longer works</h1>
            <p className="mb-5 text-muted">Reset links work once, for 30 minutes. Ask for a new one and use the latest email.</p>
            <Button block to="/auth?mode=login&forgot=1">Send a new link</Button>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <h1 className="text-[30px]">Choose a new password</h1>
            <p className="mb-5 text-muted">This also signs you out on every device.</p>
            <Field label="New password" error={errors.password?.message} hint={errors.password ? undefined : 'At least 8 characters. Avoid common passwords.'}>
              {(a) => <PasswordInput {...a} autoComplete="new-password" field={register('password')} />}
            </Field>
            {reset.isError && <Banner tone="danger" className="mb-3">{reset.error.message}</Banner>}
            <Button type="submit" size="lg" block loading={reset.isPending}>Save password <ArrowRight size={18} aria-hidden="true" /></Button>
          </form>
        )}
      </Card>
    </div>
  );
}
