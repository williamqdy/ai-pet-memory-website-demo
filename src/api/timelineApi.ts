import type { TimelineEvent } from '../types'
import type {
  ApiResponse,
  BackendTimelineEvent,
  CreateTimelineEventInput,
  UpdateTimelineEventInput,
} from '../types/api'
import { apiRequest } from './httpClient'
import { backendStatusToFrontendStatus } from './petApi'

const toDateInputValue = (date: string) => date.slice(0, 10)

export const backendTimelineEventToFrontend = (
  event: BackendTimelineEvent,
): TimelineEvent => ({
  id: event.id,
  petId: event.petId,
  title: event.title,
  date: toDateInputValue(event.date),
  note: event.note || undefined,
  status: backendStatusToFrontendStatus(event.status),
  image: event.imageUrl,
})

export const listTimelineEvents = (petId: string) =>
  apiRequest<ApiResponse<{ events: BackendTimelineEvent[] }>>(
    `/pets/${petId}/timeline-events`,
  )

export const seedDemoTimelineEvents = (petId: string) =>
  apiRequest<ApiResponse<{ events: BackendTimelineEvent[] }>>(
    `/pets/${petId}/timeline-events/seed-demo`,
    { method: 'POST' },
  )

export const createTimelineEvent = (
  petId: string,
  input: CreateTimelineEventInput,
) =>
  apiRequest<ApiResponse<{ event: BackendTimelineEvent }>>(
    `/pets/${petId}/timeline-events`,
    { body: input, method: 'POST' },
  )

export const updateTimelineEvent = (
  petId: string,
  eventId: string,
  input: UpdateTimelineEventInput,
) =>
  apiRequest<ApiResponse<{ event: BackendTimelineEvent }>>(
    `/pets/${petId}/timeline-events/${eventId}`,
    { body: input, method: 'PATCH' },
  )

export const deleteTimelineEvent = (petId: string, eventId: string) =>
  apiRequest<ApiResponse<{ id: string }>>(
    `/pets/${petId}/timeline-events/${eventId}`,
    { method: 'DELETE' },
  )
