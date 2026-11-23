import { useEffect, useState } from 'react'
import './CandidateProfilePage.css'
import {
    ArrowLeft,
    BriefcaseBusiness,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Download,
    FileText,
    GraduationCap,
    LoaderCircle,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Save,
    Sparkles,
    Upload,
    X,
} from 'lucide-react'
import {
    analyzeCandidateCv,
    applyForJob,
    downloadCandidateCv,
    getJobs,
    getMyApplications,
    getMyCandidateProfile,
    updateMyCandidateProfile,
    uploadCandidateCv,
    type CandidateProfile,
    type CandidateProfileRequest,
    type CvAnalysisResult,
    type Job,
} from '../api'

interface Props {
    onBack: () => void
}

interface MatchedJob {
    job: Job
    matchedSkills: string[]
}

type ProfileFieldErrors = Partial<Record<keyof CandidateProfileRequest, string>>

const emptyProfile: CandidateProfileRequest = {
    phone: '',
    location: '',
    professionalSummary: '',
    skills: '',
    education: '',
    experience: '',
    desiredJobTitle: '',
}

const MAX_CV_BYTES = 5 * 1024 * 1024 // 5 MB

function parseSkills(raw: string): string[] {
    return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
}

function validatePhone(value: string): string | undefined {
    const trimmed = value.trim()
    if (!trimmed) return 'Phone number is required.'
    const digitsOnly = trimmed.replace(/\D/g, '')
    if (!/^[+]?[\d\s()-]{10,20}$/.test(trimmed) || digitsOnly.length < 10 || digitsOnly.length > 15) {
        return 'Please enter a valid phone number (10–15 digits).'
    }
    return undefined
}

function validateProfileForm(values: CandidateProfileRequest): ProfileFieldErrors {
    const errors: ProfileFieldErrors = {}

    if (!values.desiredJobTitle.trim()) {
        errors.desiredJobTitle = 'Target job title is required.'
    } else if (values.desiredJobTitle.trim().length < 2) {
        errors.desiredJobTitle = 'Target job title must be at least 2 characters.'
    }

    const phoneErr = validatePhone(values.phone)
    if (phoneErr) errors.phone = phoneErr

    if (!values.location.trim()) {
        errors.location = 'Location is required.'
    } else if (values.location.trim().length < 2) {
        errors.location = 'Location must be at least 2 characters.'
    }

    if (!values.professionalSummary.trim()) {
        errors.professionalSummary = 'About / summary is required.'
    } else if (values.professionalSummary.trim().length < 20) {
        errors.professionalSummary = 'Summary must be at least 20 characters.'
    }

    const skillList = parseSkills(values.skills)
    if (skillList.length === 0) {
        errors.skills = 'Please add at least one skill.'
    } else if (skillList.some((s) => s.length < 2)) {
        errors.skills = 'Each skill must be at least 2 characters.'
    }

    if (!values.experience.trim()) {
        errors.experience = 'Experience & projects are required.'
    } else if (values.experience.trim().length < 15) {
        errors.experience = 'Experience & projects must be at least 15 characters.'
    }

    if (!values.education.trim()) {
        errors.education = 'Education is required.'
    } else if (values.education.trim().length < 10) {
        errors.education = 'Education details must be at least 10 characters.'
    }

    return errors
}

