export interface Job {
    id: number
    title: string
    description: string
    requirements: string
    location: string
    employmentType: string
    workplaceType: string
    salaryMin: number | null
    salaryMax: number | null
    currency: string
    status: string
    applicationDeadline: string | null
    recruiterId: number
    createdAt: string
    updatedAt: string
    offerStatus: string | null
}

const API_BASE_URL = '/api'

// Fetch all published jobs
export async function getJobs(): Promise<Job[]> {
    const response = await fetch(`${API_BASE_URL}/jobs`)

    if (!response.ok) {
        throw new Error(`Failed to load jobs (${response.status})`)
    }

    return response.json() as Promise<Job[]>
}

// Search published jobs by keyword
export async function searchJobs(keyword: string): Promise<Job[]> {
    const response = await fetch(
        `${API_BASE_URL}/jobs/search?keyword=${encodeURIComponent(keyword)}`,
    )

    if (!response.ok) {
        throw new Error(`Job search failed (${response.status})`)
    }

    return response.json() as Promise<Job[]>
}

export interface LoginRequest {
    email: string
    password: string
}

export interface LoginResponse {
    accessToken: string
    tokenType: string
    expiresIn: number
    email: string
    role?: string
}

// Authenticate user and receive JWT token
export async function login(
    request: LoginRequest,
): Promise<LoginResponse> {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    })

    if (!response.ok) {
        throw new Error(
            response.status === 401
                ? 'Invalid email or password.'
                : `Login failed (${response.status})`,
        )
    }

    return response.json() as Promise<LoginResponse>
}

export interface RegisterRequest {
    fullName: string
    email: string
    password: string
    role: 'CANDIDATE' | 'RECRUITER'
}

export interface RegisterResponse {
    message: string
    id: number
    fullName: string
    email: string
    roles: string[]
}

// Register a new candidate or recruiter account
export async function register(
    request: RegisterRequest,
): Promise<RegisterResponse> {
    const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    })

    if (!response.ok) {
        if (response.status === 409) {
            throw new Error('An account with this email already exists.')
        }

        if (response.status === 400) {
            throw new Error(
                'Please check your details. Passwords must be at least 8 characters.',
            )
        }

        throw new Error(`Registration failed (${response.status}).`)
    }

    return response.json() as Promise<RegisterResponse>
}

// Reset account password directly by email
export async function forgotPassword(
    email: string,
    newPassword: string,
): Promise<{ message: string }> {
    const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, newPassword }),
    })

    const data = await response.json().catch(() => null)
    if (!response.ok) {
        throw new Error(
            data?.error || data?.message || 'Unable to reset password.',
        )
    }

    return data
}

export interface JobApplicationResponse {
    id: number
    jobId: number
    jobTitle: string
    candidateId: number
    candidateEmail: string
    coverLetter: string | null
    status: string
    appliedAt: string
    updatedAt: string
    interviewDate: string | null
    interviewType: string | null
    meetingLink: string | null
    interviewLocation: string | null
    interviewInstructions: string | null
    interviewStatus: string | null
    offerStatus: string | null
}

// Submit job application with optional cover letter
export async function applyForJob(
    jobId: number,
    coverLetter?: string,
): Promise<JobApplicationResponse> {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in before applying for a job.')
    }

    const trimmedCoverLetter = coverLetter?.trim()
    const response = await fetch(
        `${API_BASE_URL}/candidate/applications/jobs/${jobId}`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                coverLetter: trimmedCoverLetter ? trimmedCoverLetter : null,
            }),
        },
    )

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('Only candidates can apply for jobs.')
        }

        if (response.status === 404) {
            throw new Error('This job was not found.')
        }

        if (response.status === 409) {
            throw new Error(
                'You have already applied for this job, or it is no longer available.',
            )
        }

        const errorBody = await response.json().catch(() => null)
        throw new Error(
            errorBody?.message ||
            errorBody?.error ||
            `Application failed (${response.status}).`,
        )
    }

    return response.json() as Promise<JobApplicationResponse>
}

// Submit candidate Yes (accepted = true) or No (accepted = false) decision on an offer
export async function respondToOffer(
    applicationId: number,
    accepted: boolean,
): Promise<JobApplicationResponse> {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in before responding to an offer.')
    }

    const response = await fetch(
        `${API_BASE_URL}/candidate/applications/${applicationId}/offer-response`,
        {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ accepted }),
        },
    )

    if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        throw new Error(
            errorBody?.message ||
            errorBody?.error ||
            `Unable to update offer response (${response.status}).`,
        )
    }

    return response.json() as Promise<JobApplicationResponse>
}

