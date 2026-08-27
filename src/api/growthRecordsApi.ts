import type { GrowthRecord } from '../types'
import type {
  ApiResponse,
  BackendGrowthRecord,
  CreateGrowthRecordInput,
  HandleGrowthRecordExampleInput,
  UpdateGrowthRecordInput,
} from '../types/api'
import { apiRequest } from './httpClient'
import { backendStatusToFrontendStatus } from './petApi'

const toDateInputValue = (date?: string | null) => date?.slice(0, 10) || ''
const isProjectRecordType = (type: string) =>
  type.includes('疫苗') || type === '驱虫'

export const backendGrowthRecordToFrontend = (
  record: BackendGrowthRecord,
): GrowthRecord => ({
  id: record.id,
  petId: record.petId,
  clientRequestId: record.clientRequestId || undefined,
  templateKey: record.templateKey || undefined,
  category: record.type,
  title: record.title,
  description:
    record.description || (isProjectRecordType(record.type) ? '' : record.title),
  recordDate: toDateInputValue(record.recordDate),
  nextReminder: toDateInputValue(record.nextReminder) || undefined,
  location: record.location || undefined,
  note: record.note || undefined,
  completed: record.completed,
  status: backendStatusToFrontendStatus(record.status),
})

export const listGrowthRecords = (petId: string) =>
  apiRequest<ApiResponse<{ records: BackendGrowthRecord[] }>>(
    `/growth-records?petId=${encodeURIComponent(petId)}`,
  )

export const getGrowthRecord = (id: string) =>
  apiRequest<ApiResponse<{ record: BackendGrowthRecord }>>(
    `/growth-records/${id}`,
  )

export const listHandledGrowthRecordExampleTemplateKeys = (petId: string) =>
  apiRequest<ApiResponse<{ handledTemplateKeys: string[] }>>(
    `/growth-records/example-states?petId=${encodeURIComponent(petId)}`,
  )

export const handleGrowthRecordExample = (
  input: HandleGrowthRecordExampleInput,
) =>
  apiRequest<ApiResponse<{ handledTemplateKeys: string[] }>>(
    '/growth-records/example-states',
    { body: input, method: 'POST' },
  )

export const createGrowthRecord = (input: CreateGrowthRecordInput) =>
  apiRequest<ApiResponse<{ record: BackendGrowthRecord }>>('/growth-records', {
    body: input,
    method: 'POST',
  })

export const updateGrowthRecord = (
  id: string,
  input: UpdateGrowthRecordInput,
) =>
  apiRequest<ApiResponse<{ record: BackendGrowthRecord }>>(
    `/growth-records/${id}`,
    { body: input, method: 'PATCH' },
  )

export const deleteGrowthRecord = (id: string) =>
  apiRequest<ApiResponse<{ id: string }>>(`/growth-records/${id}`, {
    method: 'DELETE',
  })
