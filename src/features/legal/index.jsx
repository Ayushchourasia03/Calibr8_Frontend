import { Check, Search, X } from 'lucide-react';
import { Banner, Button, Card, PageHeader } from '@/components/ui';
import { LogoMark } from '@/components/layout/Logo';
import { useIsGuest } from '@/components/layout/AppShell';

const Wrap = ({ children }) => <div className="mx-auto max-w-[860px] px-6 pt-10 pb-6">{children}</div>;

export function PrivacyPage() {
  return (
    <Wrap>
      <PageHeader title="Privacy" lead="What we store, why, and what you can do about it." />
      <Banner tone="warn" className="mb-6">Calibr8 will obtain qualified legal advice on India's data protection law and on users who are minors before launch.</Banner>
      <div className="flex flex-col gap-4">
        <Card><h2 className="text-xl">What we collect</h2><ul className="m-0 space-y-1 pl-5"><li>Account: name, email, optional college email for verification.</li><li>Practice: submissions, results, ratings, notes, unfinished code and study progress.</li><li>AI review: when you submit in strict mode, or ask for feedback on your approach, an AI service reads the question, your code and your explanation, and we keep its answer with the submission. It never gets your name or email.</li><li>Voice notes stay in your browser and are never sent to us. If you choose to write speech as text, your browser may send the audio to its own speech service, such as Google's in Chrome.</li><li>Payments are handled by the payment gateway. We never store card numbers.</li></ul></Card>
        <Card id="strict">
          <h2 className="text-xl">Strict-mode data</h2>
          <p>When the integrity system goes live, strict mode will collect these behavioural signals, only for fairness checks and rating. Today they are used in your browser to run the strict rules and are not sent to us:</p>
          <div className="grid gap-4 md:grid-cols-2">
            <ul className="m-0 space-y-2 p-0">{['Paste attempts and large insertions (counts and sizes)', 'Tab leaves and fullscreen exits (with durations)', 'Typing timing summaries per 5 seconds'].map((t) => <li key={t} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>)}</ul>
            <ul className="m-0 space-y-2 p-0">{['Never your code as telemetry', 'Never which keys you pressed', 'Never sold to anyone'].map((t) => <li key={t} className="flex gap-2.5"><X size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />{t}</li>)}</ul>
          </div>
          <p className="mt-3 mb-0 text-[13px] text-muted">Signals are kept for a limited time, and you are asked for consent before your first strict attempt. No single signal decides an outcome, and every outcome is reversible.</p>
        </Card>
        <Card><h2 className="text-xl">Your choices</h2><p className="m-0">Delete your account and everything in it from Settings, at any time. You can also download everything we store about you from Settings. A switch to hide your profile is being built.</p></Card>
      </div>
    </Wrap>
  );
}

export function TermsPage() {
  return (
    <Wrap>
      <PageHeader title="Terms" lead="The short version of how Calibr8 works." />
      <div className="flex flex-col gap-4">
        <Card><h2 className="text-xl">Fair play</h2><p className="m-0">Solve questions yourself. Strict-mode results are checked automatically; a held bonus can be released by passing a quick check. An AI also estimates how likely your code is to be AI-written. That estimate can be wrong: it never takes points away, and explaining your code well releases a held verified mark.</p></Card>
        <Card><h2 className="text-xl">Money and coins</h2><p className="m-0">Money can buy coins and cosmetics only. It never buys score or rating. Coins have no cash value.</p></Card>
        <Card><h2 className="text-xl">Content</h2><p className="m-0">All problems, videos and themes are original. Company tracks are labelled “style of” and imply no affiliation.</p></Card>
      </div>
    </Wrap>
  );
}

export function NotFoundPage() {
  const guest = useIsGuest();
  return (
    <div className="grid min-h-[calc(100vh-90px)] place-items-center px-4 text-center">
      <div className="max-w-[520px]">
        <LogoMark size={76} animate className="mx-auto mb-4 drop-shadow-[0_16px_40px_color-mix(in_srgb,var(--accent)_30%,transparent)]" />
        <h1 className="text-7xl font-light text-grad">404</h1>
        <p className="text-[17px] text-muted">This page is off the dial. Your streak is safe.</p>
        <div className="mt-6 flex justify-center gap-2"><Button to={guest ? '/' : '/today'}>{guest ? 'Go home' : 'Go to Today'}</Button><Button variant="ghost" to="/problems">Browse problems</Button></div>
      </div>
    </div>
  );
}
