import { useState } from 'react';
import { Building2, CalendarDays, Code2, ExternalLink, GitFork, MapPin, RefreshCw, Star } from 'lucide-react';
import { useGithubProfile, useRefreshGithubProfile } from '@/api/hooks';
import { Banner, Button, Card, CardHead, Markdown, Skeleton, Stat, Table, Tag } from '@/components/ui';
import { fmt } from '@/lib/utils';
import { startGithubProfileLink } from '@/lib/oauth';
import { GithubProjectsPanel } from './GithubProjectsPanel';

const DAY_MS = 86_400_000;
const HEAT_TONES = ['bg-heat-0', 'bg-heat-1', 'bg-heat-2', 'bg-heat-3', 'bg-heat-4'];

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function formatDate(value) {
  const timestamp = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleDateString() : 'Not available';
}

function contributionDays(heatmap) {
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end.getTime() - 364 * DAY_MS);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  const days = [];
  for (let time = start.getTime(); time <= end.getTime(); time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push({ date, count: Number(heatmap?.[date]) || 0 });
  }
  return days;
}

function Heatmap({ data }) {
  const days = contributionDays(data);
  const active = days.filter((day) => day.count > 0).length;
  const tone = (count) => (count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4);
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`${active} active contribution days in the last year`}>
        {days.map(({ date, count }) => <i key={date} className={`aspect-square rounded-[3px] ${HEAT_TONES[tone(count)]}`} title={`${date}: ${count} contributions`} />)}
      </div>
    </div>
  );
}

function RepoLink({ repo }) {
  const url = safeHttpUrl(repo.url);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block rounded-md border border-line bg-card-2 p-3.5 text-inherit no-underline transition hover:border-accent/60">
      <span className="flex items-start justify-between gap-3">
        <b className="min-w-0 break-all">{repo.fullName ?? repo.name}</b>
        <ExternalLink size={14} className="shrink-0 text-muted" aria-hidden="true" />
      </span>
      {repo.description && <span className="mt-1.5 block line-clamp-2 text-[13px] text-muted">{repo.description}</span>}
      <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {repo.language && <span>{repo.language}</span>}
        <span className="inline-flex items-center gap-1"><Star size={12} aria-hidden="true" />{fmt(repo.stars ?? 0)}</span>
        <span className="inline-flex items-center gap-1"><GitFork size={12} aria-hidden="true" />{fmt(repo.forks ?? 0)}</span>
        {repo.license && <span>{repo.license}</span>}
      </span>
    </a>
  );
}

