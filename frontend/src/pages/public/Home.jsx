
import { Link } from "react-router-dom";
import "./home.css";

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
  {
    icon: "📊",
    title: "Predict Food Surplus",
    text: "AI analyzes food availability and predicts potential surplus.",
  },
  {
    icon: "🍱",
    title: "Donate Food",
    text: "Donors register available surplus food on SharePlate.",
  },
  {
    icon: "🤝",
    title: "Smart Matching",
    text: "AI connects donations with suitable nearby recipients.",
  },
  {
    icon: "🚚",
    title: "Collect and Deliver",
    text: "Volunteers collect and deliver food to those in need.",
  },
];

const DONATIONS = [
  {
    id: 1,
    name: "Vegetable Curry",
    donor: "Sunrise Hotel",
    portions: "15 Portions",
    posted: "2 hours ago",
    emoji: "🍛",
    category: "Cooked Meals",
  },
  {
    id: 2,
    name: "Pasta Alfredo",
    donor: "Royal Kitchen",
    portions: "20 Portions",
    posted: "3 hours ago",
    emoji: "🍝",
    category: "Prepared Food",
  },
  {
    id: 3,
    name: "Fresh Fruits",
    donor: "Green Leaf Hotel",
    portions: "25 Portions",
    posted: "5 hours ago",
    emoji: "🍉",
    category: "Fresh Produce",
  },
  {
    id: 4,
    name: "Rice and Dal",
    donor: "City Bistro",
    portions: "30 Portions",
    posted: "6 hours ago",
    emoji: "🍚",
    category: "Cooked Meals",
  },
];

