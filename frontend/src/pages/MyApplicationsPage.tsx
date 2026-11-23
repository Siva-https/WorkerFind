import { useEffect, useState } from 'react'
import {
    ArrowLeft,
    BriefcaseBusiness,
    CalendarDays,
    Clock3,
    LoaderCircle,
    RefreshCw,
    CheckCircle2,
    Circle,
    XCircle,
    Video,
    MapPin,
    AlertTriangle,
} from 'lucide-react'

import {
    getMyApplications,
    respondToOffer,
    withdrawApplication,
    type JobApplicationResponse,
} from '../api'

import './MyApplicationsPage.css'

interface Props {
    onBack: () => void
}

function formatDate(value: string) {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return value

    return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

function formatDateTime(value: string) {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return value

    return date.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    })
}

function getStatusClass(status: string) {
    switch (status.toUpperCase()) {
        case 'SHORTLISTED':
        case 'INTERVIEW':
        case 'OFFERED':
            return 'application-status-success'
        case 'REJECTED':
            return 'application-status-rejected'
        case 'WITHDRAWN':
            return 'application-status-muted'
        default:
            return 'application-status-pending'
    }
}

const applicationStages = [
    { status: 'APPLIED', label: 'Application Submitted' },
    { status: 'UNDER_REVIEW', label: 'Under Review' },
    { status: 'SHORTLISTED', label: 'Shortlisted' },
    { status: 'INTERVIEW', label: 'Interview' },
    { status: 'OFFERED', label: 'Offer' },
]