function CandidateProfilePage({ onBack }: Props) {
    const [profile, setProfile] = useState<CandidateProfile | null>(null)
    const [form, setForm] = useState<CandidateProfileRequest>(emptyProfile)
    const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
    const [isEditing, setIsEditing] = useState(false)
    const [skillInput, setSkillInput] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [downloading, setDownloading] = useState(false)
    const [analyzing, setAnalyzing] = useState(false)
    const [analysisResult, setAnalysisResult] = useState<CvAnalysisResult | null>(null)
    const [matchedJobs, setMatchedJobs] = useState<MatchedJob[]>([])
    const [applyingJobId, setApplyingJobId] = useState<number | null>(null)
    const [appliedJobIds, setAppliedJobIds] = useState<Set<number>>(new Set())
    const [showExtractedText, setShowExtractedText] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadProfile() {
            try {
                const [result, apps] = await Promise.all([
                    getMyCandidateProfile(),
                    getMyApplications().catch(() => []),
                ])
                if (!active) return

                setProfile(result)
                setForm({
                    phone: result.phone ?? '',
                    location: result.location ?? '',
                    professionalSummary: result.professionalSummary ?? '',
                    skills: result.skills ?? '',
                    education: result.education ?? '',
                    experience: result.experience ?? '',
                    desiredJobTitle: result.desiredJobTitle ?? '',
                })

                const activeIds = new Set(
                    apps
                        .filter((app) => app.status !== 'WITHDRAWN')
                        .map((app) => app.jobId),
                )
                setAppliedJobIds(activeIds)
            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Unable to load your profile.',
                    )
                }
            } finally {
                if (active) setLoading(false)
            }
        }

        void loadProfile()

        return () => {
            active = false
        }
    }, [])

    function updateField(field: keyof CandidateProfileRequest, value: string) {
        setForm((current) => ({ ...current, [field]: value }))
        if (fieldErrors[field]) {
            setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
        }
    }

    function handleAddSkill() {
        const trimmed = skillInput.trim()
        if (!trimmed) {
            setFieldErrors((prev) => ({
                ...prev,
                skills: 'Enter a skill name before adding.',
            }))
            return
        }
        if (trimmed.length < 2) {
            setFieldErrors((prev) => ({
                ...prev,
                skills: 'Skill must be at least 2 characters.',
            }))
            return
        }

        const currentSkills = parseSkills(form.skills)
        const exists = currentSkills.some(
            (s) => s.toLowerCase() === trimmed.toLowerCase(),
        )
        if (!exists) {
            updateField('skills', [...currentSkills, trimmed].join(', '))
        } else if (fieldErrors.skills) {
            setFieldErrors((prev) => ({ ...prev, skills: undefined }))
        }
        setSkillInput('')
    }

    function handleRemoveSkill(skillToRemove: string) {
        const filtered = parseSkills(form.skills).filter(
            (s) => s.toLowerCase() !== skillToRemove.toLowerCase(),
        )
        updateField('skills', filtered.join(', '))
    }

    function handleCancelEdit() {
        if (profile) {
            setForm({
                phone: profile.phone ?? '',
                location: profile.location ?? '',
                professionalSummary: profile.professionalSummary ?? '',
                skills: profile.skills ?? '',
                education: profile.education ?? '',
                experience: profile.experience ?? '',
                desiredJobTitle: profile.desiredJobTitle ?? '',
            })
        }
        setFieldErrors({})
        setSkillInput('')
        setIsEditing(false)
        setError('')
    }

    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        setMessage('')

        const validationErrors = validateProfileForm(form)
        setFieldErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) {
            setError('Please fix the highlighted fields before saving your profile.')
            return
        }

        setSaving(true)

        try {
            const cleanedForm: CandidateProfileRequest = {
                phone: form.phone.trim(),
                location: form.location.trim(),
                professionalSummary: form.professionalSummary.trim(),
                skills: parseSkills(form.skills).join(', '),
                education: form.education.trim(),
                experience: form.experience.trim(),
                desiredJobTitle: form.desiredJobTitle.trim(),
            }
            const result = await updateMyCandidateProfile(cleanedForm)
            setProfile(result)
            setForm(cleanedForm)
            setFieldErrors({})
            setIsEditing(false)
            setMessage('Your profile has been updated.')
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to save your profile.',
            )
        } finally {
            setSaving(false)
        }
    }

    async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return

        setError('')
        setMessage('')

        const isPdf =
            file.type === 'application/pdf' ||
            file.name.toLowerCase().endsWith('.pdf')
        if (!isPdf) {
            setError('Please upload a valid PDF file (.pdf).')
            return
        }

        if (file.size === 0) {
            setError('The selected PDF file is empty.')
            return
        }

        if (file.size > MAX_CV_BYTES) {
            setError('CV file size must be 5 MB or smaller.')
            return
        }

        setUploading(true)

        try {
            const result = await uploadCandidateCv(file)
            setProfile(result)
            setAnalysisResult(null)
            setMatchedJobs([])
            setMessage(
                'CV uploaded! Click "Analyze CV & Match Jobs" to extract skills and match open roles.',
            )
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to upload your CV.',
            )
        } finally {
            setUploading(false)
        }
    }

    async function handleDownload() {
        setDownloading(true)
        setError('')
        setMessage('')

        try {
            const blob = await downloadCandidateCv()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = profile?.cvFileName || 'WorkerFind-CV.pdf'
            document.body.appendChild(link)
            link.click()
            link.remove()
            URL.revokeObjectURL(url)
            setMessage('Your CV download has started.')
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to download your CV.',
            )
        } finally {
            setDownloading(false)
        }
    }

    async function handleAnalyzeCv() {
        setAnalyzing(true)
        setError('')
        setMessage('')

        try {
            const [result, publishedJobs] = await Promise.all([
                analyzeCandidateCv(),
                getJobs(),
            ])

            setAnalysisResult(result)

            const skills = result.detectedSkills || []
            const matches: MatchedJob[] = publishedJobs
                .map((job) => {
                    const searchableText =
                        `${job.title} ${job.description ?? ''} ${job.requirements ?? ''}`.toLowerCase()
                    const matchedSkills = skills.filter((skill) =>
                        searchableText.includes(skill.toLowerCase()),
                    )
                    return { job, matchedSkills }
                })
                .filter((item) => item.matchedSkills.length > 0)
                .sort((a, b) => b.matchedSkills.length - a.matchedSkills.length)

            setMatchedJobs(matches)

            setMessage(
                `CV analyzed! Found ${skills.length} skills and ${matches.length} matching ${
                    matches.length === 1 ? 'job' : 'jobs'
                }.`,
            )
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to analyze your CV.',
            )
        } finally {
            setAnalyzing(false)
        }
    }

    // Guards applying from Matched Jobs unless Profile Strength is 100%
    async function handleApplyForMatchedJob(jobId: number, jobTitle: string) {
        setError('')
        setMessage('')

        if (computeCompleteness() < 100) {
            setError(
                'Please complete 100% of your profile details and upload your CV before applying for matched jobs.',
            )
            return
        }

        setApplyingJobId(jobId)

        try {
            await applyForJob(jobId)
            setAppliedJobIds((prev) => new Set(prev).add(jobId))
            setMessage(`Application submitted successfully for "${jobTitle}"!`)
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Unable to apply for this job.'
            if (msg.toLowerCase().includes('already applied')) {
                setAppliedJobIds((prev) => new Set(prev).add(jobId))
            }
            setError(msg)
        } finally {
            setApplyingJobId(null)
        }
    }

    async function handleApplyDetectedSkills() {
        if (!analysisResult || analysisResult.detectedSkills.length === 0) return

        const existingSkills = parseSkills(form.skills)
        const existingLower = new Set(existingSkills.map((s) => s.toLowerCase()))

        const merged = [...existingSkills]
        for (const skill of analysisResult.detectedSkills) {
            if (!existingLower.has(skill.toLowerCase())) {
                merged.push(skill)
                existingLower.add(skill.toLowerCase())
            }
        }

        const updatedForm = { ...form, skills: merged.join(', ') }
        setForm(updatedForm)

        if (!isEditing) {
            setSaving(true)
            try {
                const saved = await updateMyCandidateProfile(updatedForm)
                setProfile(saved)
                setMessage('Detected skills synced and saved to your profile!')
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to save detected skills.',
                )
            } finally {
                setSaving(false)
            }
        } else {
            setMessage('Detected skills added! Click "Save Changes" to update.')
        }
    }

    function formatSalary(job: Job) {
        if (job.salaryMin == null && job.salaryMax == null) {
            return 'Salary not specified'
        }
        const currency = job.currency === 'INR' ? '₹' : `${job.currency} `
        if (job.salaryMin == null) {
            return `Up to ${currency}${job.salaryMax!.toLocaleString('en-IN')}`
        }
        if (job.salaryMax == null) {
            return `From ${currency}${job.salaryMin.toLocaleString('en-IN')}`
        }
        return `${currency}${job.salaryMin.toLocaleString('en-IN')} – ${currency}${job.salaryMax.toLocaleString('en-IN')}`
    }

    function computeCompleteness(): number {
        const checks = [
            Boolean(profile?.desiredJobTitle?.trim()),
            Boolean(profile?.location?.trim()),
            Boolean(profile?.phone?.trim()),
            Boolean(profile?.professionalSummary?.trim()),
            parseSkills(profile?.skills ?? '').length > 0,
            Boolean(profile?.education?.trim()),
            Boolean(profile?.experience?.trim()),
            Boolean(profile?.cvFileName),
        ]
        const filled = checks.filter(Boolean).length
        return Math.round((filled / checks.length) * 100)
    }

    function getInitials(name?: string): string {
        if (!name) return 'WF'
        const parts = name.trim().split(/\s+/)
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }

    if (loading) {
        return (
            <main className="profile-page">
                <div className="profile-state">
                    <LoaderCircle className="spin" size={28} />
                    <p>Loading your candidate profile...</p>
                </div>
            </main>
        )
    }

    const displayedSkills = parseSkills(isEditing ? form.skills : (profile?.skills ?? ''))
    const completeness = computeCompleteness()

    return (
        <main className="profile-page">
            <div className="profile-container">
                <div className="profile-topbar">
                    <button className="profile-back" onClick={onBack} type="button">
                        <ArrowLeft size={17} /> Browse Jobs
                    </button>
                </div>

                {error && (
                    <div className="profile-alert profile-alert-error" role="alert">
                        {error}
                    </div>
                )}
                {message && (
                    <div className="profile-alert profile-alert-success" role="status">
                        {message}
                    </div>
                )}

                {/* HERO PROFILE BANNER */}
                <section className="profile-hero-card">
                    <div className="profile-hero-top">
                        <div className="profile-hero-identity">
                            <div className="profile-avatar-lg">
                                {getInitials(profile?.fullName)}
                            </div>
                            <div>
                                <span className="profile-role-pill">CANDIDATE PORTFOLIO</span>
                                <h1 className="profile-hero-name">
                                    {profile?.fullName || 'Candidate'}
                                </h1>
                                <p className="profile-hero-headline">
                                    {profile?.desiredJobTitle ||
                                        'Add your target role to stand out to recruiters'}
                                </p>

                                <div className="profile-hero-meta">
                                    {profile?.email && (
                                        <span>
                                            <Mail size={14} /> {profile.email}
                                        </span>
                                    )}
                                    {profile?.location && (
                                        <span>
                                            <MapPin size={14} /> {profile.location}
                                        </span>
                                    )}
                                    {profile?.phone && (
                                        <span>
                                            <Phone size={14} /> {profile.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="profile-hero-actions">
                            {!isEditing ? (
                                <button
                                    type="button"
                                    className="profile-primary-button"
                                    onClick={() => {
                                        setMessage('')
                                        setError('')
                                        setFieldErrors({})
                                        setIsEditing(true)
                                    }}
                                >
                                    <Pencil size={16} /> Edit Profile
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="profile-secondary-button"
                                    onClick={handleCancelEdit}
                                >
                                    <X size={16} /> Cancel Editing
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="profile-completeness-bar-wrap">
                        <div className="profile-completeness-header">
                            <span>Profile Strength</span>
                            <strong>{completeness}% Complete</strong>
                        </div>
                        <div className="profile-completeness-track">
                            <div
                                className="profile-completeness-fill"
                                style={{ width: `${completeness}%` }}
                            />
                        </div>
                    </div>
                </section>

                {/* TWO-COLUMN PORTFOLIO GRID */}
                <div className="profile-dashboard-grid">
                    {/* LEFT COLUMN: PORTFOLIO DETAILS OR EDIT FORM */}
                    <div className="profile-main-col">
                        {isEditing ? (
                            <form className="profile-card" onSubmit={handleSave} noValidate>
                                <div className="profile-card-heading">
                                    <div>
                                        <h2>Edit Candidate Details</h2>
                                        <p>
                                            Keep your headline, skills, and background
                                            up to date.
                                        </p>
                                    </div>
                                </div>

                                <div className="profile-form-grid">
                                    <label className="profile-field profile-field-full">
                                        Target Job Title *
                                        <input
                                            value={form.desiredJobTitle}
                                            onChange={(e) =>
                                                updateField(
                                                    'desiredJobTitle',
                                                    e.target.value,
                                                )
                                            }
                                            maxLength={150}
                                            placeholder="e.g. Full-Stack Java & React Developer"
                                        />
                                        {fieldErrors.desiredJobTitle && (
                                            <small className="field-validation-error">
                                                {fieldErrors.desiredJobTitle}
                                            </small>
                                        )}
                                    </label>

                                    <label className="profile-field">
                                        Phone Number *
                                        <input
                                            type="tel"
                                            value={form.phone}
                                            onChange={(e) =>
                                                updateField('phone', e.target.value)
                                            }
                                            maxLength={20}
                                            placeholder="+91 98765 43210"
                                        />
                                        {fieldErrors.phone && (
                                            <small className="field-validation-error">
                                                {fieldErrors.phone}
                                            </small>
                                        )}
                                    </label>

                                    <label className="profile-field">
                                        Location *
                                        <input
                                            value={form.location}
                                            onChange={(e) =>
                                                updateField('location', e.target.value)
                                            }
                                            maxLength={150}
                                            placeholder="e.g. Chennai, Tamil Nadu"
                                        />
                                        {fieldErrors.location && (
                                            <small className="field-validation-error">
                                                {fieldErrors.location}
                                            </small>
                                        )}
                                    </label>

                                    <label className="profile-field profile-field-full">
                                        About / Professional Summary *
                                        <textarea
                                            value={form.professionalSummary}
                                            onChange={(e) =>
                                                updateField(
                                                    'professionalSummary',
                                                    e.target.value,
                                                )
                                            }
                                            maxLength={5000}
                                            rows={4}
                                            placeholder="Write a brief overview of your strengths, projects, and what you're looking for (min 20 characters)."
                                        />
                                        {fieldErrors.professionalSummary && (
                                            <small className="field-validation-error">
                                                {fieldErrors.professionalSummary}
                                            </small>
                                        )}
                                    </label>

                                    <div className="profile-field profile-field-full">
                                        <span>Skills *</span>
                                        <div className="skill-tag-input-row">
                                            <input
                                                value={skillInput}
                                                onChange={(e) => {
                                                    setSkillInput(e.target.value)
                                                    if (fieldErrors.skills) {
                                                        setFieldErrors((prev) => ({
                                                            ...prev,
                                                            skills: undefined,
                                                        }))
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault()
                                                        handleAddSkill()
                                                    }
                                                }}
                                                placeholder="Type a skill (e.g. Spring Boot) and press Enter"
                                            />
                                            <button
                                                type="button"
                                                className="profile-secondary-button"
                                                onClick={handleAddSkill}
                                            >
                                                <Plus size={16} /> Add
                                            </button>
                                        </div>

                                        {displayedSkills.length > 0 && (
                                            <div className="profile-skill-chips editable">
                                                {displayedSkills.map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="profile-skill-chip"
                                                    >
                                                        {skill}
                                                        <button
                                                            type="button"
                                                            aria-label={`Remove ${skill}`}
                                                            onClick={() =>
                                                                handleRemoveSkill(skill)
                                                            }
                                                        >
                                                            <X size={13} />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {fieldErrors.skills && (
                                            <small className="field-validation-error">
                                                {fieldErrors.skills}
                                            </small>
                                        )}
                                    </div>

                                    <label className="profile-field profile-field-full">
                                        Experience & Projects *
                                        <textarea
                                            value={form.experience}
                                            onChange={(e) =>
                                                updateField('experience', e.target.value)
                                            }
                                            maxLength={10000}
                                            rows={4}
                                            placeholder="List internships, roles, or key software projects you've built (min 15 characters)."
                                        />
                                        {fieldErrors.experience && (
                                            <small className="field-validation-error">
                                                {fieldErrors.experience}
                                            </small>
                                        )}
                                    </label>

                                    <label className="profile-field profile-field-full">
                                        Education *
                                        <textarea
                                            value={form.education}
                                            onChange={(e) =>
                                                updateField('education', e.target.value)
                                            }
                                            maxLength={5000}
                                            rows={3}
                                            placeholder="Degree, university, and graduation year (min 10 characters)"
                                        />
                                        {fieldErrors.education && (
                                            <small className="field-validation-error">
                                                {fieldErrors.education}
                                            </small>
                                        )}
                                    </label>
                                </div>

                                <div className="profile-form-actions">
                                    <button
                                        type="button"
                                        className="profile-secondary-button"
                                        onClick={handleCancelEdit}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        className="profile-primary-button"
                                        type="submit"
                                        disabled={saving}
                                    >
                                        {saving ? (
                                            <LoaderCircle className="spin" size={17} />
                                        ) : (
                                            <Save size={17} />
                                        )}
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <>
                                {/* ABOUT SECTION */}
                                <section className="profile-card">
                                    <div className="profile-section-header">
                                        <h2>About Me</h2>
                                        <button
                                            type="button"
                                            className="profile-inline-edit"
                                            onClick={() => setIsEditing(true)}
                                        >
                                            <Pencil size={14} /> Edit
                                        </button>
                                    </div>
                                    {profile?.professionalSummary ? (
                                        <p className="profile-body-text">
                                            {profile.professionalSummary}
                                        </p>
                                    ) : (
                                        <p className="profile-empty-hint">
                                            No summary added yet. Click{' '}
                                            <strong>Edit Profile</strong> to introduce
                                            yourself to recruiters.
                                        </p>
                                    )}
                                </section>

                                {/* SKILLS SECTION */}
                                <section className="profile-card">
                                    <div className="profile-section-header">
                                        <h2>Skills & Technologies</h2>
                                        <button
                                            type="button"
                                            className="profile-inline-edit"
                                            onClick={() => setIsEditing(true)}
                                        >
                                            <Plus size={14} /> Manage
                                        </button>
                                    </div>
                                    {displayedSkills.length > 0 ? (
                                        <div className="profile-skill-chips">
                                            {displayedSkills.map((skill) => (
                                                <span
                                                    key={skill}
                                                    className="profile-skill-chip"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="profile-empty-hint">
                                            No skills listed yet. Upload your CV on the
                                            right to auto-detect skills or add them
                                            manually.
                                        </p>
                                    )}
                                </section>

                                {/* EXPERIENCE SECTION */}
                                <section className="profile-card">
                                    <div className="profile-section-header">
                                        <div className="profile-section-title-icon">
                                            <BriefcaseBusiness size={18} />
                                            <h2>Experience & Projects</h2>
                                        </div>
                                        <button
                                            type="button"
                                            className="profile-inline-edit"
                                            onClick={() => setIsEditing(true)}
                                        >
                                            <Pencil size={14} /> Edit
                                        </button>
                                    </div>
                                    {profile?.experience ? (
                                        <p className="profile-body-text">
                                            {profile.experience}
                                        </p>
                                    ) : (
                                        <p className="profile-empty-hint">
                                            Add your work history, internships, or
                                            full-stack projects.
                                        </p>
                                    )}
                                </section>

                                {/* EDUCATION SECTION */}
                                <section className="profile-card">
                                    <div className="profile-section-header">
                                        <div className="profile-section-title-icon">
                                            <GraduationCap size={19} />
                                            <h2>Education</h2>
                                        </div>
                                        <button
                                            type="button"
                                            className="profile-inline-edit"
                                            onClick={() => setIsEditing(true)}
                                        >
                                            <Pencil size={14} /> Edit
                                        </button>
                                    </div>
                                    {profile?.education ? (
                                        <p className="profile-body-text">
                                            {profile.education}
                                        </p>
                                    ) : (
                                        <p className="profile-empty-hint">
                                            Add your degree, college, and graduation year.
                                        </p>
                                    )}
                                </section>
                            </>
                        )}
                    </div>

                    {/* RIGHT COLUMN: RESUME / CV & SMART JOB MATCHER */}
                    <aside className="profile-side-col">
                        <section className="profile-card">
                            <div className="profile-card-heading">
                                <div className="profile-card-icon">
                                    <FileText size={21} />
                                </div>
                                <div>
                                    <h2>Resume / CV</h2>
                                    <p>Upload a PDF to extract skills & match jobs.</p>
                                </div>
                            </div>

                            <div className="profile-cv-box">
                                <div className="profile-cv-file">
                                    <div className="profile-cv-icon">
                                        <FileText size={22} />
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <strong className="profile-cv-filename">
                                            {profile?.cvFileName || 'No CV uploaded'}
                                        </strong>
                                        <p>
                                            {profile?.cvFileName
                                                ? 'PDF ready for analysis'
                                                : 'PDF up to 5 MB'}
                                        </p>
                                    </div>
                                </div>

                                <div className="profile-cv-btn-stack">
                                    <label
                                        className={`profile-secondary-button ${
                                            uploading ? 'is-disabled' : ''
                                        }`}
                                    >
                                        {uploading ? (
                                            <LoaderCircle className="spin" size={16} />
                                        ) : (
                                            <Upload size={16} />
                                        )}
                                        {uploading
                                            ? 'Uploading...'
                                            : profile?.cvFileName
                                                ? 'Replace PDF'
                                                : 'Upload PDF'}
                                        <input
                                            type="file"
                                            accept=".pdf,application/pdf"
                                            hidden
                                            disabled={uploading}
                                            onChange={(event) =>
                                                void handleUpload(event)
                                            }
                                        />
                                    </label>

                                    {profile?.cvFileName && (
                                        <>
                                            <button
                                                className="profile-secondary-button"
                                                type="button"
                                                disabled={downloading}
                                                onClick={() => void handleDownload()}
                                            >
                                                {downloading ? (
                                                    <LoaderCircle
                                                        className="spin"
                                                        size={16}
                                                    />
                                                ) : (
                                                    <Download size={16} />
                                                )}
                                                {downloading
                                                    ? 'Preparing...'
                                                    : 'Download CV'}
                                            </button>

                                            <button
                                                className="profile-primary-button"
                                                type="button"
                                                disabled={analyzing || uploading}
                                                onClick={() => void handleAnalyzeCv()}
                                            >
                                                {analyzing ? (
                                                    <LoaderCircle
                                                        className="spin"
                                                        size={16}
                                                    />
                                                ) : (
                                                    <Sparkles size={16} />
                                                )}
                                                {analyzing
                                                    ? 'Analyzing...'
                                                    : 'Analyze CV & Match Jobs'}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {analysisResult && (
                                <div className="cv-analyzer-results">
                                    <div className="cv-analyzer-header">
                                        <div className="cv-analyzer-title">
                                            <CheckCircle2
                                                size={18}
                                                className="cv-analyzer-check"
                                            />
                                            <h3>
                                                Detected Skills (
                                                {analysisResult.detectedSkills.length})
                                            </h3>
                                        </div>

                                        {analysisResult.detectedSkills.length > 0 && (
                                            <button
                                                type="button"
                                                className="cv-analyzer-sync-btn"
                                                disabled={saving}
                                                onClick={() =>
                                                    void handleApplyDetectedSkills()
                                                }
                                            >
                                                <Plus size={14} /> Sync to profile
                                            </button>
                                        )}
                                    </div>

                                    {analysisResult.detectedSkills.length > 0 ? (
                                        <div className="cv-skill-badges">
                                            {analysisResult.detectedSkills.map(
                                                (skill) => (
                                                    <span
                                                        key={skill}
                                                        className="cv-skill-badge"
                                                    >
                                                        {skill}
                                                    </span>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <p className="cv-analyzer-empty">
                                            No technical keywords detected in this PDF.
                                        </p>
                                    )}

                                    {/* MATCHED JOBS */}
                                    <div className="cv-matched-jobs-section">
                                        <div
                                            className="cv-analyzer-title"
                                            style={{ marginBottom: '12px' }}
                                        >
                                            <BriefcaseBusiness
                                                size={18}
                                                style={{ color: '#2563eb' }}
                                            />
                                            <h3>
                                                Matched Jobs ({matchedJobs.length})
                                            </h3>
                                        </div>

                                        {matchedJobs.length === 0 ? (
                                            <p className="cv-analyzer-empty">
                                                No published jobs currently match your
                                                CV skills.
                                            </p>
                                        ) : (
                                            <div className="cv-matched-jobs-list">
                                                {matchedJobs.map(
                                                    ({ job, matchedSkills }) => {
                                                        const isApplied =
                                                            appliedJobIds.has(job.id)
                                                        const isApplying =
                                                            applyingJobId === job.id

                                                        return (
                                                            <article
                                                                key={job.id}
                                                                className="cv-matched-job-card"
                                                            >
                                                                <div className="cv-matched-job-info">
                                                                    <div className="cv-matched-job-top">
                                                                        <h4>
                                                                            {job.title}
                                                                        </h4>
                                                                        <span className="cv-match-score">
                                                                            {
                                                                                matchedSkills.length
                                                                            }{' '}
                                                                            match
                                                                        </span>
                                                                    </div>

                                                                    <p className="cv-matched-job-meta">
                                                                        {job.location ||
                                                                            'Remote'}{' '}
                                                                        •{' '}
                                                                        {formatSalary(
                                                                            job,
                                                                        )}
                                                                    </p>

                                                                    <div className="cv-matched-skill-Row">
                                                                        {matchedSkills.map(
                                                                            (skill) => (
                                                                                <span
                                                                                    key={
                                                                                        skill
                                                                                    }
                                                                                    className="cv-matched-pill"
                                                                                >
                                                                                    {
                                                                                        skill
                                                                                    }
                                                                                </span>
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <button
                                                                    type="button"
                                                                    className="profile-primary-button"
                                                                    style={{
                                                                        width: '100%',
                                                                        justifyContent:
                                                                            'center',
                                                                        marginTop: '10px',
                                                                        ...(isApplied
                                                                            ? {
                                                                                background:
                                                                                    '#059669',
                                                                            }
                                                                            : {}),
                                                                    }}
                                                                    disabled={
                                                                        isApplying ||
                                                                        isApplied
                                                                    }
                                                                    onClick={() =>
                                                                        void handleApplyForMatchedJob(
                                                                            job.id,
                                                                            job.title,
                                                                        )
                                                                    }
                                                                >
                                                                    {isApplied
                                                                        ? 'Applied ✓'
                                                                        : isApplying
                                                                            ? 'Applying...'
                                                                            : 'Apply Now'}
                                                                </button>
                                                            </article>
                                                        )
                                                    },
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="cv-extracted-text-section">
                                        <button
                                            type="button"
                                            className="cv-text-toggle"
                                            onClick={() =>
                                                setShowExtractedText((prev) => !prev)
                                            }
                                        >
                                            {showExtractedText ? (
                                                <>
                                                    <ChevronUp size={15} /> Hide raw
                                                    PDF text
                                                </>
                                            ) : (
                                                <>
                                                    <ChevronDown size={15} /> View raw
                                                    PDF text
                                                </>
                                            )}
                                        </button>

                                        {showExtractedText && (
                                            <pre className="cv-extracted-text-box">
                                                {analysisResult.extractedText}
                                            </pre>
                                        )}
                                    </div>
                                </div>
                            )}
                        </section>
                    </aside>
                </div>
            </div>
        </main>
    )
}

export default CandidateProfilePage