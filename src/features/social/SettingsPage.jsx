import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router';
import { AccessibilityIcon, Building2, Check, Database, Download, Eye, LogOut, Mail, Moon, Sparkles, Sun, Trash2, User } from 'lucide-react';
import { useLogout, useMe, useUpdateMe, useVerifyCollege } from '@/api/hooks';
import { LANGUAGES } from '@/config';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Card, CardHead, Field, Input, List, PageHeader, PageSkeleton, Segmented, Select, Tag, Toggle, useToast } from '@/components/ui';

const accountSchema = z.object({
  name: z.string().trim().min(2, 'At least 2 characters'),
  handle: z.string().trim().regex(/^[a-z0-9_]{3,20}$/, '3–20 lowercase letters, numbers or _'),
  email: z.string().email('Enter a valid email'),
  preferredLanguage: z.string(),
});
const collegeSchema = z.object({ email: z.string().email('Enter your institutional email').refine((e) => /\.(edu|ac)(\.[a-z]{2})?$|\.edu\.in$|\.ac\.in$/.test(e), 'Use your college email (for example name@college.ac.in)') });

function Row({ title, meta, children }) {
  return <div className="flex w-full flex-wrap items-center gap-3"><div className="min-w-[200px] grow"><b>{title}</b>{meta && <div className="text-[13px] text-muted">{meta}</div>}</div>{children}</div>;
}

