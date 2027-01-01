import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail } from 'lucide-react';
import { useForgotPassword } from '@/api/hooks';
import { Banner, Button, Field, Input } from '@/components/ui';
import { forgotSchema } from './schemas';

const NOT_READY = new Set(['EMAIL_NOT_CONFIGURED', 'FEATURE_UNAVAILABLE', 'NOT_FOUND']);

export function ForgotPassword({ onBack }) {
  const forgot = useForgotPassword();
  const { register, handleSubmit, getValues, formState: { errors } } = useForm({ resolver: zodResolver(forgotSchema) });
  const submit = handleSubmit(({ email }) => forgot.mutate(email));
  const notReady = forgot.isError && (NOT_READY.has(forgot.error.code) || forgot.error.status === 404);
  return (
    <>
      <h1 className="text-[30px]">Reset your password</h1>
      {forgot.isSuccess ? (
        <Banner tone="success" className="mb-4">If {getValues('email')} has an account, a reset link is on its way. It works for 30 minutes. Check your spam folder too.</Banner>
      ) : (
        <form onSubmit={submit} noValidate>
          <p className="mb-5 text-muted">We will email you a link to choose a new one.</p>
          <Field label="Email" error={errors.email?.message}>
            {(a) => <Input {...a} icon={Mail} type="email" autoComplete="email" placeholder="you@college.edu" {...register('email')} />}
          </Field>
          {forgot.isError && <Banner tone="danger" className="mb-3">{notReady ? 'We can’t send reset emails yet. If you signed up with Google or GitHub, go back and use that button.' : forgot.error.message}</Banner>}
          <Button type="submit" size="lg" block loading={forgot.isPending}>Send reset link</Button>
        </form>
      )}
      <Button variant="ghost" className="mt-3 w-full" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back to log in</Button>
    </>
  );
}
