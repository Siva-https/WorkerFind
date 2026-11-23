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

type JobFieldErrors = Partial<Record<keyof CreateJobRequest, string>>

function getTodayIsoDate(): string {
    return new Date().toLocaleDateString('en-CA')
}

function validateJobForm(values: CreateJobRequest): JobFieldErrors {
    const errors: JobFieldErrors = {}
    const today = getTodayIsoDate()

    const titleTrimmed = values.title.trim()
    if (!titleTrimmed) {
        errors.title = 'Job title is required.'
    } else if (titleTrimmed.length < 3) {
        errors.title = 'Job title must be at least 3 characters.'
    } else if (titleTrimmed.length > 200) {
        errors.title = 'Job title cannot exceed 200 characters.'
    }

    const descTrimmed = values.description.trim()
    if (!descTrimmed) {
        errors.description = 'Job description is required.'
    } else if (descTrimmed.length < 20) {
        errors.description = 'Job description must be at least 20 characters.'
    }

    const reqTrimmed = (values.requirements ?? '').trim()
    if (reqTrimmed && reqTrimmed.length < 5) {
        errors.requirements = 'Requirements must be at least 5 characters if provided.'
    }

    const locTrimmed = (values.location ?? '').trim()
    const requiresLocation =
        values.workplaceType === 'ONSITE' || values.workplaceType === 'HYBRID'
    if (requiresLocation && !locTrimmed) {
        errors.location = 'Location is required for On-site and Hybrid jobs.'
    } else if (locTrimmed && locTrimmed.length < 2) {
        errors.location = 'Location must be at least 2 characters.'
    }

    if (values.salaryMin !== null && values.salaryMin !== undefined) {
        if (Number.isNaN(values.salaryMin) || values.salaryMin < 0) {
            errors.salaryMin = 'Minimum salary cannot be negative.'
        }
    }

    if (values.salaryMax !== null && values.salaryMax !== undefined) {
        if (Number.isNaN(values.salaryMax) || values.salaryMax < 0) {
            errors.salaryMax = 'Maximum salary cannot be negative.'
        }
    }

    if (
        values.salaryMin !== null &&
        values.salaryMin !== undefined &&
        values.salaryMax !== null &&
        values.salaryMax !== undefined &&
        !Number.isNaN(values.salaryMin) &&
        !Number.isNaN(values.salaryMax) &&
        values.salaryMax < values.salaryMin
    ) {
        errors.salaryMax = 'Maximum salary cannot be less than minimum salary.'
    }

    const currencyTrimmed = values.currency.trim()
    if (!currencyTrimmed) {
        errors.currency = 'Currency is required.'
    } else if (!/^[A-Za-z]{3}$/.test(currencyTrimmed)) {
        errors.currency = 'Enter a valid 3-letter currency code (e.g. INR, USD).'
    }

    if (values.applicationDeadline && values.applicationDeadline < today) {
        errors.applicationDeadline = 'Application deadline cannot be in the past.'
    }

    return errors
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

    const [fieldErrors, setFieldErrors] = useState<JobFieldErrors>({})
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    function handleChange(
        event: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
    ) {
        const { name, value } = event.target
        const fieldName = name as keyof CreateJobRequest

        setForm(previous => ({
            ...previous,
            [fieldName]:
                fieldName === 'salaryMin' || fieldName === 'salaryMax'
                    ? value === '' ? null : Number(value)
                    : fieldName === 'applicationDeadline'
                        ? value === '' ? null : value
                        : fieldName === 'currency'
                            ? value.toUpperCase()
                            : value,
        }))

        if (fieldErrors[fieldName]) {
            setFieldErrors(prev => ({ ...prev, [fieldName]: undefined }))
        }
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')

        const validationErrors = validateJobForm(form)
        setFieldErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) {
            setError('Please fix the highlighted fields before saving.')
            return
        }

        const payload: CreateJobRequest = {
            ...form,
            title: form.title.trim(),
            description: form.description.trim(),
            requirements: form.requirements?.trim() || '',
            location: form.location?.trim() || '',
            currency: form.currency.trim().toUpperCase(),
        }

        try {
            setLoading(true)

            if (job) {
                await updateRecruiterJob(job.id, payload)
            } else {
                await createRecruiterJob(payload)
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

            <form onSubmit={handleSubmit} noValidate>
                <label>
                    Job Title *
                    <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        maxLength={200}
                        placeholder="e.g. Senior Java Backend Engineer"
                    />
                    {fieldErrors.title && (
                        <small className="field-validation-error">{fieldErrors.title}</small>
                    )}
                </label>

                <label>
                    Job Description *
                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows={6}
                        placeholder="Describe the role, responsibilities, and team (min 20 characters)."
                    />
                    {fieldErrors.description && (
                        <small className="field-validation-error">{fieldErrors.description}</small>
                    )}
                </label>

                <label>
                    Requirements
                    <textarea
                        name="requirements"
                        value={form.requirements}
                        onChange={handleChange}
                        rows={4}
                        placeholder="Key skills, tools, or experience required"
                    />
                    {fieldErrors.requirements && (
                        <small className="field-validation-error">{fieldErrors.requirements}</small>
                    )}
                </label>

                <label>
                    Location {form.workplaceType !== 'REMOTE' ? '*' : ''}
                    <input
                        name="location"
                        value={form.location}
                        onChange={handleChange}
                        maxLength={150}
                        placeholder={
                            form.workplaceType === 'REMOTE'
                                ? 'Optional for remote roles (e.g. India)'
                                : 'e.g. Chennai'
                        }
                    />
                    {fieldErrors.location && (
                        <small className="field-validation-error">{fieldErrors.location}</small>
                    )}
                </label>

                <label>
                    Employment Type *
                    <select
                        name="employmentType"
                        value={form.employmentType}
                        onChange={handleChange}
                    >
                        <option value="FULL_TIME">Full Time</option>
                        <option value="PART_TIME">Part Time</option>
                        <option value="CONTRACT">Contract</option>
                        <option value="INTERNSHIP">Internship</option>
                        <option value="TEMPORARY">Temporary</option>
                    </select>
                </label>

                <label>
                    Workplace Type *
                    <select
                        name="workplaceType"
                        value={form.workplaceType}
                        onChange={handleChange}
                    >
                        <option value="ONSITE">On-site</option>
                        <option value="REMOTE">Remote</option>
                        <option value="HYBRID">Hybrid</option>
                    </select>
                </label>

                <label>
                    Minimum Salary
                    <input
                        type="number"
                        name="salaryMin"
                        value={form.salaryMin ?? ''}
                        onChange={handleChange}
                        min="0"
                    />
                    {fieldErrors.salaryMin && (
                        <small className="field-validation-error">{fieldErrors.salaryMin}</small>
                    )}
                </label>

                <label>
                    Maximum Salary
                    <input
                        type="number"
                        name="salaryMax"
                        value={form.salaryMax ?? ''}
                        onChange={handleChange}
                        min="0"
                    />
                    {fieldErrors.salaryMax && (
                        <small className="field-validation-error">{fieldErrors.salaryMax}</small>
                    )}
                </label>

                <label>
                    Currency *
                    <input
                        name="currency"
                        value={form.currency}
                        onChange={handleChange}
                        maxLength={3}
                        placeholder="INR"
                    />
                    {fieldErrors.currency && (
                        <small className="field-validation-error">{fieldErrors.currency}</small>
                    )}
                </label>

                <label>
                    Application Deadline
                    <input
                        type="date"
                        name="applicationDeadline"
                        value={form.applicationDeadline ?? ''}
                        onChange={handleChange}
                        min={getTodayIsoDate()}
                    />
                    {fieldErrors.applicationDeadline && (
                        <small className="field-validation-error">
                            {fieldErrors.applicationDeadline}
                        </small>
                    )}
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