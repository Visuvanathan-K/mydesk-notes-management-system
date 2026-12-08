
import { useState } from 'react'
import NotesDashboard from './NotesDashboard'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function App() {
  const initialResetToken = new URLSearchParams(
    window.location.search
  ).get('token') || ''

  const [token, setToken] = useState(() => {
    return (
      localStorage.getItem('access_token') ||
      sessionStorage.getItem('access_token') ||
      ''
    )
  })

  const [mode, setMode] = useState(
    initialResetToken ? 'reset' : 'login'
  )

  const [showPassword, setShowPassword] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [resetToken, setResetToken] = useState(initialResetToken)

  const [rememberMe, setRememberMe] = useState(false)
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isLogin = mode === 'login'
  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (isRegister && password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setIsSubmitting(true)

    const endpoint = isLogin
      ? '/auth/login'
      : '/auth/register'

    const requestBody = isLogin
      ? {
        email,
        password,
      }
      : {
        name: name.trim(),
        email,
        password,
      }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Something went wrong. Please try again.'
        )
      }

      if (isLogin) {
        localStorage.removeItem('access_token')
        sessionStorage.removeItem('access_token')

        const storage = rememberMe
          ? localStorage
          : sessionStorage

        storage.setItem('access_token', data.access_token)

        setToken(data.access_token)
      } else {
        setMode('login')
        setName('')
        setEmail('')
        setPassword('')
        setConfirmPassword('')
        setMessage('Account created successfully! Please sign in.')
      }
    } catch (error) {
      setMessage(error.message || 'Unable to connect to the server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault()
    setMessage('')
    setIsSubmitting(true)

    try {
      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to process your request.'
        )
      }

      setMessage(data.message)
    } catch (error) {
      setMessage(error.message || 'Unable to connect to the server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token: resetToken,
            new_password: password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to reset password.'
        )
      }

      setMode('login')
      setPassword('')
      setConfirmPassword('')
      setResetToken('')
      setEmail('')

      // Remove the reset token from the browser URL
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      )

      setMessage(
        'Password reset successfully! Please sign in with your new password.'
      )
    } catch (error) {
      setMessage(error.message || 'Unable to connect to the server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setMessage('')
    setShowPassword(false)
  }

  function handleLogout() {
    localStorage.removeItem('access_token')
    sessionStorage.removeItem('access_token')

    setToken('')
    setName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setMessage('')
    setMode('login')
  }

  // Show dashboard after successful login
  if (token) {
    return (
      <NotesDashboard
        token={token}
        onLogout={handleLogout}
      />
    )
  }

  return (
    <main className="auth-page">
      <section className="auth-card">

        <div className="auth-left">

          <div className="brand">
            <div className="brand-icon">M</div>
            <span>MyDesk</span>
          </div>

          <div className="auth-content">

            <div className="welcome-text">

              <p className="eyebrow">
                {isLogin && 'WELCOME BACK'}
                {isRegister && 'GET STARTED'}
                {isForgot && 'ACCOUNT RECOVERY'}
                {isReset && 'CREATE NEW PASSWORD'}
              </p>

              <h1>
                {isLogin && (
                  <>
                    Your thoughts,
                    <br />
                    <span>all in one place.</span>
                  </>
                )}

                {isRegister && (
                  <>
                    Create your
                    <br />
                    <span>personal space.</span>
                  </>
                )}

                {isForgot && (
                  <>
                    Forgot your
                    <br />
                    <span>password?</span>
                  </>
                )}

                {isReset && (
                  <>
                    Secure your
                    <br />
                    <span>MyDesk account.</span>
                  </>
                )}
              </h1>

              <p className="subtitle">
                {isLogin &&
                  'Sign in to access your notes and keep your ideas organized.'}

                {isRegister &&
                  'Create an account and start organizing your thoughts with MyDesk.'}

                {isForgot &&
                  'Enter your registered email address. We will send you a password reset link.'}

                {isReset &&
                  'Enter a new password for your MyDesk account.'}
              </p>

            </div>

            {/* LOGIN AND REGISTRATION FORM */}
            {(isLogin || isRegister) && (
              <form onSubmit={handleSubmit}>

                {isRegister && (
                  <div className="form-group">
                    <label htmlFor="name">Full name</label>

                    <input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      required
                      maxLength={100}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email">Email address</label>

                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>

                  <div className="password-wrapper">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      required
                      minLength={8}
                    />

                    <button
                      type="button"
                      className="show-password"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {isRegister && (
                  <div className="form-group">
                    <label htmlFor="confirmPassword">
                      Confirm password
                    </label>

                    <input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      required
                      minLength={8}
                    />
                  </div>
                )}

                {isLogin && (
                  <div className="form-options">

                    <label className="remember-option">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(event) =>
                          setRememberMe(event.target.checked)
                        }
                      />

                      <span>Remember me</span>
                    </label>

                    <button
                      type="button"
                      className="text-button"
                      onClick={() => switchMode('forgot')}
                    >
                      Forgot password?
                    </button>

                  </div>
                )}

                <button
                  type="submit"
                  className="submit-button"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Please wait...'
                    : isLogin
                      ? 'Sign in'
                      : 'Create account'}

                  {!isSubmitting && <span>→</span>}
                </button>

                {message && (
                  <p className="status-message" role="status">
                    {message}
                  </p>
                )}

              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {isForgot && (
              <form onSubmit={handleForgotPassword}>

                <div className="form-group">
                  <label htmlFor="forgotEmail">
                    Email address
                  </label>

                  <input
                    id="forgotEmail"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="submit-button"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Sending...'
                    : 'Send reset link'}

                  {!isSubmitting && <span>→</span>}
                </button>

                {message && (
                  <p className="status-message" role="status">
                    {message}
                  </p>
                )}

                <p className="switch-text">
                  Remember your password?

                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                  >
                    Sign in
                  </button>
                </p>

              </form>
            )}

            {/* RESET PASSWORD FORM */}
            {isReset && (
              <form onSubmit={handleResetPassword}>

                <div className="form-group">
                  <label htmlFor="newPassword">
                    New password
                  </label>

                  <div className="password-wrapper">
                    <input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter new password"
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
                      }
                      required
                      minLength={8}
                    />

                    <button
                      type="button"
                      className="show-password"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirmNewPassword">
                    Confirm new password
                  </label>

                  <input
                    id="confirmNewPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    required
                    minLength={8}
                  />
                </div>

                <button
                  type="submit"
                  className="submit-button"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'Resetting...'
                    : 'Reset password'}

                  {!isSubmitting && <span>→</span>}
                </button>

                {message && (
                  <p className="status-message" role="status">
                    {message}
                  </p>
                )}

              </form>
            )}

            {/* LOGIN / REGISTER SWITCH */}
            {(isLogin || isRegister) && (
              <p className="switch-text">
                {isLogin
                  ? "Don't have an account?"
                  : 'Already have an account?'}

                <button
                  type="button"
                  onClick={() =>
                    switchMode(isLogin ? 'register' : 'login')
                  }
                >
                  {isLogin ? 'Create account' : 'Sign in'}
                </button>
              </p>
            )}

          </div>

          <p className="footer-text">
            © 2026 MyDesk. Your personal space for ideas.
          </p>

        </div>

        <div className="auth-right">

          <div className="right-content">

            <div className="illustration">
              <div className="note note-back"></div>

              <div className="note note-front">
                <div className="note-line short"></div>
                <div className="note-line"></div>
                <div className="note-line"></div>
                <div className="note-line medium"></div>

                <div className="note-check">
                  <span>✓</span>
                  <div className="note-line"></div>
                </div>
              </div>

              <div className="floating-dot dot-one"></div>
              <div className="floating-dot dot-two"></div>
            </div>

            <h2>Make space for your ideas.</h2>

            <p>
              Capture your thoughts, organize your notes, and find
              what matters whenever you need it.
            </p>

            <div className="feature-list">
              <span>✓ Simple and organized</span>
              <span>✓ Your notes in one place</span>
              <span>✓ Easy to search and manage</span>
            </div>

          </div>

        </div>

      </section>
    </main>
  )
}

export default App
