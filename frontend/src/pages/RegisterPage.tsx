import { useState, type FormEvent } from 'react'
import { register } from '../api'
import './LoginPage.css'

interface RegisterPageProps {
    onBackToJobs?: () => void
    onNavigateToLogin: () => void
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(value: string): string | undefined {
    const trimmed = value.trim()
    if (!trimmed) return 'Please enter a valid email address.'
    if (!EMAIL_REGEX.test(trimmed)) {
        return 'Please enter a corrected email address (e.g., name@example.com).'
    }
    return undefined
}

function validatePassword(value: string): string | undefined {
    if (!value) return 'Please enter a password (8–72 characters).'
    if (value.length < 8 || value.length > 72) {
        return 'Please enter a corrected password between 8 and 72 characters.'
    }
    return undefined
}

function validateConfirmPassword(
    passwordVal: string,
    confirmVal: string,
): string | undefined {
    if (!confirmVal) return 'Please confirm your password.'
    if (passwordVal !== confirmVal) {
        return 'Passwords do not match. Please enter the same password.'
    }
    return undefined
}

export default function RegisterPage({
                                         onBackToJobs,
                                         onNavigateToLogin,
                                     }: RegisterPageProps) {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [role, setRole] = useState<'CANDIDATE' | 'RECRUITER'>('CANDIDATE')
    const [showPassword, setShowPassword] = useState(false)
    const [touched, setTouched] = useState<{
        fullName?: boolean
        email?: boolean
        password?: boolean
        confirmPassword?: boolean
    }>({})
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)

    const fullNameError =
        touched.fullName && !fullName.trim()
            ? 'Please enter your full name.'
            : undefined

    const emailError = touched.email ? validateEmail(email) : undefined

    const passwordError = touched.password
        ? validatePassword(password)
        : undefined

    const confirmPasswordError = touched.confirmPassword
        ? validateConfirmPassword(password, confirmPassword)
        : undefined

    function handleEmailChange(value: string) {
        setEmail(value)
        if (error) setError('')
        if (!touched.email && value.trim().length > 0) {
            setTouched((prev) => ({ ...prev, email: true }))
        }
    }

    function handlePasswordChange(value: string) {
        setPassword(value)
        if (error) setError('')
        if (!touched.password && value.length > 0) {
            setTouched((prev) => ({ ...prev, password: true }))
        }
    }

