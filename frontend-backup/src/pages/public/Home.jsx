import { Link } from "react-router-dom";
import "./home.css";

// TODO: replace with real data from services/ once the backend routes exist.
const NAV_LINKS = [
  { label: "Home", href: "#top" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Donations", href: "#donations" },
  { label: "About Us", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const STATS = [
  { icon: "🍽️", value: "12.5K", label: "Meals Rescued" },
  { icon: "🏨", value: "480", label: "Food Donors" },
  { icon: "🤝", value: "320", label: "Active Volunteers" },
  { icon: "🚚", value: "1.2K", label: "Successful Deliveries" },
];

const STEPS = [
  { icon: "📈", title: "1. Predict Surplus", text: "AI estimates potential surplus food." },
  { icon: "🍱", title: "2. Donate", text: "Register available surplus food." },
  { icon: "🧭", title: "3. Match and Assign", text: "AI recommends the best collection opportunities." },
  { icon: "🚲", title: "4. Collect and Deliver", text: "Get food to people in need." },
];

const DONATIONS = [
  { id: 1, name: "Vegetable Curry", donor: "Sunshine Hotel", portions: 15, price: "₹120", posted: "2 hrs ago", emoji: "🍛" },
  { id: 2, name: "Pasta Alfredo", donor: "Royal Kitchen", portions: 20, price: "₹180", posted: "3 hrs ago", emoji: "🍝" },
  { id: 3, name: "Fresh Fruits", donor: "Green Leaf Hotel", portions: 25, price: "₹150", posted: "5 hrs ago", emoji: "🍉" },
  { id: 4, name: "Rice & Dal", donor: "City Bistro", portions: 30, price: "₹100", posted: "6 hrs ago", emoji: "🍚" },
];

export default function Home() {
  return (
    <div className="home" id="top">
      {/* Navbar */}
      <header className="nav">
        <div className="wrap nav__inner">
          <a href="#top" className="logo">
            <span className="logo__mark" aria-hidden="true">R</span>
            Replate
          </a>
          <nav className="nav__links" aria-label="Main">
            {NAV_LINKS.map((l) => (
              <a key={l.label} href={l.href}>{l.label}</a>
            ))}
          </nav>
          <div className="nav__actions">
            <Link to="/login" className="nav__login">Login</Link>
            <Link to="/register" className="btn btn--primary btn--sm">Sign Up</Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero">
          <div className="wrap hero__grid">
            <div className="hero__copy">
              <p className="hero__brand">
                <span className="logo__mark" aria-hidden="true">R</span>
                Replate
              </p>
              <h1>Turn Food Surplus Into Social Impact</h1>
              <p className="hero__lead">
                An AI-powered platform that connects surplus food with
                collection opportunities and helps deliver food where it is
                needed most.
              </p>
              <div className="hero__actions">
                <Link to="/register" className="btn btn--primary">Donate Food</Link>
                <Link to="/register" className="btn btn--secondary">Volunteer Now</Link>
              </div>
            </div>

            <div className="hero__visual" aria-hidden="true">
              <span className="hero__plate">🥗</span>
              <div className="float-card float-card--top">
                <strong>AI Matching</strong>
                <span>Best match found! 5 nearby recipients.</span>
              </div>
              <div className="float-card float-card--bottom">
                <strong>Surplus Prediction</strong>
                <span>High demand expected in next 24 hrs.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="block">
          <div className="wrap">
            <div className="stats card" aria-label="Platform impact">
              {STATS.map((s) => (
                <div className="stats__item" key={s.label}>
                  <span className="stats__icon" aria-hidden="true">{s.icon}</span>
                  <div>
                    <span className="stats__value">{s.value}</span>
                    <span className="stats__label">{s.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="block" id="how-it-works">
          <div className="wrap">
            <h2>How It Works</h2>
            <p className="block__sub">Simple steps. Bigger impact.</p>
            <ol className="steps">
              {STEPS.map((step) => (
                <li className="card steps__item" key={step.title}>
                  <span className="icon-chip" aria-hidden="true">{step.icon}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Featured donations */}
        <section className="block" id="donations">
          <div className="wrap">
            <div className="block__head">
              <h2>Featured Food Donations</h2>
              <Link to="/login" className="link">View All</Link>
            </div>
            <div className="donations">
              {DONATIONS.map((d) => (
                <article className="card donation" key={d.id}>
                  <div className="donation__img" aria-hidden="true">{d.emoji}</div>
                  <h3>{d.name}</h3>
                  <p className="donation__meta">{d.donor} &middot; {d.portions} portions</p>
                  <p className="donation__foot">
                    <strong>{d.price}</strong>
                    <span>{d.posted}</span>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* AI matching + testimonial */}
        <section className="block" id="about">
          <div className="wrap split">
            <div className="card split__ai">
              <div>
                <h3>AI-Powered Matching</h3>
                <p>
                  Our AI matches surplus food with the right recipients based on
                  location, quantity and food type, so less of it goes to waste.
                </p>
                <a href="#how-it-works" className="btn btn--primary btn--sm">Learn More</a>
              </div>
              <span className="split__badge" aria-hidden="true">✨</span>
            </div>

            <figure className="card split__quote">
              <h3>What People Say</h3>
              <blockquote>
                Replate has made it so easy for us to reduce food waste and help
                our community. The platform is simple and effective.
              </blockquote>
              <figcaption>
                <span className="avatar" aria-hidden="true">H</span>
                Hotel Manager, The Grand Hotel
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="block">
          <div className="wrap">
            <div className="cta">
              <h2>Good Food. Greater Impact.</h2>
              <p>Join our mission to reduce food waste and fight hunger.</p>
              <Link to="/register" className="btn btn--light">Get Started</Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer" id="contact">
        <div className="wrap footer__grid">
          <div>
            <a href="#top" className="logo">
              <span className="logo__mark" aria-hidden="true">R</span>
              Replate
            </a>
            <p className="footer__tag">AI for a Greener Tomorrow</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <a href="#top">Home</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#about">About Us</a>
            <a href="#contact">Contact</a>
          </div>
          <div>
            <h4>Legal</h4>
            <a href="#top">Privacy Policy</a>
            <a href="#top">Terms &amp; Conditions</a>
            <a href="#top">FAQs</a>
          </div>
          <div>
            <h4>Stay Connected</h4>
            <div className="social">
              <a href="#top" aria-label="Facebook">f</a>
              <a href="#top" aria-label="LinkedIn">in</a>
              <a href="#top" aria-label="X">x</a>
              <a href="#top" aria-label="Instagram">ig</a>
            </div>
          </div>
        </div>
        <p className="wrap footer__copy">
          &copy; {new Date().getFullYear()} Replate. All rights reserved.
        </p>
      </footer>
    </div>
  );
}