export function SettingsPage() {
  const me = useMe().data;
  const update = useUpdateMe();
  const verify = useVerifyCollege();
  const logout = useLogout();
  const navigate = useNavigate();
  const toast = useToast();
  const { theme, setTheme, followsSystem, followSystem } = useTheme();
  const account = useForm({ resolver: zodResolver(accountSchema), values: me && { name: me.name, handle: me.handle, email: me.email, preferredLanguage: me.preferredLanguage } });
  const college = useForm({ resolver: zodResolver(collegeSchema), values: me && { email: me.college.email } });
  if (!me) return <PageSkeleton />;
  const set = (patch, msg = 'Saved') => update.mutate(patch, { onSuccess: () => toast(msg) });
  const nav = [['account', User, 'Account'], ['privacy', Eye, 'Privacy'], ['college', Building2, 'College'], ['access', AccessibilityIcon, 'Strict mode and accessibility'], ['appearance', Sparkles, 'Appearance'], ['notify', Mail, 'Notifications'], ['data', Database, 'Your data']];

  return (
    <>
      <PageHeader crumbs={[['Profile', '/profile'], ['Settings']]} title="Settings" />
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card as="nav" pad="sm" aria-label="Settings sections" className="lg:sticky lg:top-[94px]">
          <ul className="m-0 list-none p-0">{nav.map(([id, I, l]) => <li key={id} className="m-0"><a href={`#${id}`} className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm font-medium text-fg no-underline hover:bg-fill"><I size={16} aria-hidden="true" />{l}</a></li>)}</ul>
        </Card>
        <div className="flex flex-col gap-4">
          <Card id="account">
            <CardHead title="Account" />
            <form onSubmit={account.handleSubmit((v) => set(v, 'Account updated'))} noValidate>
              <div className="grid gap-x-4 md:grid-cols-2">
                <Field label="Name" error={account.formState.errors.name?.message}>{(a) => <Input {...a} {...account.register('name')} />}</Field>
                <Field label="Username" error={account.formState.errors.handle?.message} hint={`calibr8.app/u/${account.watch('handle') ?? ''}`}>{(a) => <Input {...a} {...account.register('handle')} />}</Field>
                <Field label="Email" error={account.formState.errors.email?.message}>{(a) => <Input {...a} type="email" {...account.register('email')} />}</Field>
                <Field label="Preferred language">{(a) => <Select {...a} {...account.register('preferredLanguage')}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</Select>}</Field>
              </div>
              <div className="flex justify-end"><Button type="submit" loading={update.isPending} disabled={!account.formState.isDirty}>Save changes</Button></div>
            </form>
          </Card>

          <Card id="privacy">
            <CardHead title="Privacy" />
            <List>
              <Row title="Public profile" meta="Anyone with the link can see your tier, stats and badges."><Toggle srOnlyLabel label="Public profile" checked={me.publicProfile} onChange={(v) => set({ publicProfile: v })} /></Row>
              <Row title="Show my name on leaderboards" meta="When off, your rank still counts for your college."><Toggle srOnlyLabel label="Show on leaderboards" checked={me.showOnBoards} onChange={(v) => set({ showOnBoards: v })} /></Row>
            </List>
          </Card>

          <Card id="college">
            <CardHead title="College">{me.college.verified ? <Tag tone="ok"><Check size={12} aria-hidden="true" /> Verified</Tag> : <Tag tone="warn">Not verified</Tag>}</CardHead>
            <p className="text-[13px] text-muted">Verified by an institutional email so college boards stay trustworthy. Until verified you appear on global and national boards only.</p>
            <form onSubmit={college.handleSubmit(async ({ email }) => { await verify.mutateAsync(email); toast('We sent a code to your college email'); })} className="flex flex-wrap items-start gap-2" noValidate>
              <Field className="mb-0 min-w-[260px] grow" label="Institutional email" error={college.formState.errors.email?.message}>{(a) => <Input {...a} {...college.register('email')} />}</Field>
              <Button type="submit" variant="ghost" className="mt-6" loading={verify.isPending}>Send code</Button>
            </form>
          </Card>

          <Card id="access">
            <CardHead title="Strict mode and accessibility" />
            <List>
              <Row title="Accommodation" meta="For assistive technology or other genuine needs. Changes how the guard compares typing rhythm. Recorded on each attempt."><Toggle srOnlyLabel label="Accommodation" checked={me.accommodation} onChange={(v) => set({ accommodation: v })} /></Row>
              <Row title="Strict-mode consent" meta={me.strictConsentAt ? `Given on ${new Date(me.strictConsentAt).toLocaleDateString('en-IN')}.` : 'Not given yet. You will be asked before your first strict attempt.'}>{me.strictConsentAt && <Button size="sm" variant="ghost" onClick={() => set({ strictConsentAt: null }, 'Consent withdrawn')}>Withdraw</Button>}</Row>
            </List>
          </Card>

          <Card id="appearance">
            <CardHead title="Appearance" />
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Theme" value={followsSystem ? 'system' : theme} onChange={(v) => (v === 'system' ? followSystem() : setTheme(v))}
                options={[{ value: 'dark', label: <><Moon size={14} aria-hidden="true" /> Dark</> }, { value: 'light', label: <><Sun size={14} aria-hidden="true" /> Light</> }, { value: 'system', label: 'System' }]} />
              <Button variant="ghost" to="/store"><Sparkles size={16} aria-hidden="true" /> Themes in the Store</Button>
            </div>
            <p className="mt-3 mb-0 text-[13px] text-muted">Motion follows your system's reduce-motion setting.</p>
          </Card>

          <Card id="notify">
            <CardHead title="Notifications" />
            <List>
              <Row title="Daily reminder" meta="One email if your daily question is not done by 8 pm."><Toggle srOnlyLabel label="Daily reminder" defaultChecked /></Row>
              <Row title="Revision due"><Toggle srOnlyLabel label="Revision due" /></Row>
            </List>
          </Card>

          <Card id="data" variant="danger">
            <CardHead title="Your data" />
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost"><Download size={16} aria-hidden="true" /> Export my data</Button>
              <Button variant="danger"><Trash2 size={16} aria-hidden="true" /> Delete account</Button>
              <span className="grow" />
              <Button variant="ghost" loading={logout.isPending} onClick={async () => { await logout.mutateAsync(); navigate('/', { replace: true }); }}><LogOut size={16} aria-hidden="true" /> Log out</Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
