import { useEffect, useState } from 'react'
import {
  getJobs,
  searchJobs,
  applyForJob,
  type Job,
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

function App() {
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
  const [loggedInEmail, setLoggedInEmail] = useState(
      () => sessionStorage.getItem('workerfind_email') ?? '',
  )
  const [loggedInRole, setLoggedInRole] = useState(
      () => sessionStorage.getItem('workerfind_role') ?? 'CANDIDATE',
  )
  const [applyingJobId, setApplyingJobId] = useState<number | null>(null)
  const [applicationMessage, setApplicationMessage] = useState('')
  const [applicationError, setApplicationError] = useState('')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [selectedApplicantsJob, setSelectedApplicantsJob] = useState<Job | null>(null)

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

  useEffect(() => {
    void loadJobs()
  }, [])

  function handleLoginSuccess(token: string, email: string, role = 'CANDIDATE') {
    const normalizedRole = role.toUpperCase()
    sessionStorage.setItem('workerfind_token', token)
    sessionStorage.setItem('workerfind_email', email)
    sessionStorage.setItem('workerfind_role', normalizedRole)
    setLoggedInEmail(email)
    setLoggedInRole(normalizedRole)

    if (normalizedRole === 'RECRUITER') {
      setCurrentPage('recruiter')
    } else {
      setCurrentPage('home')
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('workerfind_token')
    sessionStorage.removeItem('workerfind_email')
    sessionStorage.removeItem('workerfind_role')
    setLoggedInEmail('')
    setLoggedInRole('CANDIDATE')
    setCurrentPage('home')
    setApplicationMessage('')
    setApplicationError('')
  }

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setKeyword(searchInput.trim())
    await loadJobs(searchInput.trim())
  }

  async function handleApply(jobId: number) {
    setApplicationMessage('')
    setApplicationError('')

    if (!sessionStorage.getItem('workerfind_token')) {
      setApplicationError('Please log in before applying for a job.')
      setCurrentPage('login')
      return
    }

    try {
      setApplyingJobId(jobId)
      const application = await applyForJob(jobId)
      setApplicationMessage(
          `Application submitted successfully for ${application.jobTitle}.`,
      )
    } catch (err) {
      setApplicationError(
          err instanceof Error
              ? err.message
              : 'Unable to submit your application.',
      )
    } finally {
      setApplyingJobId(null)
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
            onBack={() => setCurrentPage('home')}
        />
    )
  }

  if (currentPage === 'applications') {
    return (
        <MyApplicationsPage
            onBack={() => setCurrentPage('home')}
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

            {applicationMessage && (
                <p role="status">{applicationMessage}</p>
            )}
            {applicationError && (
                <p role="alert">{applicationError}</p>
            )}

            <p className="results-count">
              {loading
                  ? 'Loading jobs...'
                  : error
                      ? 'Jobs unavailable'
                      : `${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'} found`}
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
            ) : jobs.length === 0 ? (
                <div className="state-card">
                  <h3>No jobs found</h3>
                  <p>Try another keyword or clear your search.</p>
                </div>
            ) : (
                <div className="job-list">
                  {jobs.map((job) => (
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
                            <span className="published-badge">
                              <i /> Published
                            </span>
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
                              <div className="job-card-actions">
                                <button
                                    type="button"
                                    className="outline-button"
                                    disabled={
                                        applyingJobId === job.id
                                    }
                                    onClick={() =>
                                        void handleApply(job.id)
                                    }
                                >
                                  {applyingJobId === job.id
                                      ? 'Applying...'
                                      : 'Apply Now'}
                                </button>
                              </div>
                          )}
                        </div>
                      </article>
                  ))}
                </div>
            )}
          </section>
        </main>
      </div>
  )
}

export default App