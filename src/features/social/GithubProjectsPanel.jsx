import { useMemo, useState } from 'react';
import { ExternalLink, Github, Plus, Trash2 } from 'lucide-react';
import {
  useCreateGithubProject,
  useDeleteGithubProject,
  useGithubProjects,
  useUpvoteGithubProject,
  useUpdateGithubProject,
} from '@/api/hooks';
import { Banner, Button, Card, CardHead, EmptyState, Modal, Skeleton, Tag } from '@/components/ui';
import { safeHttpUrl } from '@/lib/utils';

const EMPTY_FORM = {
  repoFullName: '',
  title: '',
  description: '',
  techStack: '',
  screenshots: '',
  demoUrl: '',
};
const NO_PROJECTS = [];

const listFrom = (value) => value.split(/[,;\n]/).map((part) => part.trim()).filter(Boolean);

function ProjectForm({ project, repositories, onCancel, onSave, saving, error }) {
  const [form, setForm] = useState(() => project ? {
    repoFullName: project.repoFullName,
    title: project.title,
    description: project.description || '',
    techStack: project.techStack.join(', '),
    screenshots: project.screenshots.join('\n'),
    demoUrl: project.demoUrl || '',
  } : {
    ...EMPTY_FORM,
    repoFullName: repositories[0]?.fullName || '',
  });
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    onSave({
      ...(project ? {} : { repoFullName: form.repoFullName }),
      title: form.title,
      description: form.description,
      techStack: listFrom(form.techStack),
      screenshots: listFrom(form.screenshots),
      demoUrl: form.demoUrl,
    });
  }

  const fieldClass = 'mt-1 w-full rounded-md border border-line bg-card-2 px-3 py-2 text-sm text-fg';
  return (
    <form className="mt-4 space-y-3 rounded-lg border border-line bg-card-2 p-4" onSubmit={submit}>
      {error && <Banner tone="danger">{error}</Banner>}
      {!project && <label className="block text-sm font-medium">
        Repository
        <select className={fieldClass} value={form.repoFullName} onChange={update('repoFullName')} required>
          {repositories.map((repo) => <option key={repo.fullName} value={repo.fullName}>{repo.fullName}</option>)}
        </select>
      </label>}
      {project && <p className="mb-0 text-sm text-muted">Repository: {project.repoFullName}</p>}
      <label className="block text-sm font-medium">
        Project title
        <input className={fieldClass} value={form.title} onChange={update('title')} maxLength={80} required />
      </label>
      <label className="block text-sm font-medium">
        Description
        <textarea className={fieldClass} value={form.description} onChange={update('description')} maxLength={600} rows={3} />
      </label>
      <label className="block text-sm font-medium">
        Tech stack <span className="font-normal text-muted">(comma-separated)</span>
        <input className={fieldClass} value={form.techStack} onChange={update('techStack')} placeholder="React, Node.js, PostgreSQL" />
      </label>
      <label className="block text-sm font-medium">
        Demo URL
        <input className={fieldClass} type="url" value={form.demoUrl} onChange={update('demoUrl')} placeholder="https://example.com" />
      </label>
      <label className="block text-sm font-medium">
        Screenshot URLs <span className="font-normal text-muted">(one HTTPS URL per line, up to 5)</span>
        <textarea className={fieldClass} value={form.screenshots} onChange={update('screenshots')} rows={2} placeholder="https://example.com/screenshot.png" />
      </label>
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={saving}>Save project</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export function GithubProjectsPanel({
  userId,
  repositories = [],
  editable = true,
  viewerCanUpvote = false,
  viewerSignedIn = false,
  viewerId = null,
}) {
  const projectsQuery = useGithubProjects(userId, viewerId);
  const create = useCreateGithubProject();
  const update = useUpdateGithubProject();
  const remove = useDeleteGithubProject();
  const upvote = useUpvoteGithubProject();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const projects = useMemo(() => projectsQuery.data || NO_PROJECTS, [projectsQuery.data]);
  const selectable = useMemo(() => {
    const featured = new Set(projects.map((project) => project.repoFullName.toLowerCase()));
    return repositories.filter((repo) => !repo.isFork && !featured.has(repo.fullName.toLowerCase()));
  }, [projects, repositories]);
  if (!userId) return null;
  const saving = create.isPending || update.isPending;
  const error = create.error?.message || update.error?.message;

  function save(payload) {
    if (editing && editing !== 'new') {
      update.mutate({ id: editing, ...payload }, { onSuccess: () => setEditing(null) });
    } else {
      create.mutate(payload, { onSuccess: () => setEditing(null) });
    }
  }

  function startCreate() {
    create.reset();
    update.reset();
    setEditing('new');
  }

  function startEdit(project) {
    create.reset();
    update.reset();
    setEditing(project.id);
  }

  return (
    <Card className="mb-6">
      <CardHead title="GitHub projects">
        {editable && editing == null && selectable.length > 0 && projects.length < 12 &&
          <Button size="sm" variant="ghost" onClick={startCreate}><Plus size={14} aria-hidden="true" /> Add project</Button>}
      </CardHead>
      {projectsQuery.isPending && <Skeleton className="h-20" />}
      {projectsQuery.isError && <Banner tone="danger">{projectsQuery.error.message}</Banner>}
      {remove.isError && <Banner tone="danger" className="mb-3">{remove.error.message}</Banner>}
      {upvote.isError && <Banner tone="danger" className="mb-3">{upvote.error.message}</Banner>}
      {projectsQuery.isSuccess && projects.length === 0 && (
        <EmptyState title="No projects showcased yet">
          {editable && <p className="mb-0 text-sm">Choose one of your own public GitHub repositories to feature here.</p>}
        </EmptyState>
      )}
      {projectsQuery.isSuccess && projects.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.id} className="overflow-hidden rounded-lg border border-line bg-card-2">
              {project.screenshots[0] && <img className="h-40 w-full object-cover" src={project.screenshots[0]} alt={`${project.title} screenshot`} loading="lazy" />}
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="mb-1 truncate text-base font-semibold">{project.title}</h3>
                    <a className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg" href={safeHttpUrl(project.repo?.url) ?? `https://github.com/${project.repoFullName}`} target="_blank" rel="noreferrer">
                      <Github size={12} aria-hidden="true" /> {project.repoFullName} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                  {editable && <div className="flex shrink-0 gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEdit(project)}>Edit</Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${project.title}`} onClick={() => { remove.reset(); setRemoving(project); }}><Trash2 size={14} aria-hidden="true" /></Button>
                  </div>}
                </div>
                {project.description && <p className="mt-3 mb-0 text-sm text-muted">{project.description}</p>}
                {!!project.techStack.length && <div className="mt-3 flex flex-wrap gap-1.5">{project.techStack.map((tech) => <Tag key={tech}>{tech}</Tag>)}</div>}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                  {project.repo && <span>★ {project.repo.stars ?? 0}</span>}
                  <span>{project.upvotes ?? 0} upvotes</span>
                  {!editable && viewerCanUpvote && <Button size="sm" variant="ghost" loading={upvote.isPending} aria-pressed={!!project.viewerUpvoted} onClick={() => upvote.mutate(project.id)}>{project.viewerUpvoted ? 'Upvoted' : 'Upvote'}</Button>}
                  {!editable && !viewerSignedIn && <span>Sign in to upvote</span>}
                  {safeHttpUrl(project.demoUrl) && <a className="inline-flex items-center gap-1 text-accent hover:underline" href={safeHttpUrl(project.demoUrl)} target="_blank" rel="noreferrer">Live demo <ExternalLink size={11} aria-hidden="true" /></a>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing != null && <ProjectForm
        key={editing}
        project={editing === 'new' ? null : projects.find((project) => project.id === editing)}
        repositories={selectable}
        onCancel={() => setEditing(null)}
        onSave={save}
        saving={saving}
        error={error}
      />}
      {editable && projects.length >= 12 && <p className="mt-3 mb-0 text-xs text-muted">You have reached the 12-project showcase limit.</p>}
      {editable && editing === 'new' && selectable.length === 0 && <Banner tone="warn" className="mt-3">All eligible public repositories are already featured.</Banner>}
      <Modal open={!!removing} onClose={() => setRemoving(null)} title={removing && `Remove ${removing.title}?`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setRemoving(null)}>Keep it</Button><Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}>Remove</Button></>}>
        <p className="m-0 text-muted">It leaves your profile with its upvotes. The repository on GitHub is not touched.</p>
        {remove.isError && <Banner tone="danger" className="mt-3">{remove.error.message}</Banner>}
      </Modal>
    </Card>
  );
}
