import React, { useMemo, useState } from "react";
import AuthMobileNav from "./AuthMobileNav.jsx";
import BrandLogo from "./BrandLogo.jsx";
import signupImage from "./assets/hero/signup-people.png";

const BUSINESS_TYPES = [
  { label: "Food and drink", icon: "food" },
  { label: "Shop or retail", icon: "shop" },
  { label: "Salon or spa", icon: "salon" },
  { label: "Hotel or stays", icon: "hotel" },
  { label: "Services or repairs", icon: "services" },
  { label: "Events or other", icon: "events" },
];

const STEPS = ["Choose your business type", "Add your details", "Review"];

const BUSINESS_ICON_PATHS = {
  food: ["M5 11h14", "M7 11a5 5 0 0 1 10 0", "M4 11a8 8 0 0 0 16 0", "M12 4v2", "M9 5l1 2", "M15 5l-1 2"],
  shop: ["M4 9h16", "M5 9v11h14V9", "M3 9l2-5h14l2 5", "M9 20v-6h6v6", "M5 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"],
  salon: ["M6 4l12 16", "M18 4 6 20", "M8 8 4 4", "M16 8l4 4", "M7 4a3 3 0 1 0 0 6", "M17 14a3 3 0 1 0 0 6"],
  hotel: ["M3 20V5h18v15", "M7 9h3v3H7z", "M14 9h3v3h-3z", "M7 15h10", "M12 15v5"],
  services: ["M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-3 3-3-3z", "M16 4l4 4"],
  events: ["M5 3v3M19 3v3M4 8h16", "M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1z", "M9 12l2 2 4-4"],
};

function BusinessTypeIcon({ name }) {
  return (
    <span className="su-type__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {BUSINESS_ICON_PATHS[name].map((path) => <path d={path} key={path} />)}
      </svg>
    </span>
  );
}

