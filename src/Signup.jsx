import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "./services/api.js";
import { businessDashboardUrl } from "./customer/customerData.js";
import PasswordField from "./PasswordField.jsx";

import AuthLayout from "./AuthLayout.jsx";
import signupImage from "./assets/hero/ordexra-signup.webp";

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
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [businessType, setBusinessType] = useState("");
  const [businessName, setBusinessName] = useState(
    new URLSearchParams(window.location.search).get("business") || "",
  );
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const registration = useRef(null);

  const content = useRef(null);
  const previousStage = useRef(0);

  useEffect(() => {
    if (step === previousStage.current) return;
    previousStage.current = step;
    content.current?.querySelector("h1")?.focus();
  }, [step]);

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
    if (step === 1 && password !== confirmPassword) {
      setNotice("Passwords must match.");
      return;
    }
    setNotice("");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const submitStep = async (event) => {
    event.preventDefault();
    if (step < STEPS.length - 1) {
      goNext();
      return;
    }
    if (registration.current?.pending) return;
    const details = { businessType, name: businessName.trim(), ownerName: ownerName.trim(), email: email.trim(), phone: `+234 ${phone.trim()}` };
    const signature = JSON.stringify(details);
    const requestId = registration.current?.signature === signature
      ? registration.current.requestId
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    registration.current = { signature, requestId, pending: true };
    setNotice("");
    setSubmitting(true);
    try {
      const business = await api.registerBusiness({ ...details, requestId, password });
      navigate(businessDashboardUrl(business), { replace: true });
    } catch (error) {
      setNotice(error.message);
    } finally {
      registration.current.pending = false;
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      image={signupImage}
      imageAlt="Two business owners registering on a smartphone at their shop counter"
      accountPrompt="Already have an account?"
      accountHref="/login"
      accountAction="Log in"
    >
      <div className="ordexra-auth__content" ref={content}>
        <ol className="ordexra-auth__steps" aria-label="Signup progress">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined} data-done={index < step}>
              <span aria-hidden="true">{index < step ? "✓" : index + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <form className="su-card" onSubmit={submitStep}>
          <p className="su-stepline">
            STEP {step + 1} OF {STEPS.length}
          </p>
          {step === 0 && (
            <>
              <h1 tabIndex="-1">What kind of business do you run?</h1>
              <p className="su-sub">
                Choose the closest match. You can change this later.
              </p>
              <fieldset className="su-types">
                <legend className="sr-only">Business type</legend>
                {BUSINESS_TYPES.map((type) => (
                  <label
                    key={type.label}
                    className={`su-type ${businessType === type.label ? "is-on" : ""}`}
                  >
                    <BusinessTypeIcon name={type.icon} />
                    <span className="su-type__label">{type.label}</span>
                    <input
                      className="su-type__radio"
                      type="radio"
                      name="business-type"
                      value={type.label}
                      checked={businessType === type.label}
                      onChange={() => {
                        setBusinessType(type.label);
                        setNotice("");
                      }}
                    />
                  </label>
                ))}
              </fieldset>
            </>
          )}

          {step === 1 && (
            <>
              <h1 tabIndex="-1">Add your business details.</h1>
              <p className="su-sub">
                Enter your business details and choose a password with at least 12 characters.
              </p>
              <div className="su-details">
                <div className="su-field">
                  <label htmlFor="business-name">Business name</label>
                  <input
                    id="business-name"
                    autoComplete="organization"
                    value={businessName}
                    onChange={(event) => setBusinessName(event.target.value)}
                    placeholder="For example, Kora Market"
                    maxLength={120}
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
                    maxLength={120}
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
                    maxLength={254}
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
                <PasswordField id="signup-password" label="Password" placeholder="Create a password"
                  minLength={12} value={password} onChange={(value) => {
                    setPassword(value);
                    registration.current = null;
                    setNotice("");
                  }} />
                <PasswordField id="signup-confirm-password" label="Confirm password" placeholder="Re-enter password"
                  value={confirmPassword} onChange={(value) => {
                    setConfirmPassword(value);
                    setNotice("");
                  }} />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 tabIndex="-1">Review your details.</h1>
              <p className="su-sub">
                Check that everything looks right before creating your account.
              </p>
              <dl className="su-review-details">
                {[
                  ["Business type", businessType],
                  ["Business name", businessName],
                  ["Your name", ownerName],
                  ["Email address", email],
                  ["Phone number", `+234 ${phone}`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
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
                disabled={submitting}
                onClick={() => {
                  setNotice("");
                  setStep((current) => current - 1);
                }}
              >
                Back
              </button>
            )}
            <button className="su-btn su-btn--primary" type="submit" disabled={submitting}>
              {step < STEPS.length - 1 ? "Continue" : submitting ? "Creating account…" : "Create account"}
            </button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}

export default Signup;
