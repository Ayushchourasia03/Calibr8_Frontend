import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Code2, Globe, Mail } from 'lucide-react';
import { useRequestCode, useVerifyCode } from '@/api/hooks';
import { Banner, Button, Card, Field, IconBox, Input, Modal, Tabs } from '@/components/ui';
import { codeSchema, emailSchema, signupSchema } from './schemas';

function SocialButtons() {
  // Social login redirects to the API's OAuth start URL (Google is a stretch item in Roadmap P1).
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Button variant="ghost" href={`${import.meta.env?.VITE_API_BASE_URL ?? ''}/auth/google`}><Globe size={18} aria-hidden="true" /> Google</Button>
      <Button variant="ghost" href={`${import.meta.env?.VITE_API_BASE_URL ?? ''}/auth/github`}><Code2 size={18} aria-hidden="true" /> GitHub</Button>
    </div>
  );
}

function EmailForm({ mode, onSent }) {
  const request = useRequestCode();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(mode === 'signup' ? signupSchema : emailSchema) });
  const submit = handleSubmit(async ({ email, name }) => {
    await request.mutateAsync({ email });
    onSent({ email, name });
  });
  return (
    <form onSubmit={submit} noValidate>
      {mode === 'signup' && (
        <Field label="Name" error={errors.name?.message}>{(a) => <Input {...a} autoComplete="name" placeholder="Your name" {...register('name')} />}</Field>
      )}
      <Field label="Email" error={errors.email?.message} hint="We send a one-time code. Passwords are optional.">
        {(a) => <Input {...a} icon={Mail} type="email" autoComplete="email" placeholder="you@college.edu" {...register('email')} />}
      </Field>
      {mode === 'signup' && (
        <div className="mb-4">
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" className="size-4 accent-accent" {...register('terms')} /> I agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy policy</Link>.
          </label>
          {errors.terms && <p role="alert" className="mt-1 text-xs text-danger">{errors.terms.message}</p>}
        </div>
      )}
      {request.isError && <Banner tone="danger" className="mb-3">{request.error.message}</Banner>}
      <Button type="submit" size="lg" block loading={request.isPending}>Send code <ArrowRight size={18} aria-hidden="true" /></Button>
    </form>
  );
}

function OtpDialog({ email, onClose }) {
  const verify = useVerifyCode();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const refs = useRef([]);
  const { setValue, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } });
  useEffect(() => setValue('code', digits.join('')), [digits, setValue]);

  const onChange = (i, v) => {
    const clean = v.replace(/\D/g, '');
    if (clean.length > 1) {
      // pasted the whole code
      const next = clean.slice(0, 6).padEnd(6, ' ').split('').map((c) => c.trim());
      setDigits(next);
      refs.current[Math.min(5, clean.length)]?.focus();
      return;
    }
    setDigits((d) => d.map((x, j) => (j === i ? clean : x)));
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };
  const onKey = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };
  const submit = handleSubmit(async ({ code }) => {
    const res = await verify.mutateAsync({ email, code });
    navigate(res.onboarded ? params.get('next') || '/today' : '/onboarding', { replace: true });
  });

  return (
    <Modal open onClose={onClose} title="Check your email" footer={<><Button variant="ghost" onClick={onClose}>Change email</Button><Button onClick={submit} loading={verify.isPending}>Verify and continue</Button></>}>
      <IconBox grad size="lg" className="mb-3"><Mail size={22} aria-hidden="true" /></IconBox>
      <p className="text-muted">We sent a 6-digit code to <b className="text-fg">{email}</b>. It expires in 10 minutes.</p>
      <form onSubmit={submit}>
        <fieldset className="my-4 flex gap-2">
          <legend className="sr-only">One-time code</legend>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${i + 1}`}
              onChange={(e) => onChange(i, e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              className="h-14 w-12 rounded-sm border border-line-strong bg-card-2 text-center font-mono text-[22px] font-bold focus:border-accent focus:ring-4 focus:ring-accent/20 focus:outline-none"
            />
          ))}
        </fieldset>
        <button type="submit" hidden />
      </form>
      {(errors.code || verify.isError) && <Banner tone="danger">{errors.code?.message ?? verify.error.message}</Banner>}
      <p className="mt-3 text-[13px] text-muted">In the mock API any 6 digits work.</p>
    </Modal>
  );
}

export function AuthPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'login' ? 'login' : 'signup';
  const [sentTo, setSentTo] = useState(null);
  return (
    <div className="grid min-h-[calc(100vh-90px)] place-items-center px-4 py-8">
      <Card className="w-[min(460px,100%)] animate-rise">
        <Tabs
          label="Sign up or log in"
          value={mode}
          onChange={(m) => setParams(m === 'login' ? { mode: 'login' } : {}, { replace: true })}
          tabs={[
            {
              id: 'signup',
              label: 'Sign up',
              content: (
                <>
                  <h1 className="text-[30px] text-grad">Create your account</h1>
                  <p className="text-muted">No entry test. You will get your first question in under a minute.</p>
                  <SocialButtons />
                  <Divider />
                  <EmailForm mode="signup" onSent={({ email }) => setSentTo(email)} />
                </>
              ),
            },
            {
              id: 'login',
              label: 'Log in',
              content: (
                <>
                  <h1 className="text-[30px] text-grad">Welcome back</h1>
                  <p className="text-muted">Your daily question is waiting.</p>
                  <SocialButtons />
                  <Divider />
                  <EmailForm mode="login" onSent={({ email }) => setSentTo(email)} />
                </>
              ),
            },
          ]}
        />
      </Card>
      {sentTo && <OtpDialog email={sentTo} onClose={() => setSentTo(null)} />}
    </div>
  );
}

function Divider() {
  return <div className="my-4 flex items-center gap-3 text-[13px] text-subtle before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with email</div>;
}
