import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { authenticateUser, registerUser } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Field } from "../components/Common.jsx";

const ROLES = [
  { value: "User", label: "User", hint: "Follow teams and see their games" },
  { value: "Admin", label: "Admin", hint: "Also schedule games and enter scores" },
];

export default function Register() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "User",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const email = form.email.trim();
    try {
      const newId = await registerUser({ ...form, email });
      if (newId === -1) {
        setError("That email is already registered. Try signing in instead.");
        return;
      }
      if (!newId) {
        setError("The account couldn't be created. Please try again.");
        return;
      }
      // Sign the new account in right away.
      const found = await authenticateUser(email, form.password);
      if (found) {
        signIn(found);
        navigate("/", { replace: true });
      } else {
        navigate("/signin", { replace: true, state: { email } });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true" />
          CFB Tracker
        </div>
        <h1>Create an account</h1>
        <p className="subtitle">Pick the teams you follow after you sign up.</p>

        <form onSubmit={handleSubmit} className="form">
          <div className="form-row">
            <Field label="First name" htmlFor="firstName">
              <input
                id="firstName"
                autoComplete="given-name"
                required
                maxLength={50}
                value={form.firstName}
                onChange={update("firstName")}
              />
            </Field>
            <Field label="Last name" htmlFor="lastName">
              <input
                id="lastName"
                autoComplete="family-name"
                required
                maxLength={50}
                value={form.lastName}
                onChange={update("lastName")}
              />
            </Field>
          </div>
          <Field label="Email" htmlFor="regEmail">
            <input
              id="regEmail"
              type="email"
              autoComplete="email"
              required
              maxLength={50}
              value={form.email}
              onChange={update("email")}
            />
          </Field>
          <Field label="Password" htmlFor="regPassword">
            <input
              id="regPassword"
              type="password"
              autoComplete="new-password"
              required
              maxLength={50}
              value={form.password}
              onChange={update("password")}
            />
          </Field>

          <fieldset className="field">
            <legend>Account type</legend>
            <div className="segmented" role="radiogroup">
              {ROLES.map((role) => (
                <label key={role.value} className="segment">
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={form.role === role.value}
                    onChange={update("role")}
                  />
                  <span className="segment-label">{role.label}</span>
                  <span className="segment-hint">{role.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
