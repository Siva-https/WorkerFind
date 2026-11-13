import {useEffect, useState} from 'react'
import {getRecruiterJobs, publishRecruiterJob, closeRecruiterJob, archiveRecruiterJob, type Job} from '../api'
import './RecruiterDashboardPage.css'


interface RecruiterDashboardPageProps {
    onBack: () => void
    onCreateJob: () => void
    onEditJob: (job: Job) => void
    onViewApplicants: (job: Job) => void
}

function RecruiterDashboardPage({
                                    onBack,
                                    onCreateJob,
                                    onEditJob,
                                    onViewApplicants,
                                }: RecruiterDashboardPageProps) {
    const [jobs, setJobs] = useState<Job[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    useEffect(() => {
        async function loadJobs() {
            try {
                const data = await getRecruiterJobs()
                setJobs(data)
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load recruiter jobs.',
                )
            } finally {
                setLoading(false)
            }
        }

        loadJobs()
    }, [])

    const publishedCount = jobs.filter(
        job => job.status === 'PUBLISHED',
    ).length

    const draftCount = jobs.filter(
        job => job.status === 'DRAFT',
    ).length

    const closedCount = jobs.filter(
        job => job.status === 'CLOSED',
    ).length

    const archivedCount = jobs.filter(
        job => job.status === 'ARCHIVED',
    ).length

    return (
        <main className="recruiter-dashboard">
            <header className="recruiter-dashboard-header">
                <div>
                    <h1>Recruiter Dashboard</h1>
                    <p>Manage your job postings and applicants.</p>
                </div>

                <div>
                    <button
                        type="button"
                        onClick={onCreateJob}
                    >
                        + Create Job
                    </button>

                    <button
                        type="button"
                        onClick={onBack}
                    >
                        Back to Home
                    </button>
                </div>
            </header>

            {loading && <p>Loading your jobs...</p>}

            {error && <p className="error-message">{error}</p>}

            {!loading && !error && (
                <>
                    <section className="recruiter-stats">
                        <div className="stat-card">
                            <h2>{jobs.length}</h2>
                            <p>Total Jobs</p>
                        </div>

                        <div className="stat-card">
                            <h2>{publishedCount}</h2>
                            <p>Published</p>
                        </div>

                        <div className="stat-card">
                            <h2>{draftCount}</h2>
                            <p>Drafts</p>
                        </div>

                        <div className="stat-card">
                            <h2>{closedCount}</h2>
                            <p>Closed</p>
                        </div>

                        <div className="stat-card">
                            <h2>{archivedCount}</h2>
                            <p>Archived</p>
                        </div>
                    </section>

                    <section className="recruiter-jobs">
                        <h2>Your Job Postings</h2>

                        {jobs.length === 0 ? (
                            <p>You haven't created any jobs yet.</p>
                        ) : (
                            <div className="recruiter-job-list">
                                {jobs.map(job => (
                                    <article
                                        className="recruiter-job-card"
                                        key={job.id}
                                    >
                                        <div>
                                            <h3>{job.title}</h3>

                                            <p>
                                                {job.location || 'Location not specified'}
                                                {' · '}
                                                {job.employmentType}
                                                {' · '}
                                                {job.workplaceType}
                                            </p>

                                            <p>
                                                {job.currency} {job.salaryMin ?? '—'}
                                                {' – '}
                                                {job.salaryMax ?? '—'}
                                            </p>
                                        </div>

                                        <div className="job-actions">
    <span className={`job-status ${job.status.toLowerCase()}`}>
        {job.status}
    </span>

                                            {job.status === 'DRAFT' && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await publishRecruiterJob(job.id)
                                                            const updatedJobs = await getRecruiterJobs()
                                                            setJobs(updatedJobs)
                                                        } catch (err) {
                                                            alert(err instanceof Error ? err.message : 'Publishing failed.')
                                                        }
                                                    }}
                                                >
                                                    Publish Job
                                                </button>
                                            )}
                                            {job.status === 'PUBLISHED' && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await closeRecruiterJob(job.id)
                                                            const updatedJobs = await getRecruiterJobs()
                                                            setJobs(updatedJobs)
                                                        } catch (err) {
                                                            alert(err instanceof Error ? err.message : 'Closing job failed.')
                                                        }
                                                    }}
                                                >
                                                    Close Job
                                                </button>
                                            )}

                                            {job.status === 'CLOSED' && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await archiveRecruiterJob(job.id)
                                                            const updatedJobs = await getRecruiterJobs()
                                                            setJobs(updatedJobs)
                                                        } catch (err) {
                                                            alert(err instanceof Error ? err.message : 'Archiving job failed.')
                                                        }
                                                    }}
                                                >
                                                    Archive Job
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => onEditJob(job)}
                                            >
                                                Edit Job
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onViewApplicants(job)}
                                            >
                                                View Applicants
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

export default RecruiterDashboardPage
