
import { useEffect, useState } from 'react'
import './CandidateProfilePage.css'
import {
    ArrowLeft,
    Download,
    FileText,
    LoaderCircle,
    Save,
    Upload,
    UserRound,
} from 'lucide-react'
import {
    downloadCandidateCv,
    getMyCandidateProfile,
    updateMyCandidateProfile,
    uploadCandidateCv,
    type CandidateProfile,
    type CandidateProfileRequest,
} from '../api'

interface Props {
    onBack: () => void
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
            setMessage('Your CV has been uploaded successfully.')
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
                            <h2>Resume / CV</h2>
                            <p>Upload your CV as a PDF, up to 5 MB.</p>
                        </div>
                    </div>

                    <div className="profile-cv-panel">
                        <div className="profile-cv-file">
                            <div className="profile-cv-icon"><FileText size={23} /></div>
                            <div>
                                <strong>{profile?.cvFileName || 'No CV uploaded yet'}</strong>
                                <p>{profile?.cvFileName ? 'PDF document' : 'Choose a PDF to add to your profile.'}</p>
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
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </main>
    )
}

export default CandidateProfilePage