function RepositoryList({ repositories }) {
  const [page, setPage] = useState(0);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(repositories.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const shown = repositories.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  return (
    <details className="mt-4 rounded-md border border-line bg-card-2 px-4 py-3">
      <summary className="cursor-pointer font-semibold">All public repositories ({repositories.length})</summary>
      {repositories.length > 0 ? (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {shown.map((repo) => <RepoLink key={repo.fullName} repo={repo} />)}
          </div>
          {pageCount > 1 && <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
            <Button size="sm" variant="ghost" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</Button>
            <span>Page {currentPage + 1} of {pageCount}</span>
            <Button size="sm" variant="ghost" disabled={currentPage + 1 === pageCount} onClick={() => setPage(currentPage + 1)}>Next</Button>
          </div>}
        </>
      ) : <p className="mt-3 mb-0 text-sm text-muted">No public repositories were returned.</p>}
    </details>
  );
}

export function GithubProfileDetails({ data, action }) {
  const statsAvailable = data.stats != null;
  const stats = data.stats ?? {};
  const heatmap = data.heatmap ?? {};
  const extra = data.extra ?? {};
  const statValue = (value) => statsAvailable ? fmt(value ?? 0) : '—';
  const languages = extra.languages ?? [];
  const topRepos = extra.topRepos ?? [];
  const repositories = extra.repos ?? [];
  const perYear = [...(extra.perYear ?? [])].sort((a, b) => b.year - a.year);
  const profileUrl = safeHttpUrl(extra.url);
  const websiteUrl = safeHttpUrl(extra.website);
  const statsToShow = [
    ['Contributions', stats.contributions],
    ['Commits', stats.commits],
    ['Pull requests', stats.pullRequests],
    ['Issues', stats.issues],
    ['Reviews', stats.reviews],
    ['Private contribution count', stats.privateContributions],
  ];

  return (
    <div className="mb-6 grid gap-4">
      <Card>
        <CardHead title="GitHub developer profile" sub={`Imported ${formatDate(data.lastFetchedAt)} · linked ${formatDate(data.linkedAt)}`}>
          {action}
        </CardHead>
        {!statsAvailable && <Banner tone="warn" className="mb-4">GitHub contribution statistics are unavailable in this import. Refresh the profile to retry.</Banner>}
        <div className="flex flex-wrap items-center gap-4">
          {extra.avatar && <img src={extra.avatar} alt="" referrerPolicy="no-referrer" className="size-16 rounded-full border border-line object-cover" />}
          <div className="min-w-0 grow">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-2xl">{extra.name || data.login}</h2>
              <Tag tone="ok"><Code2 size={12} aria-hidden="true" /> Verified GitHub</Tag>
            </div>
            {profileUrl && <a href={profileUrl} target="_blank" rel="noreferrer" className="text-sm text-accent-text">@{data.login}</a>}
            {extra.bio && <p className="mt-2 mb-0 text-sm text-muted">{extra.bio}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              {extra.company && <span className="inline-flex items-center gap-1"><Building2 size={13} aria-hidden="true" />{extra.company}</span>}
              {extra.location && <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" />{extra.location}</span>}
              {extra.joinedAt && <span className="inline-flex items-center gap-1"><CalendarDays size={13} aria-hidden="true" />Joined {formatDate(extra.joinedAt)}</span>}
              {websiteUrl && <a href={websiteUrl} target="_blank" rel="noreferrer" className="text-accent-text">Website</a>}
              {extra.twitter && <a href={`https://twitter.com/${encodeURIComponent(extra.twitter)}`} target="_blank" rel="noreferrer" className="text-accent-text">X / Twitter</a>}
            </div>
          </div>
          {extra.hireable && <Tag tone="accent">Open to opportunities</Tag>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Public repositories', stats.repos],
            ['Forked repositories', stats.forkedRepos],
            ['Followers', stats.followers],
            ['Following', stats.following],
            ['Stars received', stats.stars],
            ['Stars given', stats.starredRepos],
            ['Gists', stats.gists],
            ['Active days', stats.activeDays],
          ].map(([label, value]) => <Stat key={label} label={label} value={statValue(value)} size="sm" />)}
        </div>
      </Card>

      <Card>
        <CardHead title="Contributions" sub={statsAvailable ? `Current streak ${stats.streak ?? 0} days · longest ${stats.longestStreak ?? 0} days` : 'Contribution totals are not available.'} />
        <Heatmap data={heatmap} />
        <p className="mt-2 mb-0 text-xs text-muted">GitHub contribution activity from the last year. Private contributions are counts only; private code and repository contents are not imported.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {statsToShow.map(([label, value]) => <Stat key={label} label={label} value={statValue(value)} size="sm" />)}
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Top repositories" sub="Your most-starred public repositories." />
          {topRepos.length ? <div className="grid gap-2 sm:grid-cols-2">{topRepos.map((repo) => <RepoLink key={repo.fullName} repo={repo} />)}</div> : <p className="m-0 text-sm text-muted">No public repositories to show.</p>}
          <RepositoryList repositories={repositories} />
        </Card>
        <Card>
          <CardHead title="Languages" sub="Calculated from non-fork public repositories." />
          {languages.length ? <div className="space-y-3">{languages.slice(0, 12).map((language) => (
            <div key={language.name}>
              <div className="mb-1 flex justify-between gap-3 text-sm"><span>{language.name}</span><span className="text-muted">{language.percent}%</span></div>
              <div className="h-2 overflow-hidden rounded-pill bg-fill"><div className="h-full rounded-pill" style={{ width: `${Math.min(100, Math.max(0, Number(language.percent) || 0))}%`, backgroundColor: language.color || 'var(--accent)' }} /></div>
            </div>
          ))}</div> : <p className="m-0 text-sm text-muted">No language data available.</p>}
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHead title="Pinned repositories" />
          {extra.pinned?.length ? <div className="grid gap-2 sm:grid-cols-2">{extra.pinned.map((repo) => <RepoLink key={repo.fullName} repo={repo} />)}</div> : <p className="m-0 text-sm text-muted">No pinned repositories.</p>}
        </Card>
        <Card>
          <CardHead title="Organizations and social links" />
          {extra.organizations?.length ? <div className="flex flex-wrap gap-2">{extra.organizations.map((org) => {
            const url = safeHttpUrl(org.url);
            return url && <a key={org.login} href={url} target="_blank" rel="noreferrer" className="rounded-pill border border-line bg-card-2 px-3 py-1.5 text-sm text-inherit no-underline hover:border-accent">{org.name || org.login}</a>;
          })}</div> : <p className="m-0 text-sm text-muted">No public organizations listed.</p>}
          {extra.socialAccounts?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{extra.socialAccounts.map((account) => {
            const url = safeHttpUrl(account.url);
            return url && <a key={`${account.provider}-${account.url}`} href={url} target="_blank" rel="noreferrer" className="text-sm text-accent-text">{account.displayName || account.provider}</a>;
          })}</div>}
          {extra.contributedTo?.repos?.length > 0 && <div className="mt-4 border-t border-line pt-3">
            <p className="mb-2 text-sm font-semibold">Contributed to {fmt(extra.contributedTo.total)} public repositories</p>
            <div className="flex flex-wrap gap-2">{extra.contributedTo.repos.slice(0, 8).map((repo) => {
              const url = safeHttpUrl(repo.url);
              return url && <a key={repo.fullName} href={url} target="_blank" rel="noreferrer" className="text-sm text-accent-text">{repo.fullName}</a>;
            })}</div>
          </div>}
        </Card>
      </div>

      {perYear.length > 0 && <Card>
        <CardHead title="Yearly contribution totals" sub="GitHub-provided contribution history." />
        <Table head={['Year', 'Contributions', 'Commits', 'Pull requests', 'Issues', 'Reviews']}>
          {perYear.map((year) => <tr key={year.year}><td>{year.year}</td><td>{fmt(year.total)}</td><td>{fmt(year.commits)}</td><td>{fmt(year.pullRequests)}</td><td>{fmt(year.issues)}</td><td>{fmt(year.reviews)}</td></tr>)}
        </Table>
      </Card>}

      {extra.profileReadme && <Card>
        <CardHead title="GitHub profile README" />
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Show README</summary>
          <div className="mt-3 max-h-[520px] overflow-auto rounded-md border border-line bg-card-2 p-4">
            <Markdown text={extra.profileReadme} />
          </div>
        </details>
      </Card>}
    </div>
  );
}

export function GithubProfilePanel({ userId }) {
  const profile = useGithubProfile();
  const refresh = useRefreshGithubProfile();
  const [authorizing, setAuthorizing] = useState(false);
  const [authError, setAuthError] = useState('');
  const authorize = async () => {
    setAuthorizing(true);
    setAuthError('');
    try {
      await startGithubProfileLink();
    } catch (e) {
      setAuthorizing(false);
      setAuthError(e.message);
    }
  };
  if (profile.isPending) {
    return <Card className="mb-6"><CardHead title="GitHub developer profile" /><Skeleton className="h-20" /></Card>;
  }
  if (profile.isError) {
    return <Card className="mb-6"><CardHead title="GitHub developer profile" /><Banner tone="danger">{profile.error.message}</Banner></Card>;
  }
  if (!profile.data) {
    return <Card className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 flex-[1_1_320px]">
        <h2 className="m-0 text-xl">Add your GitHub</h2>
        <p className="mt-1 mb-0 max-w-[560px] text-[14px] text-muted">Show your public repositories, languages, contribution activity and profile README here.</p>
      </div>
      <Button variant="ghost" to="/settings#connections">Connect GitHub</Button>
    </Card>;
  }
  if (!profile.data.extra) {
    if (profile.data.lastError) {
      return <Card className="mb-6">
        <CardHead title="GitHub developer profile" />
        <Banner tone="warn">GitHub is connected as @{profile.data.login}, but the latest import failed ({profile.data.lastError.code}). Your profile data has not been replaced.</Banner>
        {refresh.isError && <Banner tone="danger" className="mt-3">{refresh.error.message}</Banner>}
        <div className="mt-3"><Button size="sm" variant="ghost" loading={refresh.isPending} onClick={() => refresh.mutate()}><RefreshCw size={14} aria-hidden="true" /> Retry import</Button></div>
      </Card>;
    }
    return <Card className="mb-6">
      <CardHead title="GitHub developer profile" />
      <Banner tone="info">GitHub is linked as @{profile.data.login}, but profile import hasn't completed. Open Settings to enable the developer profile import.</Banner>
      {authError && <Banner tone="danger" className="mt-3">{authError}</Banner>}
      <div className="mt-3"><Button size="sm" variant="ghost" loading={authorizing} onClick={authorize}>Enable profile import</Button></div>
    </Card>;
  }
  const refreshAction = <Button size="sm" variant="ghost" loading={refresh.isPending} onClick={() => refresh.mutate()}><RefreshCw size={14} aria-hidden="true" /> Refresh</Button>;
  return (
    <>
      {refresh.isError && <Banner tone="danger" className="mb-4">{refresh.error.message}</Banner>}
      {profile.data.lastError && <Banner tone="warn" className="mb-4">The latest background sync failed ({profile.data.lastError.code}); the saved data remains visible. Try refreshing. If GitHub reports missing permissions, update GitHub access in Settings &gt; Connected accounts, then retry.</Banner>}
      <GithubProfileDetails data={profile.data} action={refreshAction} />
      <GithubProjectsPanel userId={userId} viewerId={userId} repositories={profile.data.extra.repos || []} />
    </>
  );
}