function Signup() {
  const [step, setStep] = useState(0);
  const [businessType, setBusinessType] = useState("");
  const [businessName, setBusinessName] = useState(
    new URLSearchParams(window.location.search).get("business") || "",
  );
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const [complete, setComplete] = useState(false);

  const progress = useMemo(
    () => (complete ? 100 : ((step + 1) / STEPS.length) * 100),
    [complete, step],
  );

  const goNext = () => {
    if (step === 0 && !businessType) {
      setNotice("Choose the type of business you run to continue.");
      return;
    }
    if (
      step === 1 &&
      (!businessName.trim() ||
        !ownerName.trim() ||
        !email.trim() ||
        !phone.trim())
    ) {
      setNotice("Fill in each field to review your details.");
      return;
    }
    setNotice("");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const finishPreview = (event) => {
    event.preventDefault();
    setNotice("");
    setComplete(true);
  };

  return (
    <>
      <AuthMobileNav />
      <div className="su">
        <aside className="su-side su-side--image">
          <img
            className="su-side__image"
            src={signupImage}
            alt="Two friends smiling as they look at their phones outdoors"
          />
        </aside>

        <main className="su-main">
          <div className="su-top">
            <a className="su-top__back" href="/" aria-label="Ordexra homepage">
              <BrandLogo />
            </a>
            <div className="su-top__account">
              <span>Already have an account?</span>
              <a href="/login">Log in</a>
            </div>
          </div>
          <div
            className="su-mobilebar"
            aria-label={`Signup progress ${Math.round(progress)} percent`}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          {!complete ? (
            <form className="su-card" onSubmit={finishPreview}>
              <p className="su-stepline">
                STEP {step + 1} OF {STEPS.length}
              </p>
              {step === 0 && (
                <>
                  <h1 tabIndex="-1">What kind of business do you run?</h1>
                  <p className="su-sub">
                    Choose the closest match. You can change this later.
                  </p>
                  <div
                    className="su-types"
                    role="group"
                    aria-label="Business type"
                  >
                    {BUSINESS_TYPES.map((type) => (
                      <button
                        type="button"
                        key={type.label}
                        className={`su-type ${businessType === type.label ? "is-on" : ""}`}
                        aria-pressed={businessType === type.label}
                        onClick={() => {
                          setBusinessType(type.label);
                          setNotice("");
                        }}
                      >
                        <BusinessTypeIcon name={type.icon} />
                        <span className="su-type__label">{type.label}</span>
                        <span className="su-type__check" aria-hidden="true">✓</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <h1 tabIndex="-1">Add your business details.</h1>
                  <p className="su-sub">
                    These details are only kept in this page preview.
                  </p>
                  <div className="su-field">
                    <label htmlFor="business-name">Business name</label>
                    <input
                      id="business-name"
                      autoComplete="organization"
                      value={businessName}
                      onChange={(event) => setBusinessName(event.target.value)}
                      placeholder="For example, Kora Market"
                      required
                    />
                  </div>
                  <div className="su-field">
                    <label htmlFor="owner-name">Your name</label>
                    <input
                      id="owner-name"
                      autoComplete="name"
                      value={ownerName}
                      onChange={(event) => setOwnerName(event.target.value)}
                      placeholder="The business owner's name"
                      required
                    />
                  </div>
                  <div className="su-field">
                    <label htmlFor="signup-email">Email address</label>
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div className="su-field">
                    <label htmlFor="signup-phone">Phone number</label>
                    <div className="su-phone">
                      <span aria-label="Country code Nigeria">+234</span>
                      <input
                        id="signup-phone"
                        type="tel"
                        autoComplete="tel-national"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="800 000 0000"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h1 tabIndex="-1">Review your details.</h1>
                  <p className="su-sub">
                    Make sure your information is correct.
                  </p>
                  <div className="su-review">
                    <div>
                      <small>Business type</small>
                      <b>{businessType}</b>
                    </div>
                    <div>
                      <small>Business name</small>
                      <b>{businessName}</b>
                    </div>
                    <div>
                      <small>Your name</small>
                      <b>{ownerName}</b>
                    </div>
                    <div>
                      <small>Email address</small>
                      <b>{email}</b>
                    </div>
                    <div>
                      <small>Phone number</small>
                      <b>+234 {phone}</b>
                    </div>
                  </div>
                </>
              )}

              {notice && (
                <p className="su-error--box" role="alert">
                  {notice}
                </p>
              )}
              <div className="su-actions">
                {step > 0 && (
                  <button
                    className="su-btn su-btn--ghost"
                    type="button"
                    onClick={() => {
                      setNotice("");
                      setStep((current) => current - 1);
                    }}
                  >
                    Back
                  </button>
                )}
                {step < STEPS.length - 1 ? (
                  <button
                    className="su-btn su-btn--primary"
                    type="button"
                    onClick={goNext}
                  >
                    Continue
                  </button>
                ) : (
                  <button className="su-btn su-btn--primary" type="submit">
                    Continue to account summary
                  </button>
                )}
              </div>
            </form>
          ) : (
            <section className="su-done" aria-live="polite">
              <h1>Review your information.</h1>
              <div className="su-review su-done__review">
                <div>
                  <small>Business type</small>
                  <b>{businessType}</b>
                </div>
                <div>
                  <small>Business name</small>
                  <b>{businessName}</b>
                </div>
                <div>
                  <small>Your name</small>
                  <b>{ownerName}</b>
                </div>
                <div>
                  <small>Email address</small>
                  <b>{email}</b>
                </div>
                <div>
                  <small>Phone number</small>
                  <b>+234 {phone}</b>
                </div>
              </div>
              <p>
                Check that everything looks right before creating your account.
              </p>
              <div className="su-done__actions">
                <button className="su-btn su-btn--primary" type="button">
                  Create account
                </button>
                <button
                  className="su-btn su-btn--ghost"
                  type="button"
                  onClick={() => {
                    setComplete(false);
                    setStep(STEPS.length - 1);
                  }}
                >
                  Edit details
                </button>
              </div>
              <a className="su-done__home" href="/">
                Back to homepage
              </a>
            </section>
          )}
        </main>
      </div>
    </>
  );
}

export default Signup;