function ApplicationTimeline({ status }: { status: string }) {
    const currentStatus = status.toUpperCase()

    if (currentStatus === 'REJECTED') {
        return (
            <div className="application-timeline">
                <div className="application-timeline-item">
                    <CheckCircle2 size={20} />
                    <span>Application submitted</span>
                </div>

                <div className="application-timeline-item rejected">
                    <XCircle size={20} />
                    <span>Application rejected</span>
                </div>
            </div>
        )
    }

    if (currentStatus === 'WITHDRAWN') {
        return (
            <div className="application-timeline">
                <div className="application-timeline-item">
                    <CheckCircle2 size={20} />
                    <span>Application submitted</span>
                </div>

                <div className="application-timeline-item">
                    <XCircle size={20} />
                    <span>Application withdrawn</span>
                </div>
            </div>
        )
    }

    const currentIndex = applicationStages.findIndex(
        stage => stage.status === currentStatus,
    )

    return (
        <div className="application-timeline">
            {applicationStages.map((stage, index) => {
                const completed = currentIndex >= index
                const current = currentIndex === index

                return (
                    <div
                        className={`application-timeline-item ${
                            completed ? 'completed' : ''
                        } ${current ? 'current' : ''}`}
                        key={stage.status}
                    >
                        {completed
                            ? <CheckCircle2 size={20} />
                            : <Circle size={20} />
                        }

                        <div>
                            <strong>{stage.label}</strong>

                            {current && (
                                <small>Current stage</small>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

function MyApplicationsPage({ onBack }: Props) {
    const [applications, setApplications] = useState<JobApplicationResponse[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    // Tracks which application's Yes/No offer button is currently saving
    const [respondingOfferId, setRespondingOfferId] = useState<number | null>(null)
    // Stores the application pending withdrawal confirmation inside the custom popup
    const [withdrawTarget, setWithdrawTarget] = useState<JobApplicationResponse | null>(null)
    const [withdrawing, setWithdrawing] = useState(false)

    async function loadApplications() {
        setLoading(true)
        setError('')

        try {
            const result = await getMyApplications()
            setApplications(result)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to load your applications.',
            )
        } finally {
            setLoading(false)
        }
    }

    // Confirms withdrawal from the custom popup modal
    async function handleConfirmWithdraw() {
        if (!withdrawTarget) return

        setWithdrawing(true)
        try {
            const updatedApplication = await withdrawApplication(withdrawTarget.id)

            setApplications(previous =>
                previous.map(application =>
                    application.id === withdrawTarget.id
                        ? updatedApplication
                        : application,
                ),
            )
            setWithdrawTarget(null)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to withdraw application.',
            )
            setWithdrawTarget(null)
        } finally {
            setWithdrawing(false)
        }
    }

    // Saves the candidate's Yes (true) or No (false) decision on an offered job
    async function handleOfferDecision(applicationId: number, accepted: boolean) {
        setRespondingOfferId(applicationId)

        try {
            const updatedApplication = await respondToOffer(applicationId, accepted)

            setApplications(previous =>
                previous.map(application =>
                    application.id === applicationId
                        ? updatedApplication
                        : application,
                ),
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to update offer decision.',
            )
        } finally {
            setRespondingOfferId(null)
        }
    }

    useEffect(() => {
        let active = true

        async function fetchInitialApplications() {
            try {
                const result = await getMyApplications()
                if (!active) return
                setApplications(result)
                setError('')
            } catch (err) {
                if (!active) return
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load your applications.',
                )
            } finally {
                if (active) setLoading(false)
            }
        }

        void fetchInitialApplications()

        return () => {
            active = false
        }
    }, [])

    return (
        <main className="applications-page">
            <div className="applications-container">

                <button
                    className="applications-back"
                    type="button"
                    onClick={onBack}
                >
                    <ArrowLeft size={17} />
                    Back to jobs
                </button>

                <header className="applications-heading">
                    <div className="applications-heading-icon">
                        <BriefcaseBusiness size={27} />
                    </div>

                    <div>
                        <p className="applications-eyebrow">
                            CANDIDATE DASHBOARD
                        </p>

                        <h1>My Applications</h1>

                        <p>
                            Track your applications and recruitment progress.
                        </p>
                    </div>
                </header>

                {!loading && !error && (
                    <div className="applications-summary">
                        <div>
                            <span>Total applications</span>
                            <strong>{applications.length}</strong>
                        </div>

                        <div>
                            <span>In review</span>
                            <strong>
                                {applications.filter(app =>
                                    ['APPLIED', 'UNDER_REVIEW']
                                        .includes(app.status.toUpperCase()),
                                ).length}
                            </strong>
                        </div>

                        <div>
                            <span>Shortlisted</span>
                            <strong>
                                {applications.filter(app =>
                                    ['SHORTLISTED', 'INTERVIEW']
                                        .includes(app.status.toUpperCase()),
                                ).length}
                            </strong>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="applications-state">
                        <LoaderCircle
                            className="applications-spin"
                            size={28}
                        />

                        <h2>Loading applications</h2>

                        <p>Retrieving your application history...</p>
                    </div>
                ) : error ? (
                    <div className="applications-state">
                        <h2>Unable to load applications</h2>

                        <p role="alert">{error}</p>

                        <button
                            className="applications-primary-button"
                            type="button"
                            onClick={() => void loadApplications()}
                        >
                            <RefreshCw size={16} />
                            Try again
                        </button>
                    </div>
                ) : applications.length === 0 ? (
                    <div className="applications-state">
                        <div className="applications-empty-icon">
                            <BriefcaseBusiness size={30} />
                        </div>

                        <h2>No applications yet</h2>

                        <p>
                            Jobs you apply for will appear here so you can
                            track their status.
                        </p>

                        <button
                            className="applications-primary-button"
                            type="button"
                            onClick={onBack}
                        >
                            Browse jobs
                        </button>
                    </div>
                ) : (
                    <section className="applications-list">

                        <div className="applications-list-heading">
                            <h2>Your application history</h2>

                            <button
                                className="applications-refresh"
                                type="button"
                                onClick={() => void loadApplications()}
                                disabled={loading}
                            >
                                <RefreshCw size={15} />
                                Refresh
                            </button>
                        </div>

                        {applications.map(application => (
                            <article
                                className="application-card"
                                key={application.id}
                            >
                                <div className="application-job-icon">
                                    <BriefcaseBusiness size={22} />
                                </div>

                                <div className="application-card-content">

                                    <div className="application-card-top">
                                        <div>
                                            <h3>{application.jobTitle}</h3>

                                            <p className="application-reference">
                                                Application #{application.id}
                                            </p>
                                        </div>

                                        <span
                                            className={`application-status ${getStatusClass(application.status)}`}
                                        >
                                            {application.status.replaceAll('_', ' ')}
                                        </span>
                                    </div>

                                    <div className="application-card-meta">
                                        <span>
                                            <CalendarDays size={15} />
                                            Applied {formatDate(application.appliedAt)}
                                        </span>

                                        <span>
                                            <Clock3 size={15} />
                                            Updated {formatDate(application.updatedAt)}
                                        </span>
                                    </div>

                                    <section className="application-progress">
                                        <h4>Application Progress</h4>

                                        <ApplicationTimeline
                                            status={application.status}
                                        />
                                    </section>

                                    {application.interviewDate && (
                                        <section className="candidate-interview-details">
                                            <h4>
                                                <CalendarDays size={18} />
                                                Interview Details
                                            </h4>

                                            <p>
                                                <CalendarDays size={15} />
                                                {formatDateTime(application.interviewDate)}
                                            </p>

                                            {application.interviewType === 'ONLINE' && (
                                                <p>
                                                    <Video size={15} />
                                                    Online Interview
                                                </p>
                                            )}

                                            {application.interviewType === 'IN_PERSON' && (
                                                <p>
                                                    <MapPin size={15} />
                                                    In-person Interview
                                                </p>
                                            )}

                                            {application.meetingLink && (
                                                <a
                                                    href={application.meetingLink}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    Join Interview
                                                </a>
                                            )}

                                            {application.interviewLocation && (
                                                <p>
                                                    Location: {application.interviewLocation}
                                                </p>
                                            )}

                                            {application.interviewInstructions && (
                                                <p>
                                                    Instructions: {application.interviewInstructions}
                                                </p>
                                            )}

                                            {application.interviewStatus && (
                                                <p>
                                                    Interview Status: {application.interviewStatus}
                                                </p>
                                            )}
                                        </section>
                                    )}

                                    {(application.status.toUpperCase() === 'OFFERED' || application.offerStatus) && (
                                        <section className="candidate-interview-details">
                                            <h4>Offer Details</h4>

                                            <p>
                                                Offer Status:{' '}
                                                <strong>
                                                    {application.offerStatus === 'ACCEPTED'
                                                        ? 'Accepted (Yes)'
                                                        : application.offerStatus === 'DECLINED'
                                                            ? 'Declined (No)'
                                                            : application.offerStatus || 'PENDING'}
                                                </strong>
                                            </p>

                                            {application.status.toUpperCase() === 'OFFERED' && (
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '10px',
                                                        marginTop: '8px',
                                                        flexWrap: 'wrap',
                                                    }}
                                                >
                                                    <span>Accept Offer?</span>

                                                    <div
                                                        role="group"
                                                        aria-label="Offer decision toggle"
                                                        style={{
                                                            display: 'inline-flex',
                                                            borderRadius: '8px',
                                                            overflow: 'hidden',
                                                            border: '1px solid #cbd5e1',
                                                        }}
                                                    >
                                                        <button
                                                            type="button"
                                                            disabled={respondingOfferId === application.id}
                                                            onClick={() =>
                                                                void handleOfferDecision(application.id, true)
                                                            }
                                                            style={{
                                                                padding: '6px 16px',
                                                                border: 'none',
                                                                fontWeight: 600,
                                                                cursor: 'pointer',
                                                                background:
                                                                    application.offerStatus === 'ACCEPTED'
                                                                        ? '#059669'
                                                                        : '#ffffff',
                                                                color:
                                                                    application.offerStatus === 'ACCEPTED'
                                                                        ? '#ffffff'
                                                                        : '#334155',
                                                            }}
                                                        >
                                                            Yes
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={respondingOfferId === application.id}
                                                            onClick={() =>
                                                                void handleOfferDecision(application.id, false)
                                                            }
                                                            style={{
                                                                padding: '6px 16px',
                                                                border: 'none',
                                                                borderLeft: '1px solid #cbd5e1',
                                                                fontWeight: 600,
                                                                cursor: 'pointer',
                                                                background:
                                                                    application.offerStatus === 'DECLINED'
                                                                        ? '#dc2626'
                                                                        : '#ffffff',
                                                                color:
                                                                    application.offerStatus === 'DECLINED'
                                                                        ? '#ffffff'
                                                                        : '#334155',
                                                            }}
                                                        >
                                                            No
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )}

                                    {application.coverLetter && (
                                        <details className="application-cover-letter">
                                            <summary>View cover letter</summary>
                                            <p>{application.coverLetter}</p>
                                        </details>
                                    )}

                                    {application.status.toUpperCase() === 'APPLIED' && (
                                        <button
                                            className="applications-withdraw-button"
                                            type="button"
                                            onClick={() => setWithdrawTarget(application)}
                                        >
                                            Withdraw Application
                                        </button>
                                    )}

                                </div>
                            </article>
                        ))}
                    </section>
                )}
            </div>

            {/* Custom Withdraw Confirmation Popup Modal */}
            {withdrawTarget && (
                <div
                    className="withdraw-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="withdraw-modal-title"
                    onClick={() => {
                        if (!withdrawing) setWithdrawTarget(null)
                    }}
                >
                    <div
                        className="withdraw-modal-card"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="withdraw-modal-icon">
                            <AlertTriangle size={24} />
                        </div>

                        <h3 id="withdraw-modal-title">Withdraw Application?</h3>

                        <p>
                            Are you sure you want to withdraw your application for{' '}
                            <strong>{withdrawTarget.jobTitle}</strong> (Application #
                            {withdrawTarget.id})? This action cannot be undone.
                        </p>

                        <div className="withdraw-modal-actions">
                            <button
                                type="button"
                                className="withdraw-modal-cancel"
                                disabled={withdrawing}
                                onClick={() => setWithdrawTarget(null)}
                            >
                                Keep Application
                            </button>

                            <button
                                type="button"
                                className="withdraw-modal-confirm"
                                disabled={withdrawing}
                                onClick={() => void handleConfirmWithdraw()}
                            >
                                {withdrawing ? 'Withdrawing...' : 'Yes, Withdraw'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    )
}

export default MyApplicationsPage