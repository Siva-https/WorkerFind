import { useState, type FormEvent } from 'react'
import { forgotPassword, login } from '../api'
import './LoginPage.css'

interface LoginPageProps {
    // Optional message passed when redirected from protected actions (like clicking "Apply Now")
    notice?: string
    // Optional callback to return to the jobs board without a full page reload
    onBackToJobs?: () => void
    // Callback triggered once login succeeds and returns JWT token, email, and role
    onLoginSuccess: (token: string, email: string, role?: string) => void
    // Callback to switch to the registration page
    onNavigateToRegister: () => void
}

// Standard email format check for client-side validation
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage({
                                      notice,
                                      onBackToJobs,
                                      onLoginSuccess,
                                      onNavigateToRegister,
                                  }: LoginPageProps) {
    // Switch between normal "login" view and inline "forgot" password reset view
    const [mode, setMode] = useState<'login' | 'forgot'>('login')

    // Form input state
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)

    // Field-level client validation errors shown below individual inputs
    const [fieldErrors, setFieldErrors] = useState<{
        email?: string
        password?: string
        confirmPassword?: string
    }>({})

    // Banner messages for API errors or password reset confirmation
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [loading, setLoading] = useState(false)

    // State for Forgot Password mode
    const [newPassword, setNewPassword] = useState('')
    const [confirmNewPassword, setConfirmNewPassword] = useState('')

    // Validates login fields before sending request to backend
    function validateLoginForm(): boolean {
        const errors: { email?: string; password?: string } = {}
        const trimmedEmail = email.trim()

        if (!trimmedEmail) {
            errors.email = 'Email address is required.'
        } else if (!EMAIL_REGEX.test(trimmedEmail)) {
            errors.email = 'Please enter a valid email address.'
        }

        if (!password) {
            errors.password = 'Password is required.'
        } else if (password.length < 8) {
            errors.password = 'Password must be at least 8 characters.'
        }

        setFieldErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Validates password reset fields before calling /api/auth/forgot-password
    function validateForgotForm(): boolean {
        const errors: {
            email?: string
            password?: string
            confirmPassword?: string
        } = {}
        const trimmedEmail = email.trim()

        if (!trimmedEmail) {
            errors.email = 'Email address is required.'
        } else if (!EMAIL_REGEX.test(trimmedEmail)) {
            errors.email = 'Please enter a valid email address.'
        }

        if (!newPassword) {
            errors.password = 'New password is required.'
        } else if (newPassword.length < 8 || newPassword.length > 72) {
            errors.password = 'Password must be between 8 and 72 characters.'
        }

        if (!confirmNewPassword) {
            errors.confirmPassword = 'Please confirm your new password.'
        } else if (newPassword !== confirmNewPassword) {
            errors.confirmPassword = 'Passwords do not match.'
        }

        setFieldErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Submits login credentials to backend
    async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccessMessage('')

        if (!validateLoginForm()) return

        setLoading(true)

        try {
            const response = await login({
                email: email.trim(),
                password,
            })

            onLoginSuccess(
                response.accessToken,
                response.email,
                response.role ?? 'CANDIDATE',
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to sign in. Please check your credentials.',
            )
        } finally {
            setLoading(false)
        }
    }

    // Submits new password to backend reset endpoint
    async function handleForgotSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccessMessage('')

        if (!validateForgotForm()) return

        setLoading(true)

        try {
            const res = await forgotPassword(email.trim(), newPassword)
            setSuccessMessage(
                res.message || 'Password updated! You can now sign in.',
            )
            setPassword('')
            setNewPassword('')
            setConfirmNewPassword('')
            setFieldErrors({})
            setMode('login')
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to reset password.',
            )
        } finally {
            setLoading(false)
        }
    }

    // Toggles between Sign In and Forgot Password views while clearing stale errors
    function switchMode(target: 'login' | 'forgot') {
        setMode(target)
        setError('')
        setSuccessMessage('')
        setFieldErrors({})
    }

    return (
        <main className="login-page">
            {/* Left branding panel */}
            <section className="login-brand">
                <a className="login-logo" href="/">
                    <span className="login-logo-mark">W</span>
                    WorkerFind
                </a>

                <div className="login-brand-content">
                    <span className="login-eyebrow">YOUR NEXT CHAPTER</span>
                    <h1>Find work that moves you forward.</h1>
                    <p>
                        Discover opportunities, build your career, and take
                        the next step with WorkerFind.
                    </p>
                </div>

                <span className="login-brand-footer">
                    Your career. Your next move.
                </span>
            </section>

            {/* Right authentication form panel */}
            <section className="login-form-section">
                <div className="login-form-wrapper">
                    <div className="login-top-bar">
                        <a className="login-mobile-logo" href="/">
                            <span className="login-logo-mark">W</span>
                            WorkerFind
                        </a>

                        {onBackToJobs && (
                            <button
                                type="button"
                                className="login-text-button"
                                onClick={onBackToJobs}
                            >
                                ← Back to jobs
                            </button>
                        )}
                    </div>

                    {mode === 'login' ? (
                        <>
                            <div className="login-heading">
                                <span className="login-eyebrow">WELCOME BACK</span>
                                <h2>Sign in to your account</h2>
                                <p>Enter your details to continue.</p>
                            </div>

                            {notice && (
                                <p className="register-success" role="status">
                                    {notice}
                                </p>
                            )}

                            <form
                                onSubmit={handleLoginSubmit}
                                className="login-form"
                                noValidate
                            >
                                <div className="login-field">
                                    <label htmlFor="login-email">Email address</label>
                                    <input
                                        id="login-email"
                                        type="email"
                                        autoFocus
                                        autoComplete="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(event) => {
                                            setEmail(event.target.value)
                                            if (error) setError('')
                                            if (fieldErrors.email) {
                                                setFieldErrors((prev) => ({
                                                    ...prev,
                                                    email: undefined,
                                                }))
                                            }
                                        }}
                                    />
                                    {fieldErrors.email && (
                                        <small className="field-validation-error">
                                            {fieldErrors.email}
                                        </small>
                                    )}
                                </div>

                                <div className="login-field">
                                    <div className="login-label-row">
                                        <label htmlFor="login-password">Password</label>
                                        <button
                                            type="button"
                                            className="login-text-button"
                                            style={{ fontSize: '13px' }}
                                            onClick={() => switchMode('forgot')}
                                        >
                                            Forgot password?
                                        </button>
                                    </div>
                                    <div className="login-password-input">
                                        <input
                                            id="login-password"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            placeholder="Enter your password"
                                            value={password}
                                            onChange={(event) => {
                                                setPassword(event.target.value)
                                                if (error) setError('')
                                                if (fieldErrors.password) {
                                                    setFieldErrors((prev) => ({
                                                        ...prev,
                                                        password: undefined,
                                                    }))
                                                }
                                            }}
                                        />
                                        <button
                                            type="button"
                                            className="login-show-password"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                        >
                                            {showPassword ? 'Hide' : 'Show'}
                                        </button>
                                    </div>
                                    {fieldErrors.password && (
                                        <small className="field-validation-error">
                                            {fieldErrors.password}
                                        </small>
                                    )}
                                </div>

                                {successMessage && (
                                    <p className="register-success" role="status">
                                        {successMessage}
                                    </p>
                                )}

                                {error && (
                                    <p className="login-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                <button
                                    className="login-submit"
                                    type="submit"
                                    disabled={loading}
                                >
                                    {loading ? 'Signing in...' : 'Sign in'}
                                </button>
                            </form>

                            <p className="login-register-prompt">
                                Don&apos;t have an account?{' '}
                                <button
                                    type="button"
                                    className="login-text-button"
                                    onClick={onNavigateToRegister}
                                >
                                    Create account
                                </button>
                            </p>
                        </>
                    ) : (
                        <>
                            {/* Inline Forgot Password Form */}
                            <div className="login-heading">
                                <span className="login-eyebrow">ACCOUNT RECOVERY</span>
                                <h2>Reset your password</h2>
                                <p>
                                    Enter your registered email and choose a new
                                    password (8–72 characters).
                                </p>
                            </div>

                            <form
                                onSubmit={handleForgotSubmit}
                                className="login-form"
                                noValidate
                            >
                                <div className="login-field">
                                    <label htmlFor="reset-email">Email address</label>
                                    <input
                                        id="reset-email"
                                        type="email"
                                        autoFocus
                                        autoComplete="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(event) => {
                                            setEmail(event.target.value)
                                            if (error) setError('')
                                            if (fieldErrors.email) {
                                                setFieldErrors((prev) => ({
                                                    ...prev,
                                                    email: undefined,
                                                }))
                                            }
                                        }}
                                    />
                                    {fieldErrors.email && (
                                        <small className="field-validation-error">
                                            {fieldErrors.email}
                                        </small>
                                    )}
                                </div>

                                <div className="login-field">
                                    <label htmlFor="reset-new-password">
                                        New password
                                    </label>
                                    <div className="login-password-input">
                                        <input
                                            id="reset-new-password"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="At least 8 characters"
                                            value={newPassword}
                                            onChange={(event) => {
                                                setNewPassword(event.target.value)
                                                if (error) setError('')
                                                if (fieldErrors.password) {
                                                    setFieldErrors((prev) => ({
                                                        ...prev,
                                                        password: undefined,
                                                    }))
                                                }
                                            }}
                                        />
                                        <button
                                            type="button"
                                            className="login-show-password"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                        >
                                            {showPassword ? 'Hide' : 'Show'}
                                        </button>
                                    </div>
                                    {fieldErrors.password && (
                                        <small className="field-validation-error">
                                            {fieldErrors.password}
                                        </small>
                                    )}
                                </div>

                                <div className="login-field">
                                    <label htmlFor="reset-confirm-password">
                                        Confirm new password
                                    </label>
                                    <input
                                        id="reset-confirm-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        placeholder="Re-enter new password"
                                        value={confirmNewPassword}
                                        onChange={(event) => {
                                            setConfirmNewPassword(
                                                event.target.value,
                                            )
                                            if (error) setError('')
                                            if (fieldErrors.confirmPassword) {
                                                setFieldErrors((prev) => ({
                                                    ...prev,
                                                    confirmPassword: undefined,
                                                }))
                                            }
                                        }}
                                    />
                                    {fieldErrors.confirmPassword && (
                                        <small className="field-validation-error">
                                            {fieldErrors.confirmPassword}
                                        </small>
                                    )}
                                </div>

                                {error && (
                                    <p className="login-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                <button
                                    className="login-submit"
                                    type="submit"
                                    disabled={loading}
                                >
                                    {loading
                                        ? 'Resetting password...'
                                        : 'Reset password'}
                                </button>
                            </form>

                            <p className="login-register-prompt">
                                Remembered your password?{' '}
                                <button
                                    type="button"
                                    className="login-text-button"
                                    onClick={() => switchMode('login')}
                                >
                                    Back to Sign in
                                </button>
                            </p>
                        </>
                    )}

                    <p className="login-security-note">
                        Secure sign-in powered by WorkerFind
                    </p>
                </div>
            </section>
        </main>
    )
}