
import { useEffect, useState } from 'react'
import {
    getRecruiterJobApplications,
    updateRecruiterApplicationStatus,
    scheduleRecruiterInterview,
    downloadRecruiterCandidateCv,
    type RecruiterApplication,
    type ScheduleInterviewRequest,
} from '../api'

interface RecruiterApplicantsPageProps {
    jobId: number
    jobTitle: string
    onBack: () => void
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
                const next = { ...previous }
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

    return (
        <main className="recruiter-dashboard">
            <button type="button" onClick={onBack}>
                ← Back to Dashboard
            </button>

            <h1>Applicants</h1>
            <p>{jobTitle}</p>

            {loading && <p>Loading applicants...</p>}

            {error && <p role="alert">{error}</p>}

            {!loading && !error && applications.length === 0 && (
                <p>No candidates have applied for this job yet.</p>
            )}

            {!loading && applications.map(application => (
                <article className="recruiter-job-card" key={application.id}>
                    <h3>{application.candidateEmail}</h3>

                    <p>Application ID: {application.id}</p>
                    <button
                        type="button"
                        onClick={() => handleDownloadCv(application.id)}
                        disabled={downloadingApplicationId === application.id}
                    >
                        {downloadingApplicationId === application.id
                            ? 'Downloading...'
                            : 'Download CV'}
                    </button>

                    <label>
                        Application Status:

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

                            {application.status === 'INTERVIEW' && (
                                <>
                                    <option value="INTERVIEW">Interview</option>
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

                    <p>
                        Applied: {new Date(application.appliedAt).toLocaleDateString()}
                    </p>

                    <h4>Cover Letter</h4>

                    <p>
                        {application.coverLetter || 'No cover letter provided.'}
                    </p>

                    {application.status === 'SHORTLISTED' &&
                        !application.interviewDate && (
                            <section>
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

                                {interviewForms[application.id] && (
                                    <div>
                                        <h4>Schedule Candidate Interview</h4>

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
                                                    const next = { ...previous }
                                                    delete next[application.id]
                                                    return next
                                                })
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </section>
                        )}

                    {application.interviewDate && (
                        <section>
                            <h4>Interview Details</h4>
                            <p>
                                Date: {new Date(application.interviewDate).toLocaleString()}
                            </p>
                            <p>Type: {application.interviewType}</p>

                            {application.meetingLink && (
                                <p>
                                    Meeting Link: <a href={application.meetingLink}
                                                     target="_blank"
                                                     rel="noreferrer">
                                    Join Interview
                                </a>
                                </p>
                            )}

                            {application.interviewLocation && (
                                <p>Location: {application.interviewLocation}</p>
                            )}

                            {application.interviewInstructions && (
                                <p>Instructions: {application.interviewInstructions}</p>
                            )}
                        </section>
                    )}

                    {application.interviewStatus && (
                        <p>Interview Status: {application.interviewStatus}</p>
                    )}

                    {application.offerStatus && (
                        <p>Offer Status: {application.offerStatus}</p>
                    )}
                </article>
            ))}
        </main>
    )
}

export default RecruiterApplicantsPage
