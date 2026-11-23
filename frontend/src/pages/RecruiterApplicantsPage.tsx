import {useEffect, useState} from 'react'
import {
    getRecruiterJobApplications,
    updateRecruiterApplicationStatus,
    scheduleRecruiterInterview,
    downloadRecruiterCandidateCv,
    type RecruiterApplication,
    type ScheduleInterviewRequest,
} from '../api'
import './RecruiterDashboardPage.css'

interface RecruiterApplicantsPageProps {
    jobId: number
    jobTitle: string
    onBack: () => void
}

// Maps application status to your existing .job-status pill classes
function getApplicantStatusClass(status: string) {
    switch (status.toUpperCase()) {
        case 'SHORTLISTED':
        case 'INTERVIEW':
        case 'OFFERED':
            return 'published'
        case 'REJECTED':
            return 'closed'
        case 'WITHDRAWN':
            return 'archived'
        default:
            return 'draft'
    }
}

function RecruiterApplicantsPage({
                                     jobId,
                                     jobTitle,
                                     onBack,
                                 }: RecruiterApplicantsPageProps) {
    const [applications, setApplications] = useState<RecruiterApplication[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [interviewForms, setInterviewForms] = useState<
        Record<number, ScheduleInterviewRequest>
    >({})
    const [submittingInterviewId, setSubmittingInterviewId] = useState<number | null>(null)
    const [downloadingApplicationId, setDownloadingApplicationId] =
        useState<number | null>(null)

    // Fetch applicants for this job when the page loads or jobId changes
    useEffect(() => {
        async function loadApplications() {
            try {
                const data = await getRecruiterJobApplications(jobId)
                setApplications(data)
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load applicants.',
                )
            } finally {
                setLoading(false)
            }
        }

        void loadApplications()
    }, [jobId])

    // Update a single field inside the per-application interview form state
    function updateInterviewForm(
        applicationId: number,
        field: keyof ScheduleInterviewRequest,
        value: string,
    ) {
        setInterviewForms(previous => ({
            ...previous,
            [applicationId]: {
                ...previous[applicationId],
                [field]: value,
            },
        }))
    }

    // Submit scheduled interview details and move candidate to INTERVIEW stage
    async function handleScheduleInterview(applicationId: number) {
        const form = interviewForms[applicationId]

        if (!form || !form.interviewDate) {
            setError('Please select an interview date and time.')
            return
        }

        if (form.interviewType === 'ONLINE' && !form.meetingLink?.trim()) {
            setError('Please enter the meeting link.')
            return
        }

        if (form.interviewType === 'IN_PERSON' && !form.interviewLocation?.trim()) {
            setError('Please enter the interview location.')
            return
        }

        try {
            setError('')
            setSubmittingInterviewId(applicationId)

            const request: ScheduleInterviewRequest = {
                ...form,
                interviewDate: new Date(form.interviewDate).toISOString(),
                meetingLink: form.interviewType === 'ONLINE'
                    ? form.meetingLink
                    : null,
                interviewLocation: form.interviewType === 'IN_PERSON'
                    ? form.interviewLocation
                    : null,
                interviewInstructions: form.interviewInstructions || null,
            }

            const updated = await scheduleRecruiterInterview(
                applicationId,
                request,
            )

            setApplications(previous =>
                previous.map(item =>
                    item.id === updated.id ? updated : item,
                ),
            )

            setInterviewForms(previous => {
                const next = {...previous}
                delete next[applicationId]
                return next
            })
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to schedule interview.',
            )
        } finally {
            setSubmittingInterviewId(null)
        }
    }

    // Update application hiring stage (including sending offer after INTERVIEW -> OFFERED)
    async function handleStatusChange(
        applicationId: number,
        newStatus: string,
    ) {
        try {
            setError('')

            const updated = await updateRecruiterApplicationStatus(
                applicationId,
                newStatus,
            )

            setApplications(previous =>
                previous.map(item =>
                    item.id === updated.id ? updated : item,
                ),
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Status update failed.',
            )
        }
    }

    // Download candidate CV PDF
    async function handleDownloadCv(applicationId: number) {
        try {
            setDownloadingApplicationId(applicationId)

            const blob = await downloadRecruiterCandidateCv(applicationId)
            const url = window.URL.createObjectURL(blob)

            const link = document.createElement('a')
            link.href = url
            link.download = `candidate-${applicationId}-cv.pdf`

            document.body.appendChild(link)
            link.click()
            link.remove()

            window.URL.revokeObjectURL(url)
        } catch (error) {
            alert(
                error instanceof Error
                    ? error.message
                    : 'Unable to download CV.'
            )
        } finally {
            setDownloadingApplicationId(null)
        }
    }

    const totalCount = applications.length
    const inReviewCount = applications.filter(app =>
        ['APPLIED', 'UNDER_REVIEW'].includes(app.status),
    ).length
    const interviewStageCount = applications.filter(app =>
        ['SHORTLISTED', 'INTERVIEW'].includes(app.status),
    ).length
    const offeredCount = applications.filter(app => app.status === 'OFFERED').length
    const acceptedCount = applications.filter(app => app.offerStatus === 'ACCEPTED').length

    return (
        <main className="recruiter-dashboard">
            <header className="recruiter-dashboard-header">
                <div>
                    <h1>Applicants</h1>
                    <p>{jobTitle}</p>
                </div>

                <div>
                    <button type="button" onClick={onBack}>
                        ← Back to Dashboard
                    </button>
                </div>
            </header>

            {loading && <p>Loading applicants...</p>}

            {error && <p className="error-message" role="alert">{error}</p>}

            {!loading && !error && (
                <>
                    <section className="recruiter-stats">
                        <div className="stat-card">
                            <h2>{totalCount}</h2>
                            <p>Total Applicants</p>
                        </div>

                        <div className="stat-card">
                            <h2>{inReviewCount}</h2>
                            <p>In Review</p>
                        </div>

                        <div className="stat-card">
                            <h2>{interviewStageCount}</h2>
                            <p>Shortlisted / Interview</p>
                        </div>

                        <div className="stat-card">
                            <h2>{offeredCount}</h2>
                            <p>Offers Sent</p>
                        </div>

                        <div className="stat-card">
                            <h2>{acceptedCount}</h2>
                            <p>Offers Accepted</p>
                        </div>
                    </section>

                    <section className="recruiter-jobs">
                        <h2>Candidate Applications</h2>

                        {applications.length === 0 ? (
                            <p>No candidates have applied for this job yet.</p>
                        ) : (
                            <div className="recruiter-job-list">
                                {applications.map(application => (
                                    <article
                                        className="recruiter-job-card"
                                        key={application.id}
                                    >
                                        <div>
                                            <h3>{application.candidateEmail}</h3>

                                            <p>
                                                Application #{application.id}
                                                {' · '}
                                                Applied{' '}
                                                {new Date(application.appliedAt).toLocaleDateString('en-IN', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </p>

                                            <p>
                                                <strong>Cover Letter:</strong>{' '}
                                                {application.coverLetter || 'No cover letter provided.'}
                                            </p>

                                            {application.interviewDate && (
                                                <div
                                                    style={{
                                                        marginTop: '12px',
                                                        padding: '12px 14px',
                                                        borderRadius: '8px',
                                                        background: '#f8fafc',
                                                        border: '1px solid #e2e8f0',
                                                    }}
                                                >
                                                    <p>
                                                        <strong>Interview:</strong>{' '}
                                                        {new Date(application.interviewDate).toLocaleString('en-IN', {
                                                            dateStyle: 'medium',
                                                            timeStyle: 'short',
                                                        })}
                                                        {' · '}
                                                        {application.interviewType}
                                                    </p>

                                                    {application.meetingLink && (
                                                        <p>
                                                            <strong>Meeting Link:</strong>{' '}
                                                            <a
                                                                href={application.meetingLink}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                style={{
                                                                    color: '#2563eb',
                                                                    textDecoration: 'underline',
                                                                    fontWeight: 600,
                                                                }}
                                                            >
                                                                Join Interview
                                                            </a>
                                                        </p>
                                                    )}

                                                    {application.interviewLocation && (
                                                        <p>
                                                            <strong>Location:</strong>{' '}
                                                            {application.interviewLocation}
                                                        </p>
                                                    )}

                                                    {application.interviewInstructions && (
                                                        <p>
                                                            <strong>Instructions:</strong>{' '}
                                                            {application.interviewInstructions}
                                                        </p>
                                                    )}

                                                    {application.interviewStatus && (
                                                        <p>
                                                            <strong>Interview Status:</strong>{' '}
                                                            {application.interviewStatus}
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {(application.status === 'OFFERED' || application.offerStatus) && (
                                                <div
                                                    style={{
                                                        marginTop: '10px',
                                                        padding: '10px 14px',
                                                        borderRadius: '8px',
                                                        background:
                                                            application.offerStatus === 'ACCEPTED'
                                                                ? '#dcfce7'
                                                                : application.offerStatus === 'DECLINED'
                                                                    ? '#fee2e2'
                                                                    : '#eff6ff',
                                                    }}
                                                >
                                                    <p style={{color: '#1e293b', fontWeight: 600}}>
                                                        Offer Decision:{' '}
                                                        {application.offerStatus === 'ACCEPTED'
                                                            ? 'ACCEPTED (Candidate selected Yes)'
                                                            : application.offerStatus === 'DECLINED'
                                                                ? 'DECLINED (Candidate selected No)'
                                                                : application.offerStatus || 'PENDING'}
                                                    </p>
                                                </div>
                                            )}

                                            {application.status === 'SHORTLISTED' &&
                                                !application.interviewDate &&
                                                interviewForms[application.id] && (
                                                    <div
                                                        style={{
                                                            marginTop: '14px',
                                                            padding: '14px',
                                                            borderRadius: '8px',
                                                            background: '#f8fafc',
                                                            border: '1px solid #cbd5e1',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            gap: '10px',
                                                        }}
                                                    >
                                                        <h4 style={{margin: 0}}>
                                                            Schedule Candidate Interview
                                                        </h4>

                                                        <label>
                                                            Interview Date and Time
                                                            <input
                                                                type="datetime-local"
                                                                value={interviewForms[application.id].interviewDate}
                                                                onChange={event =>
                                                                    updateInterviewForm(
                                                                        application.id,
                                                                        'interviewDate',
                                                                        event.target.value,
                                                                    )
                                                                }
                                                                required
                                                            />
                                                        </label>

                                                        <label>
                                                            Interview Type
                                                            <select
                                                                value={interviewForms[application.id].interviewType}
                                                                onChange={event =>
                                                                    updateInterviewForm(
                                                                        application.id,
                                                                        'interviewType',
                                                                        event.target.value,
                                                                    )
                                                                }
                                                            >
                                                                <option value="ONLINE">Online</option>
                                                                <option value="IN_PERSON">In Person</option>
                                                            </select>
                                                        </label>

                                                        {interviewForms[application.id].interviewType === 'ONLINE' && (
                                                            <label>
                                                                Meeting Link
                                                                <input
                                                                    type="url"
                                                                    placeholder="https://meet.google.com/..."
                                                                    value={interviewForms[application.id].meetingLink || ''}
                                                                    onChange={event =>
                                                                        updateInterviewForm(
                                                                            application.id,
                                                                            'meetingLink',
                                                                            event.target.value,
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </label>
                                                        )}

                                                        {interviewForms[application.id].interviewType === 'IN_PERSON' && (
                                                            <label>
                                                                Interview Location
                                                                <input
                                                                    type="text"
                                                                    placeholder="Enter interview location"
                                                                    value={interviewForms[application.id].interviewLocation || ''}
                                                                    onChange={event =>
                                                                        updateInterviewForm(
                                                                            application.id,
                                                                            'interviewLocation',
                                                                            event.target.value,
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </label>
                                                        )}

                                                        <label>
                                                            Interview Instructions
                                                            <textarea
                                                                placeholder="Additional instructions for the candidate"
                                                                value={interviewForms[application.id].interviewInstructions || ''}
                                                                onChange={event =>
                                                                    updateInterviewForm(
                                                                        application.id,
                                                                        'interviewInstructions',
                                                                        event.target.value,
                                                                    )
                                                                }
                                                            />
                                                        </label>

                                                        <div className="job-actions">
                                                            <button
                                                                type="button"
                                                                disabled={submittingInterviewId === application.id}
                                                                onClick={() =>
                                                                    void handleScheduleInterview(application.id)
                                                                }
                                                            >
                                                                {submittingInterviewId === application.id
                                                                    ? 'Scheduling...'
                                                                    : 'Confirm Interview'}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setInterviewForms(previous => {
                                                                        const next = {...previous}
                                                                        delete next[application.id]
                                                                        return next
                                                                    })
                                                                }}
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                        </div>

                                        <div className="job-actions">
                                            <span
                                                className={`job-status ${getApplicantStatusClass(application.status)}`}
                                            >
                                                {application.status.replaceAll('_', ' ')}
                                            </span>

                                            <label>
                                                Stage
                                                <select
                                                    value={application.status}
                                                    disabled={[
                                                        'REJECTED',
                                                        'OFFERED',
                                                        'WITHDRAWN',
                                                    ].includes(application.status)}
                                                    onChange={event =>
                                                        void handleStatusChange(
                                                            application.id,
                                                            event.target.value,
                                                        )
                                                    }
                                                >
                                                    {application.status === 'APPLIED' && (
                                                        <>
                                                            <option value="APPLIED">Applied</option>
                                                            <option value="UNDER_REVIEW">Under Review</option>
                                                            <option value="REJECTED">Rejected</option>
                                                        </>
                                                    )}

                                                    {application.status === 'UNDER_REVIEW' && (
                                                        <>
                                                            <option value="UNDER_REVIEW">Under Review</option>
                                                            <option value="SHORTLISTED">Shortlisted</option>
                                                            <option value="REJECTED">Rejected</option>
                                                        </>
                                                    )}

                                                    {application.status === 'SHORTLISTED' && (
                                                        <>
                                                            <option value="SHORTLISTED">Shortlisted</option>
                                                            <option value="REJECTED">Rejected</option>
                                                        </>
                                                    )}

                                                    {/* After interview, recruiter can send offer (OFFERED) or reject */}
                                                    {application.status === 'INTERVIEW' && (
                                                        <>
                                                            <option value="INTERVIEW">Interview</option>
                                                            <option value="OFFERED">Send Offer (Offered)</option>
                                                            <option value="REJECTED">Rejected</option>
                                                        </>
                                                    )}

                                                    {['REJECTED', 'OFFERED', 'WITHDRAWN'].includes(
                                                        application.status,
                                                    ) && (
                                                        <option value={application.status}>
                                                            {application.status}
                                                        </option>
                                                    )}
                                                </select>
                                            </label>

                                            {application.status === 'SHORTLISTED' &&
                                                !application.interviewDate && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setInterviewForms(previous => ({
                                                                ...previous,
                                                                [application.id]: previous[application.id] || {
                                                                    interviewDate: '',
                                                                    interviewType: 'ONLINE',
                                                                    meetingLink: '',
                                                                    interviewLocation: '',
                                                                    interviewInstructions: '',
                                                                },
                                                            }))
                                                        }}
                                                    >
                                                        Schedule Interview
                                                    </button>
                                                )}

                                            <button
                                                type="button"
                                                onClick={() => void handleDownloadCv(application.id)}
                                                disabled={downloadingApplicationId === application.id}
                                            >
                                                {downloadingApplicationId === application.id
                                                    ? 'Downloading...'
                                                    : 'Download CV'}
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </main>
    )
}

export default RecruiterApplicantsPage