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
    LoaderCircle,
    Plus,
    Save,
    Sparkles,
    Upload,
    UserRound,
} from 'lucide-react'
import {
    analyzeCandidateCv,
    applyForJob,
    downloadCandidateCv,
    getJobs,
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

const emptyProfile: CandidateProfileRequest = {
    phone: '',
    location: '',
    professionalSummary: '',
    skills: '',
    education: '',
    experience: '',
    desiredJobTitle: '',
}

function CandidateProfilePage({ onBack }: Props) {
    const [profile, setProfile] = useState<CandidateProfile | null>(null)
    const [form, setForm] = useState<CandidateProfileRequest>(emptyProfile)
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
                const result = await getMyCandidateProfile()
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

    function updateField(
        field: keyof CandidateProfileRequest,
        value: string,
    ) {
        setForm((current) => ({ ...current, [field]: value }))
    }

    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setSaving(true)
        setError('')
        setMessage('')

        try {
            const result = await updateMyCandidateProfile(form)
            setProfile(result)
            setMessage('Your profile has been saved successfully.')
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

        setUploading(true)
        setError('')
        setMessage('')

        try {
            const result = await uploadCandidateCv(file)
            setProfile(result)
            setAnalysisResult(null)
            setMatchedJobs([])
            setMessage('Your CV has been uploaded successfully. Click "Analyze CV" to extract skills and find matching jobs.')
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

            // Match published jobs against detected CV skills
            const skills = result.detectedSkills || []
            const matches: MatchedJob[] = publishedJobs
                .map((job) => {
                    const searchableText = `${job.title} ${job.description ?? ''} ${job.requirements ?? ''}`.toLowerCase()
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

    async function handleApplyForMatchedJob(jobId: number, jobTitle: string) {
        setError('')
        setMessage('')
        setApplyingJobId(jobId)

        try {
            await applyForJob(jobId)
            setAppliedJobIds((prev) => new Set(prev).add(jobId))
            setMessage(`Application submitted successfully for "${jobTitle}"!`)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to apply for this job.',
            )
        } finally {
            setApplyingJobId(null)
        }
    }

    function handleApplyDetectedSkills() {
        if (!analysisResult || analysisResult.detectedSkills.length === 0) return

        const existingSkills = form.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)

        const existingLower = new Set(existingSkills.map((s) => s.toLowerCase()))

        const merged = [...existingSkills]
        for (const skill of analysisResult.detectedSkills) {
            if (!existingLower.has(skill.toLowerCase())) {
                merged.push(skill)
                existingLower.add(skill.toLowerCase())
            }
        }

        updateField('skills', merged.join(', '))
        setMessage('Detected skills added to your Skills field! Click "Save profile" above to save changes.')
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

    return (
        <main className="profile-page">
            <div className="profile-container">
                <button className="profile-back" onClick={onBack} type="button">
                    <ArrowLeft size={17} /> Back to jobs
                </button>

                <header className="profile-heading">
                    <div className="profile-avatar">
                        <UserRound size={30} />
                    </div>
                    <div>
                        <p className="profile-eyebrow">CANDIDATE ACCOUNT</p>
                        <h1>My Profile</h1>
                        <p>Manage your professional details and CV.</p>
                    </div>
                </header>

                {error && <div className="profile-alert profile-alert-error" role="alert">{error}</div>}
                {message && <div className="profile-alert profile-alert-success" role="status">{message}</div>}

                <section className="profile-card">
                    <div className="profile-card-heading">
                        <div>
                            <h2>Personal information</h2>
                            <p>Your account details and contact information.</p>
                        </div>
                    </div>

                    <div className="profile-account-grid">
                        <div className="profile-readonly">
                            <span>Full name</span>
                            <strong>{profile?.fullName || 'Not available'}</strong>
                        </div>
                        <div className="profile-readonly">
                            <span>Email address</span>
                            <strong>{profile?.email || 'Not available'}</strong>
                        </div>
                    </div>

                    <form onSubmit={handleSave}>
                        <div className="profile-form-grid">
                            <label className="profile-field">
                                Phone number
                                <input
                                    value={form.phone}
                                    onChange={(e) => updateField('phone', e.target.value)}
                                    maxLength={20}
                                    placeholder="Enter phone number"
                                />
                            </label>

                            <label className="profile-field">
                                Location
                                <input
                                    value={form.location}
                                    onChange={(e) => updateField('location', e.target.value)}
                                    maxLength={150}
                                    placeholder="City, state"
                                />
                            </label>

                            <label className="profile-field profile-field-full">
                                Desired job title
                                <input
                                    value={form.desiredJobTitle}
                                    onChange={(e) => updateField('desiredJobTitle', e.target.value)}
                                    maxLength={150}
                                    placeholder="e.g. Java Backend Developer"
                                />
                            </label>

                            <label className="profile-field profile-field-full">
                                Professional summary
                                <textarea
                                    value={form.professionalSummary}
                                    onChange={(e) => updateField('professionalSummary', e.target.value)}
                                    maxLength={5000}
                                    rows={4}
                                    placeholder="Introduce your experience, strengths, and career goals."
                                />
                            </label>

                            <label className="profile-field profile-field-full">
                                Skills
                                <textarea
                                    value={form.skills}
                                    onChange={(e) => updateField('skills', e.target.value)}
                                    maxLength={3000}
                                    rows={3}
                                    placeholder="Java, Spring Boot, PostgreSQL..."
                                />
                            </label>

                            <label className="profile-field profile-field-full">
                                Education
                                <textarea
                                    value={form.education}
                                    onChange={(e) => updateField('education', e.target.value)}
                                    maxLength={5000}
                                    rows={3}
                                    placeholder="Degrees, institutions, and graduation years"
                                />
                            </label>

                            <label className="profile-field profile-field-full">
                                Experience
                                <textarea
                                    value={form.experience}
                                    onChange={(e) => updateField('experience', e.target.value)}
                                    maxLength={10000}
                                    rows={4}
                                    placeholder="Previous roles, internships, projects, and achievements"
                                />
                            </label>
                        </div>

                        <div className="profile-form-actions">
                            <button className="profile-primary-button" type="submit" disabled={saving}>
                                {saving ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}
                                {saving ? 'Saving...' : 'Save profile'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="profile-card">
                    <div className="profile-card-heading">
                        <div className="profile-card-icon">
                            <FileText size={22} />
                        </div>
                        <div>
                            <h2>Resume / CV & Skill Analyzer</h2>
                            <p>Upload your CV as a PDF (up to 5 MB) to extract skills and find matching jobs.</p>
                        </div>
                    </div>

                    <div className="profile-cv-panel">
                        <div className="profile-cv-file">
                            <div className="profile-cv-icon"><FileText size={23} /></div>
                            <div>
                                <strong>{profile?.cvFileName || 'No CV uploaded yet'}</strong>
                                <p>{profile?.cvFileName ? 'PDF document ready for analysis' : 'Choose a PDF to add to your profile.'}</p>
                            </div>
                        </div>

                        <div className="profile-cv-actions">
                            <label className={`profile-secondary-button ${uploading ? 'is-disabled' : ''}`}>
                                {uploading
                                    ? <LoaderCircle className="spin" size={17} />
                                    : <Upload size={17} />}
                                {uploading ? 'Uploading...' : 'Upload PDF'}
                                <input
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    hidden
                                    disabled={uploading}
                                    onChange={(event) => void handleUpload(event)}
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
                                        {downloading
                                            ? <LoaderCircle className="spin" size={17} />
                                            : <Download size={17} />}
                                        {downloading ? 'Preparing...' : 'Download CV'}
                                    </button>

                                    <button
                                        className="profile-primary-button"
                                        type="button"
                                        disabled={analyzing || uploading}
                                        onClick={() => void handleAnalyzeCv()}
                                    >
                                        {analyzing
                                            ? <LoaderCircle className="spin" size={17} />
                                            : <Sparkles size={17} />}
                                        {analyzing ? 'Analyzing CV...' : 'Analyze CV & Find Jobs'}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {analysisResult && (
                        <div className="cv-analyzer-results">
                            <div className="cv-analyzer-header">
                                <div className="cv-analyzer-title">
                                    <CheckCircle2 size={19} className="cv-analyzer-check" />
                                    <h3>
                                        Detected Skills ({analysisResult.detectedSkills.length})
                                    </h3>
                                </div>

                                {analysisResult.detectedSkills.length > 0 && (
                                    <button
                                        type="button"
                                        className="cv-analyzer-sync-btn"
                                        onClick={handleApplyDetectedSkills}
                                    >
                                        <Plus size={15} />
                                        Add skills to profile
                                    </button>
                                )}
                            </div>

                            {analysisResult.detectedSkills.length > 0 ? (
                                <div className="cv-skill-badges">
                                    {analysisResult.detectedSkills.map((skill) => (
                                        <span key={skill} className="cv-skill-badge">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="cv-analyzer-empty">
                                    No matching technical keywords were detected in your PDF.
                                </p>
                            )}

                            {/* Recommended Jobs Based on CV Skills */}
                            <div className="cv-matched-jobs-section">
                                <div className="cv-analyzer-title" style={{ marginBottom: '14px' }}>
                                    <BriefcaseBusiness size={19} style={{ color: '#2563eb' }} />
                                    <h3>
                                        Recommended Jobs for Your CV ({matchedJobs.length})
                                    </h3>
                                </div>

                                {matchedJobs.length === 0 ? (
                                    <p className="cv-analyzer-empty">
                                        No published jobs currently match the skills detected in your CV.
                                    </p>
                                ) : (
                                    <div className="cv-matched-jobs-list">
                                        {matchedJobs.map(({ job, matchedSkills }) => {
                                            const isApplied = appliedJobIds.has(job.id)
                                            const isApplying = applyingJobId === job.id

                                            return (
                                                <article key={job.id} className="cv-matched-job-card">
                                                    <div className="cv-matched-job-info">
                                                        <div className="cv-matched-job-top">
                                                            <h4>{job.title}</h4>
                                                            <span className="cv-match-score">
                                                                {matchedSkills.length}{' '}
                                                                {matchedSkills.length === 1 ? 'skill match' : 'skill matches'}
                                                            </span>
                                                        </div>

                                                        <p className="cv-matched-job-meta">
                                                            {job.location || 'Remote / Flexible'} •{' '}
                                                            {job.employmentType.replaceAll('_', ' ')} •{' '}
                                                            {job.workplaceType} • {formatSalary(job)}
                                                        </p>

                                                        <div className="cv-matched-skill-Row">
                                                            <span className="cv-matched-label">Matched skills:</span>
                                                            {matchedSkills.map((skill) => (
                                                                <span key={skill} className="cv-matched-pill">
                                                                    {skill}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div className="cv-matched-job-actions">
                                                        <button
                                                            type="button"
                                                            className="profile-primary-button"
                                                            disabled={isApplying || isApplied}
                                                            onClick={() => void handleApplyForMatchedJob(job.id, job.title)}
                                                        >
                                                            {isApplied
                                                                ? 'Applied ✓'
                                                                : isApplying
                                                                    ? 'Applying...'
                                                                    : 'Apply Now'}
                                                        </button>
                                                    </div>
                                                </article>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="cv-extracted-text-section">
                                <button
                                    type="button"
                                    className="cv-text-toggle"
                                    onClick={() => setShowExtractedText((prev) => !prev)}
                                >
                                    {showExtractedText ? (
                                        <>
                                            <ChevronUp size={16} /> Hide extracted PDF text
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown size={16} /> View extracted PDF text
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
            </div>
        </main>
    )
}

export default CandidateProfilePage