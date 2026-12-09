import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  useCreateGithubProject,
  useDeleteGithubProject,
  useGithubProjects,
  useUpvoteGithubProject,
  useUpdateGithubProject,
} from '@/api/hooks';
import { GithubProjectsPanel } from '@/features/social/GithubProjectsPanel';

vi.mock('@/api/hooks', () => ({
  useCreateGithubProject: vi.fn(),
  useDeleteGithubProject: vi.fn(),
  useGithubProjects: vi.fn(),
  useUpvoteGithubProject: vi.fn(),
  useUpdateGithubProject: vi.fn(),
}));

describe('GitHub project showcase', () => {
  const createProject = vi.fn();
  const upvoteProject = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useGithubProjects.mockReturnValue({ data: [], isPending: false, isError: false, isSuccess: true });
    useCreateGithubProject.mockReturnValue({ mutate: createProject, isPending: false, isError: false, error: null, reset: vi.fn() });
    useUpdateGithubProject.mockReturnValue({ mutate: vi.fn(), isPending: false, isError: false, error: null, reset: vi.fn() });
    useDeleteGithubProject.mockReturnValue({ mutate: vi.fn(), isPending: false, isError: false, error: null });
    useUpvoteGithubProject.mockReturnValue({ mutate: upvoteProject, isPending: false, isError: false, error: null });
  });

  it('submits a featured repository through the authenticated project mutation', () => {
    render(<GithubProjectsPanel
      userId="user-1"
      repositories={[{ fullName: 'ada/portfolio', name: 'portfolio', isFork: false }]}
    />);

    fireEvent.click(screen.getByRole('button', { name: /add project/i }));
    fireEvent.change(screen.getByLabelText(/project title/i), { target: { value: 'Portfolio' } });
    fireEvent.change(screen.getByLabelText(/tech stack/i), { target: { value: 'React, Node.js' } });
    fireEvent.click(screen.getByRole('button', { name: /save project/i }));

    expect(createProject).toHaveBeenCalledWith({
      repoFullName: 'ada/portfolio',
      title: 'Portfolio',
      description: '',
      techStack: ['React', 'Node.js'],
      screenshots: [],
      demoUrl: '',
    }, expect.any(Object));
  });

  it('lets an authenticated visitor toggle an upvote on public project cards', () => {
    useGithubProjects.mockReturnValue({
      data: [{
        id: 'project-1',
        title: 'Portfolio',
        repoFullName: 'ada/portfolio',
        description: '',
        techStack: [],
        screenshots: [],
        demoUrl: null,
        upvotes: 3,
        viewerUpvoted: false,
        repo: null,
      }],
      isPending: false,
      isError: false,
      isSuccess: true,
    });

    render(<GithubProjectsPanel userId="owner-id" viewerId="viewer-id" editable={false} viewerCanUpvote viewerSignedIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Upvote' }));

    expect(upvoteProject).toHaveBeenCalledWith('project-1');
    expect(useGithubProjects).toHaveBeenCalledWith('owner-id', 'viewer-id');
  });
});
