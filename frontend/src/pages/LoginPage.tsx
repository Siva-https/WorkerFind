
import { useState, type FormEvent } from 'react'
import { login } from '../api'
import './LoginPage.css'

interface LoginPageProps {
    onLoginSuccess: (token: string, email: string, role: string) => void
    onNavigateToRegister: () => void
}

export default function LoginPage({
                                      onLoginSuccess,
                                      onNavigateToRegister,
                                  }: LoginPageProps) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await login({
                email: email.trim(),
                password,
            })

            console.log('Token field exists:', Boolean(response.accessToken))
            console.log('Token length:', response.accessToken?.length)
            console.log('JWT parts:', response.accessToken?.split('.').length)

            onLoginSuccess(response.accessToken, response.email,response.role ?? 'CANDIDATE',)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to sign in. Please try again.',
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

            <section className="login-form-section">
                <div className="login-form-wrapper">
                    <a className="login-mobile-logo" href="/">
                        <span className="login-logo-mark">W</span>
                        WorkerFind
                    </a>

                    <div className="login-heading">
                        <span className="login-eyebrow">WELCOME BACK</span>
                        <h2>Sign in to your account</h2>
                        <p>Enter your details to continue.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="login-field">
                            <label htmlFor="login-email">Email address</label>
                            <input
                                id="login-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="login-password">Password</label>
                            <div className="login-password-input">
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    required
                                />
                                <button
                                    type="button"
                                    className="login-show-password"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p className="login-error" role="alert">{error}</p>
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
                        Don't have an account?{' '}
                        <button
                            type="button"
                            className="login-text-button"
                            onClick={onNavigateToRegister}
                        >
                            Create account
                        </button>
                    </p>

                    <p className="login-security-note">
                        Secure sign-in powered by WorkerFind
                    </p>
                </div>
            </section>
        </main>
    )
}
