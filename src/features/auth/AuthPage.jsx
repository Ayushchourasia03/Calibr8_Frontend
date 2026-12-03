import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Code2, Compass, Eye, EyeOff, Globe, Lock, Mail } from 'lucide-react';
import { useLogin, useRegister } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { Banner, Button, Card, Field, Input, Tabs } from '@/components/ui';
import { safeNext } from '@/lib/auth';
import { startOAuth } from '@/lib/oauth';
import { loginSchema, signupSchema } from './schemas';
import { LogoMark } from '@/components/layout/Logo';

function SocialButtons({ next }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const go = async (provider) => {
    setError(null);
    setBusy(provider);
    try {
      await startOAuth(provider, next);
    } catch (e) {
      setError(e.message);
      setBusy(null);
    }
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="ghost" loading={busy === 'google'} disabled={!!busy || USE_MOCKS} onClick={() => go('google')}><Globe size={18} aria-hidden="true" /> Google</Button>
        <Button variant="ghost" loading={busy === 'github'} disabled={!!busy || USE_MOCKS} onClick={() => go('github')}><Code2 size={18} aria-hidden="true" /> GitHub</Button>
      </div>
      {error && <Banner tone="danger" className="mt-3">{error}</Banner>}
    </>
  );
}

function PasswordInput({ field, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...rest} {...field} icon={Lock} type={show ? 'text' : 'password'} className="pr-11" />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-fill hover:text-fg">
        {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}

function AuthForm({ mode, onDone }) {
  const login = useLogin();
  const signup = useRegister();
  const m = mode === 'signup' ? signup : login;
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(mode === 'signup' ? signupSchema : loginSchema) });
  const submit = handleSubmit(async ({ name, email, password }) => onDone(await m.mutateAsync({ name, email, password })));
  return (
    <form onSubmit={submit} noValidate>
      {mode === 'signup' && (
        <Field label="Name" error={errors.name?.message}>{(a) => <Input {...a} autoComplete="name" placeholder="Your name" {...register('name')} />}</Field>
      )}
      <Field label="Email" error={errors.email?.message}>
        {(a) => <Input {...a} icon={Mail} type="email" autoComplete="email" placeholder="you@college.edu" {...register('email')} />}
      </Field>
      <Field label="Password" error={errors.password?.message} hint={mode === 'signup' ? 'At least 8 characters. Avoid common passwords.' : undefined}>
        {(a) => <PasswordInput {...a} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'Create a password' : 'Your password'} field={register('password')} />}
      </Field>
      {mode === 'signup' && (
        <div className="mb-4">
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" className="size-4 accent-accent" {...register('terms')} /> I agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy policy</Link>.
          </label>
          {errors.terms && <p role="alert" className="mt-1 text-xs text-danger">{errors.terms.message}</p>}
        </div>
      )}
      {m.isError && <Banner tone="danger" className="mb-3">{m.error.message}</Banner>}
      <Button type="submit" size="lg" block loading={m.isPending}>{mode === 'signup' ? 'Create account' : 'Log in'} <ArrowRight size={18} aria-hidden="true" /></Button>
    </form>
  );
}

export function AuthPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const mode = params.get('mode') === 'login' ? 'login' : 'signup';
  const next = safeNext(params.get('next'));
  const done = (res) => navigate(res?.onboarded ? next : '/onboarding', { replace: true });
  const switchTo = (m) => {
    const n = new URLSearchParams(params);
    if (m === 'login') n.set('mode', 'login'); else n.delete('mode');
    setParams(n, { replace: true });
  };
  return (
    <div className="flex min-h-[calc(100vh-90px)] flex-col items-center justify-center px-4 py-8">
      <LogoMark size={52} animate className="mb-5 drop-shadow-[0_14px_36px_rgba(47,139,255,.45)]" title="Calibr8" />
      <Card className="w-[min(460px,100%)] animate-rise">
        <Tabs
          label="Sign up or log in"
          value={mode}
          onChange={switchTo}
          tabs={[
            {
              id: 'signup',
              label: 'Sign up',
              content: (
                <>
                  <h1 className="text-[30px]">Create your account</h1>
                  <p className="text-muted">No entry test. You will get your first question in under a minute.</p>
                  <SocialButtons next={next} />
                  <Divider />
                  <AuthForm mode="signup" onDone={done} />
                  <p className="mt-4 mb-0 text-center text-[13px] text-muted">Already have an account? <button type="button" className="cursor-pointer font-semibold text-accent-text" onClick={() => switchTo('login')}>Log in</button></p>
                </>
              ),
            },
            {
              id: 'login',
              label: 'Log in',
              content: (
                <>
                  <h1 className="text-[30px]">Welcome back</h1>
                  <p className="text-muted">Your daily question is waiting.</p>
                  <SocialButtons next={next} />
                  <Divider />
                  <AuthForm mode="login" onDone={done} />
                  <p className="mt-4 mb-0 text-center text-[13px] text-muted">New here? <button type="button" className="cursor-pointer font-semibold text-accent-text" onClick={() => switchTo('signup')}>Create an account</button></p>
                </>
              ),
            },
          ]}
        />
      </Card>
      <div className="mt-5 w-[min(460px,100%)] animate-rise text-center [animation-delay:.1s]">
        <Button variant="ghost" to="/problems" className="w-full">
          <Compass size={16} aria-hidden="true" /> Explore as a guest <ArrowRight size={15} aria-hidden="true" />
        </Button>
        <p className="mt-2.5 mb-0 text-[12.5px] text-subtle">Browse every page without an account. You only need one to submit, save progress or buy.</p>
      </div>
    </div>
  );
}

function Divider() {
  return <div className="my-4 flex items-center gap-3 text-[13px] text-subtle before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with email</div>;
}
