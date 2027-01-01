import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router';
import { Building2, Code2, Globe, KeyRound, Link2, LogOut, Moon, ShieldCheck, Sparkles, Sun, Trash2, Unlink, User } from 'lucide-react';
import { useChangePassword, useDeleteAccount, useGithubProfile, useLogout, useLogoutAll, useMe, useRefreshGithubProfile, useUnlinkGithubProfile, useUpdateMe } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { LANGUAGES } from '@/config';
import { startGithubProfileLink } from '@/lib/oauth';
import { useTheme } from '@/theme/ThemeProvider';
import { Banner, Button, Card, CardHead, Field, Input, List, Modal, PageHeader, PageSkeleton, Segmented, Select, Toggle, Tag, useToast } from '@/components/ui';

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(60, 'At most 60 characters'),
  preferredLanguage: z.string(),
});
const academicSchema = z.object({
  college: z.string().trim().max(120, 'At most 120 characters'),
  branch: z.string().trim().max(80, 'At most 80 characters'),
  batch: z.string().trim().max(20, 'At most 20 characters'),
  state: z.string().trim().max(60, 'At most 60 characters'),
  country: z.string().trim().max(60, 'At most 60 characters'),
});
const passwordSchema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: z.string().min(8, 'At least 8 characters'), confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'The passwords do not match' });

function Row({ title, meta, children }) {
  return <div className="flex w-full flex-wrap items-center gap-3"><div className="min-w-[200px] grow"><b>{title}</b>{meta && <div className="text-[13px] text-muted">{meta}</div>}</div>{children}</div>;
}

