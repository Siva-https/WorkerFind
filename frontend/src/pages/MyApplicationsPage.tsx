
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
} from 'lucide-react'

import {
    getMyApplications,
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

    async function handleWithdraw(applicationId: number) {
        const confirmed = window.confirm(
            'Are you sure you want to withdraw this application?',
        )

        if (!confirmed) return

        try {
            const updatedApplication = await withdrawApplication(applicationId)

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
                    : 'Unable to withdraw application.',
            )
        }
    }

    useEffect(() => {
        void loadApplications()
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

                                    {application.offerStatus && (
                                        <section>
                                            <h4>Offer Details</h4>

                                            <p>
                                                Offer Status: {application.offerStatus}
                                            </p>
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
                                            onClick={() =>
                                                void handleWithdraw(application.id)
                                            }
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
        </main>
    )
}

export default MyApplicationsPage
