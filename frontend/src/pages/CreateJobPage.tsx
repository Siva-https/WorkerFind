
import { useState } from 'react'
import {
    createRecruiterJob,
    updateRecruiterJob,
    type CreateJobRequest,
    type Job,
} from '../api'
import './CreateJobPage.css'

interface CreateJobPageProps {
    onBack: () => void
    onJobCreated: () => void
    job?: Job
}

function CreateJobPage({
                           onBack,
                           onJobCreated,
                           job,
                       }: CreateJobPageProps) {
    const [form, setForm] = useState<CreateJobRequest>({
        title: job?.title ?? '',
        description: job?.description ?? '',
        requirements: job?.requirements ?? '',
        location: job?.location ?? '',
        employmentType: job?.employmentType ?? 'FULL_TIME',
        workplaceType: job?.workplaceType ?? 'ONSITE',
        salaryMin: job?.salaryMin ?? null,
        salaryMax: job?.salaryMax ?? null,
        currency: job?.currency ?? 'INR',
        applicationDeadline: job?.applicationDeadline?.slice(0, 10) ?? null,
    })

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    function handleChange(
        event: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
    ) {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]:
                name === 'salaryMin' || name === 'salaryMax'
                    ? value === '' ? null : Number(value)
                    : name === 'applicationDeadline'
                        ? value === '' ? null : value
                        : value,
        }))
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        if (
            form.salaryMin !== null &&
            form.salaryMax !== null &&
            form.salaryMax < form.salaryMin
        ) {
            setError('Maximum salary cannot be less than minimum salary.')
            return
        }

        try {
            setLoading(true)

            if (job) {
                await updateRecruiterJob(job.id, form)
            } else {
                await createRecruiterJob(form)
            }

            onJobCreated()
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to save job.',
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="create-job-page">
            <button type="button" onClick={onBack}>
                ← Back to Dashboard
            </button>

            <h1>{job ? 'Edit Job' : 'Create a Job'}</h1>
            <p>
                {job
                    ? 'Update your job posting details.'
                    : 'Enter the details of the job you want to create.'}
            </p>

            {error && <p role="alert">{error}</p>}

            <form onSubmit={handleSubmit}>
                <label>
                    Job Title *
                    <input name="title" value={form.title}
                           onChange={handleChange} maxLength={200} required />
                </label>

                <label>
                    Job Description *
                    <textarea name="description" value={form.description}
                              onChange={handleChange} required rows={6} />
                </label>

                <label>
                    Requirements
                    <textarea name="requirements" value={form.requirements}
                              onChange={handleChange} rows={4} />
                </label>

                <label>
                    Location
                    <input name="location" value={form.location}
                           onChange={handleChange} maxLength={150}
                           placeholder="e.g. Chennai" />
                </label>

                <label>
                    Employment Type *
                    <select name="employmentType" value={form.employmentType}
                            onChange={handleChange} required>
                        <option value="FULL_TIME">Full Time</option>
                        <option value="PART_TIME">Part Time</option>
                        <option value="CONTRACT">Contract</option>
                        <option value="INTERNSHIP">Internship</option>
                        <option value="TEMPORARY">Temporary</option>
                    </select>
                </label>

                <label>
                    Workplace Type *
                    <select name="workplaceType" value={form.workplaceType}
                            onChange={handleChange} required>
                        <option value="ONSITE">On-site</option>
                        <option value="REMOTE">Remote</option>
                        <option value="HYBRID">Hybrid</option>
                    </select>
                </label>

                <label>
                    Minimum Salary
                    <input type="number" name="salaryMin"
                           value={form.salaryMin ?? ''} onChange={handleChange} min="0" />
                </label>

                <label>
                    Maximum Salary
                    <input type="number" name="salaryMax"
                           value={form.salaryMax ?? ''} onChange={handleChange} min="0" />
                </label>

                <label>
                    Currency
                    <input name="currency" value={form.currency}
                           onChange={handleChange} minLength={3}
                           maxLength={3} required />
                </label>

                <label>
                    Application Deadline
                    <input type="date" name="applicationDeadline"
                           value={form.applicationDeadline ?? ''}
                           onChange={handleChange}
                           min={new Date().toLocaleDateString('en-CA')} />
                </label>

                <button type="submit" disabled={loading}>
                    {loading
                        ? 'Saving...'
                        : job ? 'Update Job' : 'Create Job'}
                </button>
            </form>
        </main>
    )
}

export default CreateJobPage