export interface CandidateProfile {
    id: number | null
    fullName: string
    email: string
    phone: string | null
    location: string | null
    professionalSummary: string | null
    skills: string | null
    education: string | null
    experience: string | null
    desiredJobTitle: string | null
    cvFileName: string | null
    cvContentType: string | null
    createdAt: string | null
    updatedAt: string | null
}

export interface CandidateProfileRequest {
    phone: string
    location: string
    professionalSummary: string
    skills: string
    education: string
    experience: string
    desiredJobTitle: string
}

function getCandidateToken(): string {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in to access your candidate profile.')
    }

    return token
}

async function handleProfileResponse(
    response: Response,
): Promise<CandidateProfile> {
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('Only candidates can access this profile.')
        }

        throw new Error(`Profile request failed (${response.status}).`)
    }

    return response.json() as Promise<CandidateProfile>
}

// Fetch logged-in candidate's profile
export async function getMyCandidateProfile(): Promise<CandidateProfile> {
    const token = getCandidateToken()

    const response = await fetch('/api/candidate/profile', {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    return handleProfileResponse(response)
}

// Update logged-in candidate's profile details
export async function updateMyCandidateProfile(
    request: CandidateProfileRequest,
): Promise<CandidateProfile> {
    const token = getCandidateToken()

    const response = await fetch('/api/candidate/profile', {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    })

    return handleProfileResponse(response)
}

// Upload PDF CV (max 5 MB)
export async function uploadCandidateCv(
    file: File,
): Promise<CandidateProfile> {
    const token = getCandidateToken()

    if (file.size > 5 * 1024 * 1024) {
        throw new Error('Your CV must not exceed 5 MB.')
    }

    if (
        file.type !== 'application/pdf' ||
        !file.name.toLowerCase().endsWith('.pdf')
    ) {
        throw new Error('Please select a PDF file.')
    }

    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/candidate/profile/cv', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: formData,
    })

    return handleProfileResponse(response)
}

// Download uploaded candidate CV as Blob
export async function downloadCandidateCv(): Promise<Blob> {
    const token = getCandidateToken()

    const response = await fetch('/api/candidate/profile/cv', {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 404) {
            throw new Error('No CV was found for your profile.')
        }

        throw new Error(`CV download failed (${response.status}).`)
    }

    return response.blob()
}

// Fetch all job applications submitted by the logged-in candidate
export async function getMyApplications(): Promise<JobApplicationResponse[]> {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in to view your applications.')
    }

    const response = await fetch('/api/candidate/applications/me', {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('Only candidates can view applications.')
        }

        throw new Error(`Failed to load applications (${response.status}).`)
    }

    return response.json() as Promise<JobApplicationResponse[]>
}

// Withdraw an application while still in APPLIED status
export async function withdrawApplication(
    applicationId: number,
): Promise<JobApplicationResponse> {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in to withdraw your application.')
    }

    const response = await fetch(
        `/api/candidate/applications/${applicationId}/withdraw`,
        {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    )

    if (!response.ok) {
        const message = await response.text()

        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('You cannot withdraw this application.')
        }

        throw new Error(message || 'Failed to withdraw application.')
    }

    return response.json() as Promise<JobApplicationResponse>
}

function getRecruiterToken(): string {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in as a recruiter.')
    }

    return token
}

// Retrieve all jobs belonging to the logged-in recruiter
export async function getRecruiterJobs(): Promise<Job[]> {
    const token = getRecruiterToken()

    const response = await fetch('/api/recruiter/jobs', {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('Only recruiters can access this dashboard.')
        }

        throw new Error(`Failed to load recruiter jobs (${response.status}).`)
    }

    return response.json() as Promise<Job[]>
}

export interface CreateJobRequest {
    title: string
    description: string
    requirements: string
    location: string
    employmentType: string
    workplaceType: string
    salaryMin: number | null
    salaryMax: number | null
    currency: string
    applicationDeadline: string | null
}

// Create a new job posting as a recruiter
export async function createRecruiterJob(
    request: CreateJobRequest,
): Promise<Job> {
    const token = getRecruiterToken()

    const response = await fetch('/api/recruiter/jobs', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    })

    if (!response.ok) {
        const message = await response.text()

        if (response.status === 401) {
            throw new Error('Your session has expired. Please log in again.')
        }

        if (response.status === 403) {
            throw new Error('Only recruiters can create jobs.')
        }

        throw new Error(message || `Job creation failed (${response.status}).`)
    }

    return response.json() as Promise<Job>
}

