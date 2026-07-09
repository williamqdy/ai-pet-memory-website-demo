import { apiRequest } from './httpClient'
import type { Pet, PetSex, PetStatus, PetType } from '../types'
import type {
  ApiResponse,
  BackendPet,
  BackendPetStatus,
  CreatePetInput,
  UpdatePetInput,
} from '../types/api'

export const frontendStatusToBackendStatus = (
  status: PetStatus | BackendPetStatus | string,
): BackendPetStatus => (status === 'memorial' ? 'memorial' : 'living')

export const backendStatusToFrontendStatus = (
  status: BackendPetStatus,
): PetStatus => (status === 'memorial' ? 'memorial' : 'active')

const normalizePetType = (species: string): PetType => {
  const normalizedSpecies = species.trim().toLowerCase()

  if (normalizedSpecies === 'dog' || normalizedSpecies.includes('狗')) {
    return 'dog'
  }

  return 'cat'
}

const normalizePetSex = (gender?: string | null): PetSex =>
  gender === 'male' ? 'male' : 'female'

const toDateInputValue = (date?: string | null) => {
  if (!date) {
    return ''
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date.slice(0, 10)
  }

  return parsedDate.toISOString().slice(0, 10)
}

export const backendPetToFrontendPet = (pet: BackendPet): Pet => {
  const petType = normalizePetType(pet.species)
  const petStatus = backendStatusToFrontendStatus(pet.status)

  return {
    id: pet.id,
    name: pet.name,
    type: petType,
    breed: pet.breed || '',
    sex: normalizePetSex(pet.gender),
    neuteredStatus: 'not_neutered',
    avatar: pet.avatarUrl || '',
    status: petStatus,
    birthday: toDateInputValue(pet.birthday),
    arrivalDate: toDateInputValue(pet.arrivalDate),
    memorialDate: toDateInputValue(pet.memorialDate),
  }
}

export const createPet = (input: CreatePetInput) =>
  apiRequest<ApiResponse<{ pet: BackendPet }>>('/pets', {
    body: input,
    method: 'POST',
  })

export const listPets = () =>
  apiRequest<ApiResponse<{ pets: BackendPet[] }>>('/pets')

export const getPet = (id: string) =>
  apiRequest<ApiResponse<{ pet: BackendPet }>>(`/pets/${id}`)

export const updatePet = (id: string, input: UpdatePetInput) =>
  apiRequest<ApiResponse<{ pet: BackendPet }>>(`/pets/${id}`, {
    body: input,
    method: 'PATCH',
  })

export const deletePet = (id: string) =>
  apiRequest<ApiResponse<{ id: string }>>(`/pets/${id}`, {
    method: 'DELETE',
  })
