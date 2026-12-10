import { ArrowRight, Brain, CalendarCheck, HeartHandshake, WifiOff } from "lucide-react";

interface LandingPageProps {
  onSignIn: () => void;
  onPractice: () => void;
  canPractice: boolean;
}

export default function LandingPage({ onSignIn, onPractice, canPractice }: LandingPageProps) {
  return (
    <main className="ms-landing">
      <header className="ms-site-header">
        <a href="#" className="ms-wordmark">MindSathi</a>
        <nav aria-label="Main navigation">
          <a href="#everyday-care">Features</a>
          <button className="ms-action" onClick={onSignIn}>Sign in</button>
        </nav>
      </header>
      <section className="ms-hero" aria-labelledby="landing-title">
        <h1 id="landing-title">A little more connection<br /> in every day.</h1>
        <p>Memory games, daily reminders and a companion called Sahara, all in one familiar place.</p>
        <div className="ms-entry-actions">
          <button className="ms-action" onClick={onSignIn}>Open your care space <ArrowRight size={18} aria-hidden="true" /></button>
          <a href="#everyday-care">Explore caregiver tools</a>
        </div>
        <div className="ms-hero-card">
          <Brain aria-hidden="true" />
          <div>
            <h2>Take a moment for your mind.</h2>
            <p>Start with a short activity or sign in to your care space.</p>
          </div>
          {canPractice && (
            <button className="ms-action ms-action-light" onClick={onPractice}>
              Try a memory activity <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
      <section className="ms-landing-details" id="everyday-care">
        <div className="ms-details-heading">
          <div>
            <h2>Support for familiar routines.</h2>
            <p>Made for older adults and the people who care for them.</p>
          </div>
          <img className="ms-care-photo" src="/imagery/care-hero.webp"
            alt="An older adult and a family member sharing a tablet at home" loading="lazy" />
        </div>
        <div className="ms-feature-grid">
          <article><Brain aria-hidden="true" /><h3>Memory games</h3><p>Practice recall and attention at your own pace.</p></article>
          <article><CalendarCheck aria-hidden="true" /><h3>Daily reminders</h3><p>Keep track of your routine and mark tasks as done.</p></article>
          <article><HeartHandshake aria-hidden="true" /><h3>Caregiver dashboard</h3><p>Review activities, reminders and alerts in one place.</p></article>
        </div>
        <p className="ms-offline-note"><WifiOff size={18} aria-hidden="true" /> Open MindSathi once online to make the games available offline on this device.</p>
      </section>
    </main>
  );
}