function DeleteAccount({ open, onClose, mayLackPassword }) {
  const del = useDeleteAccount();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const ready = confirm === 'DELETE' && (mayLackPassword || password);
  return (
    <Modal open={open} onClose={onClose} title="Delete your account?"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" disabled={!ready} loading={del.isPending} onClick={async () => { await del.mutateAsync({ password }); navigate('/', { replace: true }); }}>Delete forever</Button></>}>
      <p className="text-muted">This removes your submissions, score, coins, themes and streak. It cannot be undone.</p>
      <Field label="Your password" hint={mayLackPassword ? 'Leave empty if you signed up with Google or GitHub. Then you must have signed in within the last 15 minutes.' : undefined}>{(a) => <Input {...a} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
      <Field label='Type "DELETE" to confirm'>{(a) => <Input {...a} value={confirm} onChange={(e) => setConfirm(e.target.value)} />}</Field>
      {del.isError && <Banner tone="danger">{del.error.message}</Banner>}
    </Modal>
  );
}

export function SettingsPage() {
  const me = useMe().data;
  const update = useUpdateMe();
  const logout = useLogout();
  const logoutAll = useLogoutAll();
  const changePassword = useChangePassword();
  const githubProfile = useGithubProfile();
  const refreshGithubProfile = useRefreshGithubProfile();
  const unlinkGithubProfile = useUnlinkGithubProfile();
  const navigate = useNavigate();
  const toast = useToast();
  const { theme, setTheme, followsSystem, followSystem, motionOn, lessMotion, setMotion } = useTheme();
  const [deleting, setDeleting] = useState(false);
  const [linking, setLinking] = useState(false);
  const account = useForm({ resolver: zodResolver(accountSchema), values: me && { name: me.name, preferredLanguage: me.preferredLanguage } });
  const academic = useForm({ resolver: zodResolver(academicSchema), values: me && { college: me.college?.name ?? '', branch: me.branch ?? '', batch: me.batch ?? '', state: me.state ?? '', country: me.country ?? '' } });
  const pw = useForm({ resolver: zodResolver(passwordSchema) });
  if (!me) return <PageSkeleton />;

  const save = (patch, msg) => update.mutateAsync(patch).then(() => toast(msg));
  const reauthorizeGithub = async () => {
    setLinking(true);
    try {
      await startGithubProfileLink();
    } catch (e) {
      setLinking(false);
      toast(e.message, { tone: 'danger' });
    }
  };
  const github = me.socialAccounts?.find((a) => a.provider === 'github');
  const importedGithub = githubProfile.data?.extra;
  const canRefreshGithub = !!importedGithub || !!githubProfile.data?.lastError;
  const githubConnected = !!github || !!githubProfile.data;
  const google = me.socialAccounts?.find((a) => a.provider === 'google');
  const nav = [['account', User, 'Account'], ['college', Building2, 'College'], ['connections', Link2, 'Connected accounts'], ['security', KeyRound, 'Password and sessions'], ['appearance', Sparkles, 'Appearance'], ['data', LogOut, 'Log out or delete']];

  return (
    <>
      <PageHeader crumbs={[['Profile', '/profile'], ['Settings']]} title="Settings" />
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card as="nav" pad="sm" aria-label="Settings sections" className="lg:sticky lg:top-[94px]">
          <ul className="m-0 list-none p-0 max-lg:flex max-lg:overflow-x-auto max-lg:[scrollbar-width:none]">{nav.map(([id, I, l]) => <li key={id} className="m-0"><a href={`#${id}`} className="flex items-center gap-2.5 rounded-sm px-3 py-2.5 text-sm font-medium whitespace-nowrap text-fg no-underline transition-colors hover:bg-fill"><I size={16} aria-hidden="true" />{l}</a></li>)}</ul>
        </Card>
        <div className="flex flex-col gap-4">
          <Card id="account">
            <CardHead title="Account" />
            <form onSubmit={account.handleSubmit((v) => save(v, 'Account updated'))} noValidate>
              <div className="grid gap-x-4 md:grid-cols-2">
                <Field label="Name" error={account.formState.errors.name?.message}>{(a) => <Input {...a} autoComplete="name" {...account.register('name')} />}</Field>
                <Field label="Email" hint="Your email cannot be changed.">{(a) => <Input {...a} type="email" value={me.email} readOnly disabled />}</Field>
                <Field label="Preferred language" hint="The editor opens in this language.">{(a) => <Select {...a} {...account.register('preferredLanguage')}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</Select>}</Field>
              </div>
              {update.isError && <Banner tone="danger" className="mb-3">{update.error.message}</Banner>}
              <div className="flex justify-end"><Button type="submit" loading={update.isPending} disabled={!account.formState.isDirty}>Save changes</Button></div>
            </form>
          </Card>

          <Card id="college">
            <CardHead title="College and location" sub="Used for the college, state, batch and India leaderboards." />
            <form onSubmit={academic.handleSubmit((v) => save(v, 'Saved'))} noValidate>
              <div className="grid gap-x-4 md:grid-cols-2">
                <Field label="College" error={academic.formState.errors.college?.message}>{(a) => <Input {...a} placeholder="e.g. Sample Institute of Technology" {...academic.register('college')} />}</Field>
                <Field label="Branch" error={academic.formState.errors.branch?.message}>{(a) => <Input {...a} placeholder="e.g. CSE" {...academic.register('branch')} />}</Field>
                <Field label="Batch (graduation year)" error={academic.formState.errors.batch?.message}>{(a) => <Input {...a} placeholder="e.g. 2027" {...academic.register('batch')} />}</Field>
                <Field label="State" error={academic.formState.errors.state?.message}>{(a) => <Input {...a} placeholder="e.g. Maharashtra" {...academic.register('state')} />}</Field>
                <Field label="Country" error={academic.formState.errors.country?.message}>{(a) => <Input {...a} {...academic.register('country')} />}</Field>
              </div>
              <div className="flex justify-end"><Button type="submit" loading={update.isPending} disabled={!academic.formState.isDirty}>Save</Button></div>
            </form>
          </Card>

          <Card id="connections">
            <CardHead title="Connected accounts" />
            <List>
              <Row title={<span className="inline-flex items-center gap-2"><Code2 size={16} aria-hidden="true" /> GitHub</span>} meta={importedGithub ? `Imported as @${githubProfile.data.login} · ${githubProfile.data.lastFetchedAt ? `synced ${new Date(githubProfile.data.lastFetchedAt).toLocaleDateString()}` : 'sync pending'}` : githubProfile.data?.lastError ? `Connected as @${githubProfile.data.login} · latest import failed` : githubConnected ? `Connected as @${github?.username ?? githubProfile.data?.login ?? github?.name ?? 'GitHub user'} · profile import not set up` : 'Connect GitHub to import your public developer profile.'}>
                <div className="flex flex-wrap gap-2">
                  {!githubConnected && <Button size="sm" loading={linking} disabled={USE_MOCKS} onClick={reauthorizeGithub}><Link2 size={14} aria-hidden="true" /> Connect GitHub</Button>}
                  {canRefreshGithub && <Button size="sm" variant="ghost" loading={refreshGithubProfile.isPending} onClick={() => refreshGithubProfile.mutate()}><Link2 size={14} aria-hidden="true" /> {importedGithub ? 'Refresh data' : 'Retry import'}</Button>}
                  {githubConnected && <Button size="sm" variant="ghost" loading={linking} disabled={USE_MOCKS} onClick={reauthorizeGithub}><Link2 size={14} aria-hidden="true" /> Update GitHub access</Button>}
                  {githubConnected && <Button size="sm" variant="ghost" loading={unlinkGithubProfile.isPending} onClick={() => unlinkGithubProfile.mutate(undefined, { onSuccess: () => toast('GitHub unlinked and imported data removed') })}><Unlink size={14} aria-hidden="true" /> Unlink</Button>}
                </div>
              </Row>
              <Row title={<span className="inline-flex items-center gap-2"><Globe size={16} aria-hidden="true" /> Google</span>} meta={google ? `Signed in with ${google.email ?? 'Google'}` : 'Use “Continue with Google” on the sign-in page.'}>
                {google ? <Tag tone="ok">Connected</Tag> : <Tag>Not connected</Tag>}
              </Row>
            </List>
            {githubProfile.isError && <Banner tone="danger" className="mt-3">{githubProfile.error.message}</Banner>}
            {refreshGithubProfile.isError && <Banner tone="danger" className="mt-3">{refreshGithubProfile.error.message}</Banner>}
            {unlinkGithubProfile.isError && <Banner tone="danger" className="mt-3">{unlinkGithubProfile.error.message}</Banner>}
            {githubProfile.data?.lastError && <Banner tone="warn" className="mt-3">The last GitHub sync failed ({githubProfile.data.lastError.code}). Your saved profile is still available; try refreshing again.</Banner>}
            <p className="mt-3 mb-0 text-[13px] text-muted">Calibr8 requests read:user and user:email. It displays public organization memberships and public repositories, without requesting access to private organization memberships or private repository code. Choose “Update GitHub access” to reauthorize without unlinking.</p>
          </Card>

          <Card id="security">
            <CardHead title="Password and sessions" />
            <form onSubmit={pw.handleSubmit(async ({ currentPassword, newPassword }) => { await changePassword.mutateAsync({ currentPassword, newPassword }); pw.reset(); toast('Password changed. Other devices were signed out.'); })} noValidate>
              <div className="grid gap-x-4 md:grid-cols-3">
                <Field label="Current password" error={pw.formState.errors.currentPassword?.message}>{(a) => <Input {...a} type="password" autoComplete="current-password" {...pw.register('currentPassword')} />}</Field>
                <Field label="New password" error={pw.formState.errors.newPassword?.message}>{(a) => <Input {...a} type="password" autoComplete="new-password" {...pw.register('newPassword')} />}</Field>
                <Field label="Repeat new password" error={pw.formState.errors.confirm?.message}>{(a) => <Input {...a} type="password" autoComplete="new-password" {...pw.register('confirm')} />}</Field>
              </div>
              {changePassword.isError && <Banner tone="danger" className="mb-3">{changePassword.error.code === 'NO_PASSWORD_SET' ? 'You signed up with Google or GitHub, so this account has no password.' : changePassword.error.message}</Banner>}
              <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" variant="ghost" loading={logoutAll.isPending} onClick={async () => { await logoutAll.mutateAsync(); navigate('/auth?mode=login', { replace: true }); }}><ShieldCheck size={16} aria-hidden="true" /> Sign out of all devices</Button>
                <Button type="submit" loading={changePassword.isPending}>Change password</Button>
              </div>
            </form>
          </Card>

          <Card id="appearance">
            <CardHead title="Appearance" />
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Theme" value={followsSystem ? 'system' : theme} onChange={(v) => (v === 'system' ? followSystem() : setTheme(v))}
                options={[{ value: 'dark', label: <><Moon size={14} aria-hidden="true" /> Dark</> }, { value: 'light', label: <><Sun size={14} aria-hidden="true" /> Light</> }, { value: 'system', label: 'System' }]} />
              <Button variant="ghost" to="/store"><Sparkles size={16} aria-hidden="true" /> Themes in the Store</Button>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <Toggle label="Background motion" checked={motionOn && !lessMotion} disabled={lessMotion} onChange={setMotion} />
              <p className="mt-1.5 mb-0 text-[13px] text-muted">{lessMotion ? 'Your device asks for reduced motion, so the background keeps still.' : 'Turn this off to keep the background still.'}</p>
            </div>
          </Card>

          <Card id="data">
            <CardHead title="Log out or delete" sub="Deleting removes your submissions, score, coins and streak for good." />
            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="ghost" loading={logout.isPending} onClick={async () => { await logout.mutateAsync().catch(() => {}); navigate('/', { replace: true }); }}><LogOut size={16} aria-hidden="true" /> Log out</Button>
              <Button variant="ghost" className="border-danger/50 text-danger hover:border-danger hover:bg-danger-bg" onClick={() => setDeleting(true)}><Trash2 size={16} aria-hidden="true" /> Delete account</Button>
            </div>
          </Card>
        </div>
      </div>
      <DeleteAccount open={deleting} onClose={() => setDeleting(false)} mayLackPassword={!!me.socialAccounts?.length} />
    </>
  );
}
