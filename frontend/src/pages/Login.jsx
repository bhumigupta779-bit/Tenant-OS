import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import { useTenant } from '../hooks/useTenant.js';
import '../styles/login.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateField(name, value) {
  if (name === 'email') {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Email address is required.';
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Please enter a valid email address.';
    }
    return '';
  }

  if (name === 'password') {
    if (!value.trim()) {
      return 'Password is required.';
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    return '';
  }

  return '';
}

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Login() {
  const { tenant } = useTenant();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });
  const [errors, setErrors] = useState({
    email: '',
    password: '',
  });
  const [notice, setNotice] = useState(null);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (notice) {
      setNotice(null);
    }

    if (type !== 'checkbox' && (touched[name] || errors[name])) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, nextValue),
      }));
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;

    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value),
    }));
  }

  function handleForgotPassword(event) {
    event.preventDefault();
    setNotice({
      type: 'info',
      message:
        'Password recovery will be available once backend services are connected.',
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
    };

    setTouched({ email: true, password: true });
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      setNotice(null);
      return;
    }

    setNotice({
      type: 'info',
      message:
        'Form validation passed. Authentication API integration will be added in a future step.',
    });
  }

  const passwordToggleButton = (
    <button
      type="button"
      className="password-toggle-btn"
      onClick={() => setShowPassword((prev) => !prev)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
    >
      <EyeIcon visible={showPassword} />
    </button>
  );

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-header">
          <Logo />
          <h1 id="login-heading" className="login-title">
            Welcome Back
          </h1>
          <p className="login-subtitle">Sign in to access your workspace.</p>
        </div>

        {notice && (
          <div className={`login-notice login-notice--${notice.type}`} role="status">
            {notice.message}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="email"
            name="email"
            type="email"
            label="Work Email"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="name@company.com"
            autoComplete="email"
            error={errors.email}
            required
          />

          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            label="Password"
            value={formData.password}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password}
            rightElement={passwordToggleButton}
            required
          />

          <div className="login-options">
            <label className="checkbox-label" htmlFor="rememberMe">
              <input
                id="rememberMe"
                name="rememberMe"
                type="checkbox"
                className="checkbox-input"
                checked={formData.rememberMe}
                onChange={handleChange}
              />
              <span>Remember me</span>
            </label>

            <a
              href="#forgot-password"
              className="forgot-password-link"
              onClick={handleForgotPassword}
            >
              Forgot password?
            </a>
          </div>

          <Button type="submit" variant="primary" fullWidth>
            Sign In
          </Button>
        </form>

        <p className="login-footer-note">
          {tenant?.name
            ? `${tenant.name} workspace • Powered by TenantOS`
            : 'Multi-tenant B2B workspace access powered by TenantOS'}
        </p>
      </section>
    </main>
  );
}

export default Login;