// Publish a draft job posting
export async function publishRecruiterJob(jobId: number): Promise<Job> {
    const token = getRecruiterToken()

    const response = await fetch(`/api/recruiter/jobs/${jobId}/publish`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        throw new Error((await response.text()) || 'Failed to publish job.')
    }

    return response.json() as Promise<Job>
}

// Close an active job posting
export async function closeRecruiterJob(jobId: number): Promise<Job> {
    const token = getRecruiterToken()

    const response = await fetch(`/api/recruiter/jobs/${jobId}/close`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        throw new Error((await response.text()) || 'Failed to close job.')
    }

    return response.json() as Promise<Job>
}

// Archive a job posting
export async function archiveRecruiterJob(jobId: number): Promise<Job> {
    const token = getRecruiterToken()

    const response = await fetch(`/api/recruiter/jobs/${jobId}/archive`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok) {
        throw new Error((await response.text()) || 'Failed to archive job.')
    }

    return response.json() as Promise<Job>
}

// Update an existing recruiter job posting
export async function updateRecruiterJob(
    jobId: number,
    request: CreateJobRequest,
): Promise<Job> {
    const token = getRecruiterToken()

    const response = await fetch(`/api/recruiter/jobs/${jobId}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    })

    if (!response.ok) {
        throw new Error((await response.text()) || 'Failed to update job.')
    }

    return response.json() as Promise<Job>
}

export interface RecruiterApplication {
    id: number
    jobId: number
    jobTitle: string
    candidateId: number
    candidateEmail: string
    coverLetter: string
    status: string
    interviewDate: string | null
    interviewType: string | null
    meetingLink: string | null
    interviewLocation: string | null
    interviewInstructions: string | null
    interviewStatus: string | null
    offerDate: string | null
    offerDownloadUrl: string | null
    offerStatus: string | null
    appliedAt: string
    updatedAt: string
}

// Fetch all applications for a specific recruiter job
export async function getRecruiterJobApplications(
    jobId: number,
): Promise<RecruiterApplication[]> {
    const token = getRecruiterToken()

    const response = await fetch(
        `/api/recruiter/jobs/${jobId}/applications`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    )

    if (!response.ok) {
        throw new Error(
            (await response.text()) || 'Failed to load applicants.',
        )
    }

    return response.json() as Promise<RecruiterApplication[]>
}

// Update an applicant's hiring stage status
export async function updateRecruiterApplicationStatus(
    applicationId: number,
    status: string,
): Promise<RecruiterApplication> {
    const token = getRecruiterToken()

    const response = await fetch(
        `/api/recruiter/jobs/applications/${applicationId}/status`,
        {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status }),
        },
    )

    if (!response.ok) {
        throw new Error(
            (await response.text()) || 'Failed to update application status.',
        )
    }

    return response.json() as Promise<RecruiterApplication>
}

export interface ScheduleInterviewRequest {
    interviewDate: string
    interviewType: 'ONLINE' | 'IN_PERSON'
    meetingLink: string | null
    interviewLocation: string | null
    interviewInstructions: string | null
}

// Schedule an online or in-person interview for a shortlisted candidate
export async function scheduleRecruiterInterview(
    applicationId: number,
    request: ScheduleInterviewRequest,
): Promise<RecruiterApplication> {
    const token = getRecruiterToken()

    const response = await fetch(
        `/api/recruiter/jobs/applications/${applicationId}/interview`,
        {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(request),
        },
    )

    if (!response.ok) {
        throw new Error(
            (await response.text()) || 'Failed to schedule interview.',
        )
    }

    return response.json() as Promise<RecruiterApplication>
}

// Download a candidate's uploaded CV as a recruiter
export async function downloadRecruiterCandidateCv(
    applicationId: number,
): Promise<Blob> {
    const token = sessionStorage.getItem('workerfind_token')

    if (!token) {
        throw new Error('Please log in to download candidate CVs.')
    }

    const response = await fetch(
        `/api/recruiter/jobs/applications/${applicationId}/cv`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    )

    if (!response.ok) {
        throw new Error(`CV download failed (${response.status}).`)
    }

    return response.blob()
}

export interface CvAnalysisResult {
    extractedText: string
    detectedSkills: string[]
}

// Run CV text extraction and skill analysis for the logged-in candidate
export async function analyzeCandidateCv(): Promise<CvAnalysisResult> {
    const token = sessionStorage.getItem('workerfind_token')

    const response = await fetch(
        'http://localhost:8080/api/candidate/cv-analyzer/analyze',
        {
            method: 'GET',
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        },
    )

    if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(
            errorData?.error ||
            errorData?.message ||
            'Unable to analyze your CV. Make sure you have uploaded a text-based PDF.',
        )
    }

    return response.json()
}