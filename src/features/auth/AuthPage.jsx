import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Compass, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useLogin, useRegister } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { Banner, Button, Card, Field, GithubIcon, GoogleIcon, Input, Tabs, useToast } from '@/components/ui';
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
        <Button variant="ghost" loading={busy === 'google'} disabled={!!busy || USE_MOCKS} onClick={() => go('google')}><GoogleIcon /> Google</Button>
        <Button variant="ghost" loading={busy === 'github'} disabled={!!busy || USE_MOCKS} onClick={() => go('github')}><GithubIcon /> GitHub</Button>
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

/** The server needs a name; someone who skips it gets this one until they set theirs in Settings. */
const NO_NAME = 'Learner';

function AuthForm({ mode, onDone }) {
  const login = useLogin();
  const signup = useRegister();
  const m = mode === 'signup' ? signup : login;
  const toast = useToast();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(mode === 'signup' ? signupSchema : loginSchema) });
  const submit = handleSubmit(async ({ name, email, password }) => {
    const res = await m.mutateAsync({ name: name || NO_NAME, email, password }).catch(() => null); // the banner shows the reason
    if (res) onDone(res);
  });
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Email" error={errors.email?.message}>
        {(a) => <Input {...a} icon={Mail} type="email" autoComplete="email" placeholder="you@college.edu" {...register('email')} />}
      </Field>
      <Field label="Password" error={errors.password?.message} hint={mode === 'signup' && !errors.password ? 'At least 8 characters. Avoid common passwords.' : undefined}>
        {(a) => <PasswordInput {...a} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'Create a password' : 'Your password'} field={register('password')} />}
      </Field>
      {mode === 'signup' && (
        <Field label="Name (optional)" error={errors.name?.message} hint="You can add or change it later in Settings.">{(a) => <Input {...a} autoComplete="name" placeholder="What should we call you?" {...register('name')} />}</Field>
      )}
      {mode === 'signup' && (
        <div className="mb-4">
          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" className="mt-0.5 size-4 accent-accent" {...register('terms')} />
            <span>I agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy policy</Link>.</span>
          </label>
          {errors.terms && <p role="alert" className="mt-1 text-xs text-danger">{errors.terms.message}</p>}
        </div>
      )}
      {mode === 'login' && (
        <p className="-mt-2 mb-4 text-right text-[13px]">
          <button type="button" className="cursor-pointer font-semibold text-accent-text" onClick={() => toast('Password reset by email is coming soon. If you signed up with Google or GitHub, use that button above.', { tone: 'info' })}>Forgot password?</button>
        </p>
      )}
      {m.isError && <Banner tone="danger" className="mb-3">{m.error.message}</Banner>}
      <Button type="submit" size="lg" block loading={m.isPending}>{mode === 'signup' ? 'Create account' : 'Log in'} <ArrowRight size={18} aria-hidden="true" /></Button>
    </form>
  );
}

export function AuthPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  // someone sent here from a page of the app most likely has an account
  const mode = params.get('mode') ?? (params.has('next') ? 'login' : 'signup');
  const next = safeNext(params.get('next'));
  const done = (res) => navigate(res?.onboarded ? next : '/onboarding', { replace: true });
  const switchTo = (m) => {
    const n = new URLSearchParams(params);
    n.set('mode', m);
    setParams(n, { replace: true });
  };
  return (
    <div className="flex min-h-[calc(100vh-90px)] flex-col items-center justify-center px-4 py-8">
      <LogoMark size={52} animate className="mb-5 drop-shadow-[0_14px_36px_color-mix(in_srgb,var(--accent)_30%,transparent)]" title="Calibr8" />
      <Card className="w-[min(460px,100%)] animate-rise">
        <Tabs
          label="Sign up or log in"
          value={mode === 'login' ? 'login' : 'signup'}
          onChange={switchTo}
          tabs={[
            {
              id: 'signup',
              label: 'Sign up',
              content: (
                <>
                  <h1 className="text-[30px]">Create your account</h1>
                  <p className="mb-5 text-muted">No entry test. You will get your first question in under a minute.</p>
                  <SocialButtons next={next} />
                  <Divider />
                  <AuthForm mode="signup" onDone={done} />
                </>
              ),
            },
            {
              id: 'login',
              label: 'Log in',
              content: (
                <>
                  <h1 className="text-[30px]">Welcome back</h1>
                  <p className="mb-5 text-muted">Your daily question is waiting.</p>
                  <SocialButtons next={next} />
                  <Divider />
                  <AuthForm mode="login" onDone={done} />
                </>
              ),
            },
          ]}
        />
        <div className="mt-5 border-t border-line pt-4 text-center">
        <Button variant="ghost" to="/problems" className="w-full">
          <Compass size={16} aria-hidden="true" /> Explore as a guest <ArrowRight size={15} aria-hidden="true" />
        </Button>
        <p className="mt-2.5 mb-0 text-[12.5px] text-subtle">Browse every page without an account. You only need one to submit, save progress or buy.</p>
        </div>
      </Card>
    </div>
  );
}

function Divider() {
  return <div className="my-4 flex items-center gap-3 text-[13px] text-subtle before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with email</div>;
}
