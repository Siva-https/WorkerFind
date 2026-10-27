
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
}

const API_BASE_URL = '/api'

export async function getJobs(): Promise<Job[]> {
    const response = await fetch(`${API_BASE_URL}/jobs`)

    if (!response.ok) {
        throw new Error(`Failed to load jobs (${response.status})`)
    }

    return response.json() as Promise<Job[]>
}
