import { useEffect, useState } from 'react'
import {
  getJobs,
  searchJobs,
  applyForJob,
  getMyApplications,
  getMyCandidateProfile,
  type Job,
  type CandidateProfile,
} from './api'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import './App.css'
import CandidateProfilePage from './pages/CandidateProfilePage'
import MyApplicationsPage from './pages/MyApplicationsPage'
import RecruiterDashboardPage from './pages/RecruiterDashboardPage'
import CreateJobPage from './pages/CreateJobPage'
import RecruiterApplicantsPage from './pages/RecruiterApplicantsPage'

type CurrentPage =
    | 'home'
    | 'login'
    | 'register'
    | 'profile'
    | 'applications'
    | 'recruiter'
    | 'create-job'
    | 'recruiter-applicants'

// Checks all 8 profile/CV requirements and returns any missing item labels
function getMissingProfileFields(profile: CandidateProfile | null): string[] {
  if (!profile) return ['Complete profile details', 'Resume / CV']

  const missing: string[] = []
  if (!profile.desiredJobTitle?.trim()) missing.push('Target Job Title')
  if (!profile.location?.trim()) missing.push('Location')
  if (!profile.phone?.trim()) missing.push('Phone Number')
  if (!profile.professionalSummary?.trim()) missing.push('About / Summary')
  if (!profile.skills?.trim()) missing.push('Skills')
  if (!profile.education?.trim()) missing.push('Education')
  if (!profile.experience?.trim()) missing.push('Experience & Projects')
  if (!profile.cvFileName?.trim()) missing.push('Resume / CV (PDF)')
  return missing
}