export default function Home() {
  return (
    <div className="home" id="top">

      {/* NAVBAR */}
      <header className="sp-navbar">
        <div className="sp-container sp-navbar-inner">

          <a href="#top" className="sp-logo">
            <span className="sp-logo-icon">S</span>
            <span>Share<span>Plate</span></span>
          </a>

          <nav className="sp-nav-links" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <a href={item.href} key={item.label}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="sp-nav-actions">
            <Link to="/login" className="sp-login">
              Login
            </Link>
            <Link to="/register" className="sp-btn sp-btn-primary sp-nav-signup">
              Get Started
            </Link>
          </div>

        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="sp-hero">
          <div className="sp-container sp-hero-grid">

            <div className="sp-hero-content">
              <div className="sp-hero-label">
                <span>✦</span> AI-POWERED FOOD REDISTRIBUTION
              </div>

              <h1>
                Share More Food.
                <span> Spread More Hope.</span>
              </h1>

              <p className="sp-hero-description">
                Every meal deserves a purpose. SharePlate connects surplus
                food from donors with people who need it through intelligent
                food matching and efficient delivery.
              </p>

              <div className="sp-hero-actions">
                <Link to="/register" className="sp-btn sp-btn-primary">
                  Donate Food <span>→</span>
                </Link>

                <Link to="/register" className="sp-btn sp-btn-outline">
                  Become a Volunteer
                </Link>
              </div>

              <div className="sp-hero-note">
                <span>♡</span>
                Together, we can make every meal count.
              </div>
            </div>

            <div className="sp-hero-visual">
              <div className="sp-hero-circle"></div>

              <div className="sp-food-illustration">
                🥗
              </div>

              <div className="sp-floating-card sp-floating-top">
                <div className="sp-floating-icon">✨</div>
                <div>
                  <strong>AI Smart Matching</strong>
                  <p>Finding the right food recipient</p>
                </div>
              </div>

              <div className="sp-floating-card sp-floating-bottom">
                <div className="sp-floating-icon sp-floating-icon-alt">
                  ❤️
                </div>
                <div>
                  <strong>Food Saved!</strong>
                  <p>Making a difference, one meal at a time</p>
                </div>
              </div>

              <div className="sp-decor sp-decor-one">✦</div>
              <div className="sp-decor sp-decor-two">✧</div>
            </div>

          </div>
        </section>

        {/* IMPACT STATISTICS */}
        <section className="sp-stats-section">
          <div className="sp-container">

            <div className="sp-stats-card">
              {STATS.map((stat) => (
                <div className="sp-stat-item" key={stat.label}>
                  <div className="sp-stat-icon">{stat.icon}</div>
                  <div>
                    <h3>{stat.value}</h3>
                    <p>{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="sp-section sp-how-section" id="how-it-works">
          <div className="sp-container">

            <div className="sp-section-heading">
              <span className="sp-section-tag">HOW IT WORKS</span>
              <h2>Making Food Sharing Simple</h2>
              <p>
                Four simple steps to turn surplus food into meaningful impact.
              </p>
            </div>

            <div className="sp-steps-grid">
              {STEPS.map((step, index) => (
                <article className="sp-step-card" key={step.title}>
                  <div className="sp-step-number">
                    0{index + 1}
                  </div>

                  <div className="sp-step-icon">
                    {step.icon}
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.text}</p>

                  <div className="sp-step-arrow">→</div>
                </article>
              ))}
            </div>

          </div>
        </section>

        {/* FEATURED DONATIONS */}
        <section className="sp-section sp-donations-section" id="donations">
          <div className="sp-container">

            <div className="sp-section-top">
              <div className="sp-section-heading sp-heading-left">
                <span className="sp-section-tag">FOOD DONATIONS</span>
                <h2>Discover Available Donations</h2>
                <p>
                  Explore food donations shared by our generous food partners.
                </p>
              </div>

              <Link to="/login" className="sp-view-all">
                View All Donations →
              </Link>
            </div>

            <div className="sp-donation-grid">
              {DONATIONS.map((donation) => (
                <article className="sp-donation-card" key={donation.id}>

                  <div className="sp-donation-image">
                    <span>{donation.emoji}</span>
                    <span className="sp-donation-badge">
                      {donation.category}
                    </span>
                  </div>

                  <div className="sp-donation-content">
                    <h3>{donation.name}</h3>

                    <p className="sp-donor-name">
                      <span>🏨</span> {donation.donor}
                    </p>

                    <div className="sp-donation-divider"></div>

                    <div className="sp-donation-footer">
                      <strong>{donation.portions}</strong>
                      <span>{donation.posted}</span>
                    </div>
                  </div>

                </article>
              ))}
            </div>

          </div>
        </section>

        {/* ABOUT AND AI MATCHING */}
        <section className="sp-section sp-about-section" id="about">
          <div className="sp-container sp-about-grid">

            <div className="sp-about-visual">
              <div className="sp-about-main-icon">🍲</div>
              <div className="sp-about-small-icon">🤝</div>

              <div className="sp-about-caption">
                <strong>Food with a purpose</strong>
                <span>Connecting communities through sharing</span>
              </div>
            </div>

            <div className="sp-about-content">
              <span className="sp-section-tag">ABOUT SHAREPLATE</span>

              <h2>
                Technology That Makes
                <span> Every Meal Matter.</span>
              </h2>

              <p>
                SharePlate is an AI-powered food redistribution platform
                designed to reduce food waste and support communities.
              </p>

              <p>
                By connecting hotels, restaurants, donors, recipients and
                volunteers, we make food redistribution smarter, faster
                and more efficient.
              </p>

              <div className="sp-about-features">
                <div>
                  <span>✓</span>
                  Intelligent food surplus prediction
                </div>
                <div>
                  <span>✓</span>
                  Smart donor and recipient matching
                </div>
                <div>
                  <span>✓</span>
                  Efficient volunteer delivery coordination
                </div>
              </div>

              <Link to="/register" className="sp-btn sp-btn-primary">
                Join Our Mission →
              </Link>
            </div>

          </div>
        </section>

        {/* TESTIMONIAL */}
        <section className="sp-section sp-testimonial-section">
          <div className="sp-container">

            <div className="sp-testimonial-card">
              <div className="sp-quote-mark">“</div>

              <span className="sp-section-tag">COMMUNITY STORIES</span>

              <h2>Making a Difference Together</h2>

              <blockquote>
                SharePlate makes food redistribution easier by bringing
                donors, volunteers and communities together. Every donation
                becomes an opportunity to help someone.
              </blockquote>

              <div className="sp-testimonial-author">
                <div className="sp-author-avatar">H</div>
                <div>
                  <strong>Hotel Partner</strong>
                  <span>SharePlate Community</span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="sp-section sp-cta-section">
          <div className="sp-container">

            <div className="sp-cta">
              <div className="sp-cta-decoration">✦</div>

              <span className="sp-cta-tag">BE PART OF THE CHANGE</span>

              <h2>Good Food. Greater Impact.</h2>

              <p>
                Join SharePlate and help us create a world where good food
                reaches the people who need it.
              </p>

              <Link to="/register" className="sp-btn sp-btn-light">
                Get Started Today →
              </Link>
            </div>

          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="sp-footer" id="contact">
        <div className="sp-container">

          <div className="sp-footer-grid">

            <div className="sp-footer-brand">
              <a href="#top" className="sp-logo sp-footer-logo">
                <span className="sp-logo-icon">S</span>
                <span>Share<span>Plate</span></span>
              </a>

              <p>
                Turning food surplus into social impact through technology,
                compassion and community.
              </p>
            </div>

            <div className="sp-footer-column">
              <h4>Quick Links</h4>
              <a href="#top">Home</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#donations">Donations</a>
              <a href="#about">About Us</a>
            </div>

            <div className="sp-footer-column">
              <h4>Get Involved</h4>
              <Link to="/register">Donate Food</Link>
              <Link to="/register">Become a Volunteer</Link>
              <Link to="/login">Login</Link>
              <Link to="/register">Create Account</Link>
            </div>

            <div className="sp-footer-column">
              <h4>Contact Us</h4>
              <a href="mailto:shareplate@example.com">
                ✉ shareplate@example.com
              </a>
              <p>Making every meal count.</p>

              <div className="sp-social-links">
                <a href="#contact" aria-label="Instagram">ig</a>
                <a href="#contact" aria-label="LinkedIn">in</a>
                <a href="#contact" aria-label="Facebook">f</a>
              </div>
            </div>

          </div>

          <div className="sp-footer-bottom">
            <p>© {new Date().getFullYear()} SharePlate. All rights reserved.</p>
            <p>Made with ♡ for a better tomorrow.</p>
          </div>

        </div>
      </footer>

    </div>
  );
}
