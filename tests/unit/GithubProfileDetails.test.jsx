import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GithubProfileDetails } from '@/features/social/GithubProfilePanel';

const profile = {
  platform: 'github',
  login: 'octocat',
  linkedAt: '2026-01-01T00:00:00.000Z',
  lastFetchedAt: Date.parse('2026-12-01T00:00:00.000Z'),
  stats: {
    contributions: 42, commits: 30, pullRequests: 3, issues: 4, reviews: 5,
    privateContributions: 2, repos: 1, forkedRepos: 0, stars: 8, forksReceived: 0,
    followers: 20, following: 10, starredRepos: 7, gists: 2, streak: 3,
    longestStreak: 5, activeDays: 10,
  },
  heatmap: { '2026-12-01': 3 },
  extra: {
    login: 'octocat',
    name: 'The Octocat',
    url: 'https://github.com/octocat',
    avatar: 'https://avatars.githubusercontent.com/u/1',
    bio: 'A sample developer',
    company: null,
    location: 'San Francisco',
    website: null,
    twitter: null,
    hireable: false,
    joinedAt: '2011-01-01T00:00:00.000Z',
    organizations: [],
    socialAccounts: [],
    pinned: [],
    topRepos: [{ name: 'hello-world', fullName: 'octocat/hello-world', url: 'https://github.com/octocat/hello-world', stars: 8, forks: 0, language: 'JavaScript' }],
    repos: [{ name: 'hello-world', fullName: 'octocat/hello-world', url: 'https://github.com/octocat/hello-world', stars: 8, forks: 0, language: 'JavaScript' }],
    languages: [{ name: 'JavaScript', percent: 100, color: '#f1e05a' }],
    contributedTo: { total: 0, repos: [] },
    perYear: [{ year: 2026, total: 42, commits: 30, pullRequests: 3, issues: 4, reviews: 5 }],
    profileReadme: '## Hello from GitHub',
  },
};

describe('GitHub profile details', () => {
  it('renders imported stats, repository links, yearly contributions, and README', () => {
    render(<GithubProfileDetails data={profile} />);

    expect(screen.getByText('The Octocat')).toBeInTheDocument();
    expect(screen.getAllByText('42').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /octocat\/hello-world/i })[0]).toHaveAttribute('href', 'https://github.com/octocat/hello-world');
    expect(screen.getByText('2026')).toBeInTheDocument();
    expect(screen.getByText(/Private contributions are counts only/)).toBeInTheDocument();
    expect(screen.getByText('GitHub profile README')).toBeInTheDocument();
  });

  it('renders a partial profile safely when contribution stats are null', () => {
    render(<GithubProfileDetails data={{ ...profile, stats: null, heatmap: null }} />);

    expect(screen.getByText('GitHub contribution statistics are unavailable in this import. Refresh the profile to retry.')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    expect(screen.getByText('The Octocat')).toBeInTheDocument();
  });
});