function App() {
  // Restore recruiter dashboard on reload if signed in as RECRUITER
  const [currentPage, setCurrentPage] = useState<CurrentPage>(() => {
    const savedToken = sessionStorage.getItem('workerfind_token')
    const savedRole = sessionStorage.getItem('workerfind_role')
    if (savedToken && savedRole === 'RECRUITER') {
      return 'recruiter'
    }
    return 'home'
  })

  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')

  // Front-page job filter states
  const [workplaceFilter, setWorkplaceFilter] = useState('ALL')
  const [employmentFilter, setEmploymentFilter] = useState('ALL')
  const [locationFilter, setLocationFilter] = useState('')

  // Session state hydrated from sessionStorage
  const [loggedInEmail, setLoggedInEmail] = useState(
      () => sessionStorage.getItem('workerfind_email') ?? '',
  )
  const [loggedInRole, setLoggedInRole] = useState(
      () => sessionStorage.getItem('workerfind_role') ?? 'CANDIDATE',
  )

  const [applyingJobId, setApplyingJobId] = useState<number | null>(null)
  const [appliedJobIds, setAppliedJobIds] = useState<Set<number>>(new Set())
  const [applicationMessage, setApplicationMessage] = useState('')
  const [applicationError, setApplicationError] = useState('')

  // Cover letter draft state for the currently selected job card
  const [coverLetterJobId, setCoverLetterJobId] = useState<number | null>(null)
  const [coverLetterText, setCoverLetterText] = useState('')

  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [selectedApplicantsJob, setSelectedApplicantsJob] = useState<Job | null>(null)

  // Fetch published jobs or search by keyword
  async function loadJobs(searchTerm = '') {
    setLoading(true)
    setError('')

    try {
      const results = searchTerm.trim()
          ? await searchJobs(searchTerm.trim())
          : await getJobs()

      setJobs(results)
    } catch (err) {
      setError(
          err instanceof Error ? err.message : 'Unable to load jobs.',
      )
    } finally {
      setLoading(false)
    }
  }

  // Load candidate's active applications so already-applied jobs show "Applied ✓"
  async function loadAppliedJobs() {
    const token = sessionStorage.getItem('workerfind_token')
    const role = sessionStorage.getItem('workerfind_role')

    if (!token || role !== 'CANDIDATE') {
      setAppliedJobIds(new Set())
      return
    }

    try {
      const apps = await getMyApplications()
      const activeIds = new Set(
          apps
              .filter((app) => app.status !== 'WITHDRAWN')
              .map((app) => app.jobId),
      )
      setAppliedJobIds(activeIds)
    } catch {
      // Ignore transient errors if token is missing or expired
    }
  }

  // Initial load on mount without synchronous setState inside effect body
  useEffect(() => {
    let active = true

    async function init() {
      try {
        const results = await getJobs()
        if (!active) return
        setJobs(results)
        setError('')
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Unable to load jobs.')
      } finally {
        if (active) setLoading(false)
      }

      const token = sessionStorage.getItem('workerfind_token')
      const role = sessionStorage.getItem('workerfind_role')
      if (!token || role !== 'CANDIDATE') {
        if (active) setAppliedJobIds(new Set())
        return
      }

      try {
        const apps = await getMyApplications()
        if (!active) return
        const activeIds = new Set(
            apps
                .filter((app) => app.status !== 'WITHDRAWN')
                .map((app) => app.jobId),
        )
        setAppliedJobIds(activeIds)
      } catch {
        // Ignore transient errors if token is missing or expired
      }
    }

    void init()

    return () => {
      active = false
    }
  }, [])

  // Persist user info and navigate after sign-in
  function handleLoginSuccess(token: string, email: string, role = 'CANDIDATE') {
    const normalizedRole = role.toUpperCase()
    sessionStorage.setItem('workerfind_token', token)
    sessionStorage.setItem('workerfind_email', email)
    sessionStorage.setItem('workerfind_role', normalizedRole)
    setLoggedInEmail(email)
    setLoggedInRole(normalizedRole)
    setApplicationError('')

    if (normalizedRole === 'RECRUITER') {
      setCurrentPage('recruiter')
    } else {
      void loadAppliedJobs()
      setCurrentPage('profile')
    }
  }

  // Clear session state on logout
  function handleLogout() {
    sessionStorage.removeItem('workerfind_token')
    sessionStorage.removeItem('workerfind_email')
    sessionStorage.removeItem('workerfind_role')
    setLoggedInEmail('')
    setLoggedInRole('CANDIDATE')
    setAppliedJobIds(new Set())
    setCoverLetterJobId(null)
    setCoverLetterText('')
    setCurrentPage('home')
    setApplicationMessage('')
    setApplicationError('')
  }

  // Submit keyword search
  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setKeyword(searchInput.trim())
    await loadJobs(searchInput.trim())
  }

  // Reset keyword search and all front-page filters
  function handleResetFilters() {
    setSearchInput('')
    setKeyword('')
    setWorkplaceFilter('ALL')
    setEmploymentFilter('ALL')
    setLocationFilter('')
    void loadJobs()
  }

  // Step 1: Check login & 100% profile completeness, then open cover letter composer
  async function handleStartApply(jobId: number) {
    setApplicationMessage('')
    setApplicationError('')

    if (!sessionStorage.getItem('workerfind_token')) {
      setApplicationError(
          'Please log in to your candidate account before applying for a job.',
      )
      return
    }

    try {
      setApplyingJobId(jobId)
      const profile = await getMyCandidateProfile()
      const missingFields = getMissingProfileFields(profile)

      if (missingFields.length > 0) {
        setApplicationError(
            `Please complete your profile (100%) before applying. Missing: ${missingFields.join(', ')}.`,
        )
        return
      }

      // Open cover letter composer on this job card
      setCoverLetterJobId(jobId)
      setCoverLetterText('')
    } catch (err) {
      setApplicationError(
          err instanceof Error ? err.message : 'Unable to verify your profile.',
      )
    } finally {
      setApplyingJobId(null)
    }
  }

  // Step 2: Submit application along with the candidate's cover letter
  async function handleConfirmApply(jobId: number) {
    setApplicationMessage('')
    setApplicationError('')

    try {
      setApplyingJobId(jobId)
      const application = await applyForJob(jobId, coverLetterText)

      setAppliedJobIds((prev) => new Set(prev).add(jobId))
      setCoverLetterJobId(null)
      setCoverLetterText('')
      setApplicationMessage(
          `Application submitted successfully for ${application.jobTitle}.`,
      )
    } catch (err) {
      const msg =
          err instanceof Error
              ? err.message
              : 'Unable to submit your application.'

      if (msg.toLowerCase().includes('already applied')) {
        setAppliedJobIds((prev) => new Set(prev).add(jobId))
        setCoverLetterJobId(null)
      }
      setApplicationError(msg)
    } finally {
      setApplyingJobId(null)
    }
  }

  // Format salary range for job cards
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

  // --- location

  const normalizedLocation = locationFilter.trim().toLowerCase()
  const hasActiveFilters =
      Boolean(keyword.trim()) ||
      workplaceFilter !== 'ALL' ||
      employmentFilter !== 'ALL' ||
      Boolean(normalizedLocation)

  const filteredJobs = jobs.filter((job) => {
    const matchesWorkplace =
        workplaceFilter === 'ALL' ||
        job.workplaceType?.toUpperCase() === workplaceFilter

    const matchesEmployment =
        employmentFilter === 'ALL' ||
        job.employmentType?.toUpperCase() === employmentFilter

    const matchesLocation =
        !normalizedLocation ||
        (job.location ?? '').toLowerCase().includes(normalizedLocation)

    return matchesWorkplace && matchesEmployment && matchesLocation
  })

  // --- Secondary Views ---

  if (currentPage === 'register') {
    return (
        <RegisterPage
            onNavigateToLogin={() => setCurrentPage('login')}
        />
    )
  }

  if (currentPage === 'login') {
    return (
        <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateToRegister={() => setCurrentPage('register')}
        />
    )
  }

  if (currentPage === 'profile') {
    return (
        <CandidateProfilePage
            onBack={() => {
              void loadAppliedJobs()
              setCurrentPage('home')
            }}
        />
    )
  }

  if (currentPage === 'applications') {
    return (
        <MyApplicationsPage
            onBack={() => {
              void loadAppliedJobs()
              setCurrentPage('home')
            }}
        />
    )
  }

  if (currentPage === 'recruiter') {
    return (
        <RecruiterDashboardPage
            onBack={() => setCurrentPage('home')}
            onCreateJob={() => {
              setSelectedJob(null)
              setCurrentPage('create-job')
            }}
            onEditJob={(job) => {
              setSelectedJob(job)
              setCurrentPage('create-job')
            }}
            onViewApplicants={(job) => {
              setSelectedApplicantsJob(job)
              setCurrentPage('recruiter-applicants')
            }}
        />
    )
  }

  if (currentPage === 'create-job') {
    return (
        <CreateJobPage
            job={selectedJob ?? undefined}
            onBack={() => {
              setSelectedJob(null)
              setCurrentPage('recruiter')
            }}
            onJobCreated={() => {
              setSelectedJob(null)
              setCurrentPage('recruiter')
            }}
        />
    )
  }

  if (currentPage === 'recruiter-applicants' && selectedApplicantsJob) {
    return (
        <RecruiterApplicantsPage
            jobId={selectedApplicantsJob.id}
            jobTitle={selectedApplicantsJob.title}
            onBack={() => {
              setSelectedApplicantsJob(null)
              setCurrentPage('recruiter')
            }}
        />
    )
  }

  // --- Main Jobs Board ---

  return (
      <div className="app">
        <header className="navbar">
          <a
              className="brand"
              href="#jobs"
              onClick={(event) => {
                event.preventDefault()
                setCurrentPage('home')
              }}
          >
            <span className="brand-icon">W</span>
            <span className="brand-name">
              Worker<span>Find</span>
            </span>
          </a>

          <nav className="nav-links">
            <a className="active" href="#jobs">
              Find Jobs
            </a>
          </nav>

          <div className="nav-actions">
            {loggedInEmail ? (
                <>
                  {loggedInRole === 'CANDIDATE' && (
                      <>
                        <button
                            type="button"
                            className="login-button"
                            onClick={() => setCurrentPage('profile')}
                        >
                          My Profile
                        </button>
                        <button
                            type="button"
                            className="login-button"
                            onClick={() => setCurrentPage('applications')}
                        >
                          My Applications
                        </button>
                      </>
                  )}

                  {loggedInRole === 'RECRUITER' && (
                      <button
                          type="button"
                          className="login-button"
                          onClick={() => setCurrentPage('recruiter')}
                      >
                        Recruiter Dashboard
                      </button>
                  )}

                  <span>{loggedInEmail}</span>
                  <button
                      className="login-button"
                      onClick={handleLogout}
                  >
                    Log out
                  </button>
                </>
            ) : (
                <>
                  <button
                      className="login-button"
                      onClick={() => setCurrentPage('login')}
                  >
                    Log in
                  </button>
                  <button
                      className="signup-button"
                      onClick={() => setCurrentPage('register')}
                  >
                    Sign up
                  </button>
                </>
            )}
          </div>
        </header>

        <main className="jobs-layout" id="jobs">
          <section className="results-column">
            <div className="results-header">
              <div>
                <span className="eyebrow">WORKERFIND JOBS</span>
                <h2>Available Jobs</h2>
                <p>Browse published jobs and apply for a position.</p>
              </div>
            </div>

            <form className="search-box" onSubmit={handleSearch}>
              <label className="search-field">
                <input
                    value={searchInput}
                    onChange={(event) =>
                        setSearchInput(event.target.value)
                    }
                    placeholder="Search job titles or skills"
                    aria-label="Search job titles or skills"
                />
              </label>
              <button
                  type="submit"
                  className="search-button"
                  disabled={loading}
              >
                Search jobs
              </button>
              {keyword && (
                  <button
                      type="button"
                      className="login-button"
                      onClick={() => {
                        setSearchInput('')
                        setKeyword('')
                        void loadJobs()
                      }}
                  >
                    Clear search
                  </button>
              )}
            </form>

            {/* Front-page filters: Workplace, Employment Type, Location */}
            <div
                aria-label="Filter jobs"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                  gap: '12px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  marginBottom: '16px',
                  alignItems: 'end',
                }}
            >
              <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#475569',
                  }}
              >
                Workplace
                <select
                    value={workplaceFilter}
                    onChange={(event) => setWorkplaceFilter(event.target.value)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '14px',
                    }}
                >
                  <option value="ALL">All Workplaces</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">Onsite</option>
                </select>
              </label>

              <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#475569',
                  }}
              >
                Employment Type
                <select
                    value={employmentFilter}
                    onChange={(event) => setEmploymentFilter(event.target.value)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#0f172a',
                      fontSize: '14px',
                    }}
                >
                  <option value="ALL">All Job Types</option>
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERNSHIP">Internship</option>
                </select>
              </label>

                <label
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#475569',
                    }}
                >
                    Location
                    <input
                        type="text"
                        value={locationFilter}
                        onChange={(event) => setLocationFilter(event.target.value)}
                        placeholder="e.g. Chennai, Remote"
                        style={{
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#f8fafc',
                            color: '#0f172a',
                            fontSize: '14px',
                        }}
                    />
                </label>

              {hasActiveFilters && (
                  <button
                      type="button"
                      className="login-button"
                      style={{ height: '39px' }}
                      onClick={handleResetFilters}
                  >
                    Reset filters
                  </button>
              )}
            </div>

            {applicationMessage && (
                <p role="status">{applicationMessage}</p>
            )}

            {applicationError && (
                <div
                    role="alert"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                >
                  <span>{applicationError}</span>
                  {!loggedInEmail ? (
                      <button
                          type="button"
                          className="login-button"
                          onClick={() => {
                            setApplicationError('')
                            setCurrentPage('login')
                          }}
                      >
                        Go to Log in
                      </button>
                  ) : (
                      loggedInRole === 'CANDIDATE' &&
                      applicationError
                          .toLowerCase()
                          .includes('complete your profile') && (
                          <button
                              type="button"
                              className="login-button"
                              onClick={() => {
                                setApplicationError('')
                                setCurrentPage('profile')
                              }}
                          >
                            Complete My Profile
                          </button>
                      )
                  )}
                </div>
            )}

            <p className="results-count">
              {loading
                  ? 'Loading jobs...'
                  : error
                      ? 'Jobs unavailable'
                      : `${filteredJobs.length} ${filteredJobs.length === 1 ? 'job' : 'jobs'} found`}
            </p>

            {loading ? (
                <div className="state-card">
                  <div className="spinner" />
                  <h3>Loading jobs</h3>
                </div>
            ) : error ? (
                <div className="state-card">
                  <h3>Unable to load jobs</h3>
                  <p>{error}</p>
                  <button
                      className="outline-button"
                      onClick={() => void loadJobs(keyword)}
                  >
                    Try again
                  </button>
                </div>
            ) : filteredJobs.length === 0 ? (
                <div className="state-card">
                  <h3>No jobs found</h3>
                  <p>Try adjusting your filters or clearing your search.</p>
                  {hasActiveFilters && (
                      <button
                          type="button"
                          className="outline-button"
                          onClick={handleResetFilters}
                      >
                        Reset filters
                      </button>
                  )}
                </div>
            ) : (
                <div className="job-list">
                  {filteredJobs.map((job) => {
                    const isApplied = appliedJobIds.has(job.id)
                    const isApplying = applyingJobId === job.id
                    const isComposingCoverLetter = coverLetterJobId === job.id

                    return (
                        <article className="job-card" key={job.id}>
                          <div className="company-logo">
                            {job.title.charAt(0).toUpperCase()}
                          </div>

                          <div className="job-content">
                            <div className="job-heading">
                              <div>
                                <h3>{job.title}</h3>
                                <p className="job-location">
                                  {job.location}
                                </p>
                              </div>
                            </div>

                            <div className="job-tags">
                              <span className="tag tag-blue">
                                {job.employmentType.replaceAll(
                                    '_',
                                    ' ',
                                )}
                              </span>
                              <span className="tag tag-purple">
                                {job.workplaceType}
                              </span>
                              <span className="tag tag-green">
                                {formatSalary(job)}
                              </span>
                            </div>

                            <p className="job-description">
                              {job.description}
                            </p>

                            <div className="job-meta">
                              <p>
                                <strong>Requirements:</strong>{' '}
                                {job.requirements ||
                                    'Not specified'}
                              </p>
                              <p>
                                <strong>Application deadline:</strong>{' '}
                                {job.applicationDeadline ||
                                    'Not specified'}
                              </p>
                            </div>

                            {(!loggedInEmail || loggedInRole === 'CANDIDATE') && (
                                <div
                                    className="job-card-actions"
                                    style={{
                                      flexDirection: 'column',
                                      alignItems: 'stretch',
                                      gap: '10px',
                                    }}
                                >
                                  {isComposingCoverLetter ? (
                                      <div
                                          style={{
                                            padding: '14px',
                                            borderRadius: '12px',
                                            background: '#f8fafc',
                                            border: '1px solid #cbd5e1',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '10px',
                                          }}
                                      >
                                        <label
                                            htmlFor={`cover-letter-${job.id}`}
                                            style={{
                                              fontSize: '13.5px',
                                              fontWeight: 600,
                                              color: '#0f172a',
                                            }}
                                        >
                                          Cover Letter (Optional)
                                        </label>
                                        <textarea
                                            id={`cover-letter-${job.id}`}
                                            rows={4}
                                            maxLength={3000}
                                            value={coverLetterText}
                                            onChange={(event) =>
                                                setCoverLetterText(event.target.value)
                                            }
                                            placeholder="Write a short cover letter highlighting your skills and fit for this role..."
                                            style={{
                                              width: '100%',
                                              padding: '10px 12px',
                                              borderRadius: '8px',
                                              border: '1px solid #cbd5e1',
                                              fontFamily: 'inherit',
                                              fontSize: '14px',
                                              boxSizing: 'border-box',
                                            }}
                                        />
                                        <div
                                            style={{
                                              display: 'flex',
                                              gap: '8px',
                                              justifyContent: 'flex-end',
                                            }}
                                        >
                                          <button
                                              type="button"
                                              className="login-button"
                                              disabled={isApplying}
                                              onClick={() => {
                                                setCoverLetterJobId(null)
                                                setCoverLetterText('')
                                              }}
                                          >
                                            Cancel
                                          </button>
                                          <button
                                              type="button"
                                              className="signup-button"
                                              disabled={isApplying}
                                              onClick={() =>
                                                  void handleConfirmApply(job.id)
                                              }
                                          >
                                            {isApplying
                                                ? 'Submitting...'
                                                : 'Submit Application'}
                                          </button>
                                        </div>
                                      </div>
                                  ) : (
                                      <div
                                          style={{
                                            display: 'flex',
                                            justifyContent: 'flex-end',
                                          }}
                                      >
                                        <button
                                            type="button"
                                            className="outline-button"
                                            disabled={isApplying || isApplied}
                                            style={
                                              isApplied
                                                  ? {
                                                    background: '#ecfdf5',
                                                    borderColor: '#10b981',
                                                    color: '#047857',
                                                  }
                                                  : undefined
                                            }
                                            onClick={() =>
                                                void handleStartApply(job.id)
                                            }
                                        >
                                          {isApplied
                                              ? 'Applied ✓'
                                              : isApplying
                                                  ? 'Checking...'
                                                  : 'Apply Now'}
                                        </button>
                                      </div>
                                  )}
                                </div>
                            )}
                          </div>
                        </article>
                    )
                  })}
                </div>
            )}
          </section>
        </main>
      </div>
  )
}

export default App