    function handleConfirmPasswordChange(value: string) {
        setConfirmPassword(value)
        if (error) setError('')
        if (!touched.confirmPassword && value.length > 0) {
            setTouched((prev) => ({ ...prev, confirmPassword: true }))
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccess('')

        setTouched({
            fullName: true,
            email: true,
            password: true,
            confirmPassword: true,
        })

        const nameMsg = !fullName.trim()
            ? 'Please enter your full name.'
            : undefined
        const emailMsg = validateEmail(email)
        const passwordMsg = validatePassword(password)
        const confirmMsg = validateConfirmPassword(password, confirmPassword)

        if (nameMsg || emailMsg || passwordMsg || confirmMsg) {
            setError(
                'Please check the highlighted fields before creating your account.',
            )
            return
        }

        setLoading(true)

        try {
            const result = await register({
                fullName: fullName.trim(),
                email: email.trim(),
                password,
                role,
            })

            setSuccess(
                `${role === 'RECRUITER' ? 'Recruiter' : 'Candidate'} account created for ${result.email}.`,
            )
            setFullName('')
            setEmail('')
            setPassword('')
            setConfirmPassword('')
            setTouched({})
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to create your account. Please try again.',
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="login-page">
            <section className="login-brand">
                <a className="login-logo" href="/">
                    <span className="login-logo-mark">W</span>
                    WorkerFind
                </a>

                <div className="login-brand-content">
                    <span className="login-eyebrow">YOUR NEXT CHAPTER</span>
                    <h1>Your next opportunity starts here.</h1>
                    <p>
                        Create your account to discover jobs or hire top talent
                        in one place.
                    </p>
                </div>

                <span className="login-brand-footer">
                    Your career. Your next move.
                </span>
            </section>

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

                    <div className="login-heading">
                        <span className="login-eyebrow">GET STARTED</span>
                        <h2>Create your account</h2>
                        <p>Choose your account type and take your next step.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form" noValidate>
                        <div className="login-field">
                            <label>I am registering as a</label>
                            <div className="role-selector-grid">
                                <button
                                    type="button"
                                    aria-pressed={role === 'CANDIDATE'}
                                    className={`role-selector-btn ${
                                        role === 'CANDIDATE' ? 'active' : ''
                                    }`}
                                    onClick={() => setRole('CANDIDATE')}
                                >
                                    <strong>Candidate</strong>
                                    <span>Find &amp; apply for jobs</span>
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={role === 'RECRUITER'}
                                    className={`role-selector-btn ${
                                        role === 'RECRUITER' ? 'active' : ''
                                    }`}
                                    onClick={() => setRole('RECRUITER')}
                                >
                                    <strong>Recruiter</strong>
                                    <span>Post jobs &amp; hire talent</span>
                                </button>
                            </div>
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-name">Full name</label>
                            <input
                                id="register-name"
                                type="text"
                                autoFocus
                                autoComplete="name"
                                maxLength={120}
                                placeholder="Your full name"
                                value={fullName}
                                onChange={(event) => {
                                    setFullName(event.target.value)
                                    if (error) setError('')
                                }}
                                onBlur={() =>
                                    setTouched((prev) => ({
                                        ...prev,
                                        fullName: true,
                                    }))
                                }
                            />
                            {fullNameError && (
                                <small className="field-validation-error">
                                    {fullNameError}
                                </small>
                            )}
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-email">Email address</label>
                            <input
                                id="register-email"
                                type="email"
                                autoComplete="email"
                                maxLength={255}
                                placeholder="you@example.com"
                                value={email}
                                onChange={(event) =>
                                    handleEmailChange(event.target.value)
                                }
                                onBlur={() =>
                                    setTouched((prev) => ({
                                        ...prev,
                                        email: true,
                                    }))
                                }
                            />
                            {emailError && (
                                <small className="field-validation-error">
                                    {emailError}
                                </small>
                            )}
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-password">Password</label>
                            <div className="login-password-input">
                                <input
                                    id="register-password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={72}
                                    placeholder="8–72 characters"
                                    value={password}
                                    onChange={(event) =>
                                        handlePasswordChange(event.target.value)
                                    }
                                    onBlur={() =>
                                        setTouched((prev) => ({
                                            ...prev,
                                            password: true,
                                        }))
                                    }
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
                            {passwordError && (
                                <small className="field-validation-error">
                                    {passwordError}
                                </small>
                            )}
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-confirm-password">
                                Confirm password
                            </label>
                            <input
                                id="register-confirm-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={72}
                                placeholder="Enter your password again"
                                value={confirmPassword}
                                onChange={(event) =>
                                    handleConfirmPasswordChange(
                                        event.target.value,
                                    )
                                }
                                onBlur={() =>
                                    setTouched((prev) => ({
                                        ...prev,
                                        confirmPassword: true,
                                    }))
                                }
                            />
                            {confirmPasswordError && (
                                <small className="field-validation-error">
                                    {confirmPasswordError}
                                </small>
                            )}
                        </div>

                        {error && (
                            <p className="login-error" role="alert">
                                {error}
                            </p>
                        )}

                        {success && (
                            <div role="status" className="register-success">
                                <p style={{ margin: 0 }}>{success}</p>
                                <button
                                    type="button"
                                    className="login-text-button"
                                    style={{ marginTop: '6px' }}
                                    onClick={onNavigateToLogin}
                                >
                                    Sign in now →
                                </button>
                            </div>
                        )}

                        <button
                            className="login-submit"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? 'Creating account...'
                                : `Create ${role === 'RECRUITER' ? 'Recruiter' : 'Candidate'} account`}
                        </button>
                    </form>

                    <p className="login-register-prompt">
                        Already have an account?{' '}
                        <button
                            type="button"
                            className="login-text-button"
                            onClick={onNavigateToLogin}
                        >
                            Sign in
                        </button>
                    </p>

                    <p className="login-security-note">
                        Secure registration powered by WorkerFind
                    </p>
                </div>
            </section>
        </main>
    )
}