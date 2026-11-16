import { useState, type FormEvent } from 'react'
import { register } from '../api'
import './LoginPage.css'

interface RegisterPageProps {
    onNavigateToLogin: () => void
}

export default function RegisterPage({
                                         onNavigateToLogin,
                                     }: RegisterPageProps) {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [role, setRole] = useState<'CANDIDATE' | 'RECRUITER'>('CANDIDATE')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setSuccess('')

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        if (password.length < 8 || password.length > 72) {
            setError('Password must be between 8 and 72 characters.')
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
                `${role === 'RECRUITER' ? 'Recruiter' : 'Candidate'} account created successfully for ${result.email}. You can now sign in.`,
            )
            setFullName('')
            setEmail('')
            setPassword('')
            setConfirmPassword('')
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
                    <a className="login-mobile-logo" href="/">
                        <span className="login-logo-mark">W</span>
                        WorkerFind
                    </a>

                    <div className="login-heading">
                        <span className="login-eyebrow">GET STARTED</span>
                        <h2>Create your account</h2>
                        <p>Choose your account type and take your next step.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="login-field">
                            <label>I am registering as a</label>
                            <div className="role-selector-grid">
                                <button
                                    type="button"
                                    className={`role-selector-btn ${
                                        role === 'CANDIDATE' ? 'active' : ''
                                    }`}
                                    onClick={() => setRole('CANDIDATE')}
                                >
                                    <strong>Candidate</strong>
                                    <span>Find & apply for jobs</span>
                                </button>

                                <button
                                    type="button"
                                    className={`role-selector-btn ${
                                        role === 'RECRUITER' ? 'active' : ''
                                    }`}
                                    onClick={() => setRole('RECRUITER')}
                                >
                                    <strong>Recruiter</strong>
                                    <span>Post jobs & hire talent</span>
                                </button>
                            </div>
                        </div>

                        <div className="login-field">
                            <label htmlFor="register-name">Full name</label>
                            <input
                                id="register-name"
                                type="text"
                                autoComplete="name"
                                maxLength={120}
                                placeholder="Your full name"
                                value={fullName}
                                onChange={(event) =>
                                    setFullName(event.target.value)
                                }
                                required
                            />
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
                                    setEmail(event.target.value)
                                }
                                required
                            />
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
                                    placeholder="At least 8 characters"
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    required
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
                                    setConfirmPassword(event.target.value)
                                }
                                required
                            />
                        </div>

                        {error && (
                            <p className="login-error" role="alert">
                                {error}
                            </p>
                        )}

                        {success && (
                            <p role="status" className="register-success">
                                {success}
                            </p>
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