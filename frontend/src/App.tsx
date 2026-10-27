
import { useEffect, useMemo, useState } from 'react'
import { getJobs, type Job } from './api'
import './App.css'

function App() {
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const [employmentTypes, setEmploymentTypes] = useState<string[]>([])
  const [workplaceTypes, setWorkplaceTypes] = useState<string[]>([])
  const [minSalary, setMinSalary] = useState('')
  const [maxSalary, setMaxSalary] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getJobs()
        .then(setJobs)
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : 'Unable to load jobs.')
        })
        .finally(() => setLoading(false))
  }, [])

  const filteredJobs = useMemo(() => {
    const result = jobs.filter((job) => {
      const searchableText =
          `${job.title} ${job.description} ${job.requirements}`.toLowerCase()

      const matchesKeyword = searchableText.includes(keyword.toLowerCase())
      const matchesLocation = job.location
          .toLowerCase()
          .includes(location.toLowerCase())

      const matchesEmployment =
          employmentTypes.length === 0 ||
          employmentTypes.includes(job.employmentType)

      const matchesWorkplace =
          workplaceTypes.length === 0 ||
          workplaceTypes.includes(job.workplaceType)

      const matchesMinSalary =
          !minSalary ||
          (job.salaryMax != null && job.salaryMax >= Number(minSalary))

      const matchesMaxSalary =
          !maxSalary ||
          (job.salaryMin != null && job.salaryMin <= Number(maxSalary))

      return (
          matchesKeyword &&
          matchesLocation &&
          matchesEmployment &&
          matchesWorkplace &&
          matchesMinSalary &&
          matchesMaxSalary
      )
    })

    return result.sort((a, b) => {
      if (sortBy === 'oldest') {
        return a.createdAt.localeCompare(b.createdAt)
      }
      if (sortBy === 'salary-high') {
        return (b.salaryMax ?? 0) - (a.salaryMax ?? 0)
      }
      if (sortBy === 'salary-low') {
        return (a.salaryMin ?? 0) - (b.salaryMin ?? 0)
      }
      return b.createdAt.localeCompare(a.createdAt)
    })
  }, [
    jobs,
    keyword,
    location,
    employmentTypes,
    workplaceTypes,
    minSalary,
    maxSalary,
    sortBy,
  ])

  function toggleFilter(
      value: string,
      selected: string[],
      setter: (values: string[]) => void,
  ) {
    setter(
        selected.includes(value)
            ? selected.filter((item) => item !== value)
            : [...selected, value],
    )
  }

  function clearFilters() {
    setKeyword('')
    setLocation('')
    setEmploymentTypes([])
    setWorkplaceTypes([])
    setMinSalary('')
    setMaxSalary('')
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

  return (
      <div className="app">
        <header className="navbar">
          <a className="brand" href="#">
            <span className="brand-icon">W</span>
            <span className="brand-name">Worker<span>Find</span></span>
          </a>

          <nav className="nav-links">
            <a className="active" href="#jobs">Find Jobs</a>
            <a href="#companies">Companies</a>
            <a href="#employers">For Employers</a>
            <a href="#resources">Resources</a>
          </nav>

          <div className="nav-actions">
            <button
                className="login-button"
                onClick={() => alert('Login page is the next feature to build.')}
            >
              Log in
            </button>
            <button
                className="signup-button"
                onClick={() => alert('Registration page is the next feature to build.')}
            >
              Sign up
            </button>
          </div>
        </header>

        <main>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>

              <h1>
                Find work that
                <br />
                <span>moves you forward.</span>
              </h1>

              <p>
                Discover opportunities, connect with great companies,
                and build the career you deserve.
              </p>

              <form
                  className="search-box"
                  onSubmit={(event) => {
                    event.preventDefault()
                    document.getElementById('jobs')?.scrollIntoView({
                      behavior: 'smooth',
                    })
                  }}
              >
                <label className="search-field">
                  <span className="field-icon">⌕</span>
                  <input
                      value={keyword}
                      onChange={(event) => setKeyword(event.target.value)}
                      placeholder="Job title, skills or company"
                      aria-label="Job title, skills or company"
                  />
                </label>

                <label className="search-field location-field">
                  <span className="field-icon">⌖</span>
                  <input
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="City, state or remote"
                      aria-label="City, state or remote"
                  />
                </label>

                <button type="submit" className="search-button">
                  Search jobs <span>→</span>
                </button>
              </form>

              <div className="popular">
                <span>Popular searches:</span>
                {['Java', 'Spring Boot', 'Frontend', 'DevOps', 'Remote', 'AWS', 'FULL_TIME'].map(
                    (term) => (
                        <button
                            key={term}
                            type="button"
                            onClick={() => {
                              if (term === 'Remote') {
                                setKeyword('')
                                setWorkplaceTypes(['REMOTE'])
                              } else if (term === 'FULL_TIME') {
                                setKeyword('')
                                setEmploymentTypes(['FULL_TIME'])
                              } else {
                                setKeyword(term)
                              }
                            }}
                            className="popular-tag"
                        >
                          {term === 'FULL_TIME' ? 'Full Time' : term}
                        </button>
                    ),
                )}
              </div>
            </div>

            <div className="hero-visual">
              <img
                  src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85"
                  alt="Bright modern office workspace"
              />
              <div className="hero-image-shade" />
              <div className="hero-note">
                <span>✦</span>
                <p>Better opportunities.<br />Brighter tomorrow.</p>
              </div>
              <div className="floating-card">
                <div className="floating-icon">↗</div>
                <div>
                  <strong>Your next move</strong>
                  <span>Starts right here</span>
                </div>
              </div>
            </div>
          </section>

          <section className="benefits">
            <div><span className="benefit-icon">⌕</span><strong>Find opportunities</strong><span>Discover your next role</span></div>
            <div><span className="benefit-icon">◎</span><strong>Explore careers</strong><span>Find your best fit</span></div>
            <div><span className="benefit-icon">↗</span><strong>Move forward</strong><span>Take the next step</span></div>
          </section>

          <section className="jobs-layout" id="jobs">
            <div className="results-column">
              <div className="results-header">
                <div>
                  <span className="eyebrow">OPPORTUNITIES FOR YOU</span>
                  <h2>Explore open positions</h2>
                  <p>Find a role that matches your skills and ambitions.</p>
                </div>

                <label className="sort-control">
                  <span>Sort:</span>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="salary-high">Highest salary</option>
                    <option value="salary-low">Lowest salary</option>
                  </select>
                </label>
              </div>

              <div className="results-count">
                {loading ? 'Loading jobs…' : error ? 'Jobs unavailable' : `${filteredJobs.length} ${filteredJobs.length === 1 ? 'job' : 'jobs'} found`}
              </div>

              {loading ? (
                  <div className="state-card">
                    <div className="spinner" />
                    <h3>Finding opportunities</h3>
                    <p>Loading the latest jobs from WorkerFind.</p>
                  </div>
              ) : error ? (
                  <div className="state-card">
                    <h3>We couldn't load jobs</h3>
                    <p>{error}</p>
                    <button className="outline-button" onClick={() => window.location.reload()}>
                      Try again
                    </button>
                  </div>
              ) : filteredJobs.length === 0 ? (
                  <div className="state-card">
                    <h3>No matching jobs found</h3>
                    <p>Try changing your search or clearing your filters.</p>
                    <button className="outline-button" onClick={clearFilters}>
                      Clear all filters
                    </button>
                  </div>
              ) : (
                  <div className="job-list">
                    {filteredJobs.map((job) => (
                        <article className="job-card" key={job.id}>
                          <div className="company-logo">{job.title.charAt(0).toUpperCase()}</div>

                          <div className="job-content">
                            <div className="job-heading">
                              <div>
                                <h3>{job.title}</h3>
                                <p className="job-location">⌖ &nbsp;WorkerFind <span>·</span> {job.location}</p>
                              </div>
                              <span className="published-badge"><i /> Published</span>
                            </div>

                            <div className="job-tags">
                              <span className="tag tag-blue">▣ &nbsp;{job.employmentType.replaceAll('_', ' ')}</span>
                              <span className="tag tag-purple">♧ &nbsp;{job.workplaceType}</span>
                              <span className="tag tag-green">₹ &nbsp;{formatSalary(job)}</span>
                            </div>

                            <p className="job-description">{job.description}</p>

                            <div className="job-divider" />

                            <div className="job-meta">
                              <p><span>◇</span> <strong>Requirements:</strong> {job.requirements || 'Not specified'}</p>
                              <p><span>▦</span> <strong>Application deadline:</strong> {job.applicationDeadline || 'Not specified'}</p>
                            </div>

                            <div className="job-card-actions">
                              <button
                                  className="outline-button"
                                  onClick={() => alert(`Job details for "${job.title}" will be implemented next.`)}
                              >
                                View details <span>→</span>
                              </button>
                            </div>
                          </div>
                        </article>
                    ))}
                  </div>
              )}
            </div>

            <aside className="filters-panel">
              <div className="filters-heading">
                <h3><span>☷</span> Filters</h3>
                <button onClick={clearFilters}>Clear all</button>
              </div>

              <label className="filter-label" htmlFor="filter-location">Location</label>
              <div className="filter-input">
                <span>⌖</span>
                <input
                    id="filter-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City or remote"
                />
              </div>

              <fieldset className="filter-group">
                <legend>Employment type</legend>
                {[
                  ['FULL_TIME', 'Full Time'],
                  ['PART_TIME', 'Part Time'],
                  ['CONTRACT', 'Contract'],
                  ['INTERNSHIP', 'Internship'],
                ].map(([value, label]) => (
                    <label className="check-option" key={value}>
                      <input
                          type="checkbox"
                          checked={employmentTypes.includes(value)}
                          onChange={() => toggleFilter(value, employmentTypes, setEmploymentTypes)}
                      />
                      <span className="custom-check" />
                      {label}
                    </label>
                ))}
              </fieldset>

              <fieldset className="filter-group">
                <legend>Workplace type</legend>
                <div className="workplace-options">
                  {[
                    ['ONSITE', 'Onsite'],
                    ['HYBRID', 'Hybrid'],
                    ['REMOTE', 'Remote'],
                  ].map(([value, label]) => (
                      <label className="check-option" key={value}>
                        <input
                            type="checkbox"
                            checked={workplaceTypes.includes(value)}
                            onChange={() => toggleFilter(value, workplaceTypes, setWorkplaceTypes)}
                        />
                        <span className="custom-check" />
                        {label}
                      </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend>Salary range (INR)</legend>
                <div className="salary-inputs">
                  <input
                      type="number"
                      min="0"
                      value={minSalary}
                      onChange={(e) => setMinSalary(e.target.value)}
                      placeholder="Min salary"
                      aria-label="Minimum salary"
                  />
                  <span>–</span>
                  <input
                      type="number"
                      min="0"
                      value={maxSalary}
                      onChange={(e) => setMaxSalary(e.target.value)}
                      placeholder="Max salary"
                      aria-label="Maximum salary"
                  />
                </div>
              </fieldset>

              <p className="filter-note">Filters update the results instantly.</p>
            </aside>
          </section>

          <section className="employer-banner" id="employers">
            <div>
              <span className="eyebrow">FOR EMPLOYERS</span>
              <h2>Find the people who move your business forward.</h2>
              <p>Publish opportunities and manage applications in one place.</p>
            </div>
            <button className="signup-button" onClick={() => alert('Recruiter dashboard will be connected next.')}>
              Hire with WorkerFind <span>→</span>
            </button>
          </section>
        </main>

        <footer id="resources">
          <a className="brand" href="#">
            <span className="brand-icon">W</span>
            <span className="brand-name">Worker<span>Find</span></span>
          </a>
          <p>Helping people find their next opportunity.</p>
          <span>© 2026 WorkerFind</span>
        </footer>
      </div>
  )
}

export default App
