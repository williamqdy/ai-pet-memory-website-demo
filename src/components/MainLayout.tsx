import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import {
  ApiError,
  clearAccessToken,
  clearCurrentPetId,
  getAccessToken,
  getCurrentPetId,
  setCurrentPetId,
} from '../api/httpClient'
import {
  backendPetToFrontendPet,
  frontendStatusToBackendStatus,
  listPets,
  updatePet,
} from '../api/petApi'
import { uploadImage } from '../api/uploadApi'
import type { Pet, PetStatus } from '../types'
import { navigateTo } from '../utils/navigation'

type MainLayoutProps = {
  children: ReactNode
  currentPath: string
}

type MainTheme = {
  background: string
  header: string
  inactiveNav: string
  mutedText: string
  primary: string
  primaryBg: string
  softBg: string
  switchThumb: string
}

type MainPetContextValue = {
  ageText: string
  isPetLoading: boolean
  pet: Pet
  petError: string
  status: PetStatus
  theme: MainTheme
}

const mainThemes: Record<PetStatus, MainTheme> = {
  active: {
    background: 'bg-[#fff3df]',
    header:
      'from-[#ffd89a] via-[#ffe8b9] to-[#fff6df] text-stone-900',
    inactiveNav: 'text-[#9A6B45] hover:text-orange-500',
    mutedText: 'text-orange-700/70',
    primary: 'text-orange-500',
    primaryBg: 'bg-orange-500',
    softBg: 'bg-orange-50',
    switchThumb: 'bg-orange-500 shadow-[0_10px_22px_rgba(234,88,12,0.22)]',
  },
  memorial: {
    background: 'bg-[#f5efff]',
    header:
      'from-[#e7dcff] via-[#f4edff] to-[#fff9ff] text-stone-900',
    inactiveNav: 'text-[#83739E] hover:text-purple-500',
    mutedText: 'text-purple-700/70',
    primary: 'text-purple-500',
    primaryBg: 'bg-purple-500',
    softBg: 'bg-purple-50',
    switchThumb: 'bg-purple-500 shadow-[0_10px_22px_rgba(126,34,206,0.22)]',
  },
}

const MainPetContext = createContext<MainPetContextValue | null>(null)

const mainHeaderBackgrounds: Record<PetStatus, string> = {
  active: '/images/auth/home-page/background-up-active-.webp',
  memorial: '/images/auth/home-page/background-up-memorial.webp',
}

const mainContentBackgrounds: Record<PetStatus, string> = {
  active: '/images/auth/home-page/background-active.webp',
  memorial: '/images/auth/home-page/background-memorial.webp',
}

const mainHeaderImageStyles: Record<
  PetStatus,
  { transform: string; width?: string }
> = {
  active: {
    transform: 'translateX(-50%) translateY(15%) scale(1.08)',
  },
  memorial: {
    transform: 'translateX(-50%) translateY(24%)',
    width: '108%',
  },
}

const avatarImageTypes = new Set([
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])
const avatarMaxSizeBytes = 10 * 1024 * 1024

let pendingPetListRequest: ReturnType<typeof listPets> | null = null

const listPetsWithRequestDedupe = () => {
  if (!pendingPetListRequest) {
    pendingPetListRequest = listPets().finally(() => {
      pendingPetListRequest = null
    })
  }

  return pendingPetListRequest
}

const mainNavItems = [
  { path: '/home', label: '首页', icon: '⌂' },
  { path: '/timeline', label: '时间线', icon: '◌' },
  { path: '/album', label: '相册', icon: '▧' },
  { path: '/growth-records', label: '成长记录', icon: '✚' },
]

const getAgeText = (birthday?: string) => {
  if (!birthday) {
    return '2岁1个月'
  }

  const birthDate = new Date(birthday)

  if (Number.isNaN(birthDate.getTime())) {
    return '2岁1个月'
  }

  const today = new Date()
  let years = today.getFullYear() - birthDate.getFullYear()
  let months = today.getMonth() - birthDate.getMonth()

  if (today.getDate() < birthDate.getDate()) {
    months -= 1
  }

  if (months < 0) {
    years -= 1
    months += 12
  }

  if (years <= 0) {
    return `${Math.max(months, 1)}个月`
  }

  return `${years}岁${months}个月`
}

export const useMainPetLayout = () => {
  const context = useContext(MainPetContext)

  if (!context) {
    throw new Error('useMainPetLayout must be used inside MainLayout')
  }

  return context
}

const MainLayoutSkeleton = ({ petError }: { petError: string }) => (
  <div
    aria-busy={!petError}
    aria-live={petError ? 'polite' : undefined}
    className="h-full w-full overflow-hidden"
  >
    <span className="sr-only">
      {petError || '正在加载宠物信息'}
    </span>
    <header className="flex h-[calc(30%-30px)] min-h-[158px] w-full bg-[#f5efe6] px-8 py-6">
      <div className="flex h-full flex-1 items-center gap-4">
        <span className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-stone-200/80" />
        <div>
          <span className="block h-8 w-28 animate-pulse rounded-xl bg-stone-200/80" />
          <div className="mt-3 flex gap-2">
            <span className="h-6 w-16 animate-pulse rounded-full bg-stone-200/70" />
            <span className="h-6 w-20 animate-pulse rounded-full bg-stone-200/70" />
            <span className="h-6 w-16 animate-pulse rounded-full bg-stone-200/70" />
          </div>
        </div>
      </div>

      <div className="flex h-full flex-col items-end justify-between">
        <div className="flex gap-2">
          <span className="h-9 w-16 animate-pulse rounded-full bg-stone-200/70" />
          <span className="h-9 w-16 animate-pulse rounded-full bg-stone-200/70" />
        </div>
        <div className="grid w-[236px] grid-cols-2 rounded-full border border-stone-200/80 bg-white/70 p-1">
          <span className="h-10 animate-pulse rounded-full bg-stone-200/80" />
          <span className="h-10 animate-pulse rounded-full bg-stone-100/90" />
        </div>
      </div>
    </header>

    <nav
      aria-hidden="true"
      className="grid h-12 grid-cols-4 items-center border-b border-stone-100 bg-white/82 px-8"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <span
          className="mx-auto h-4 w-14 animate-pulse rounded-full bg-stone-200/70"
          key={index}
        />
      ))}
    </nav>

    <section className="relative h-[calc(70%-17px)] overflow-hidden bg-[#faf7f1] px-8 py-7">
      <div className="h-full rounded-[30px] border border-white/80 bg-white/52 p-6">
        {petError ? (
          <p className="text-sm font-black text-stone-600">{petError}</p>
        ) : (
          <div className="space-y-4">
            <span className="block h-7 w-44 animate-pulse rounded-xl bg-stone-200/70" />
            <span className="block h-4 w-72 animate-pulse rounded-full bg-stone-200/60" />
            <div className="mt-7 grid grid-cols-3 gap-4">
              {Array.from({ length: 3 }, (_, index) => (
                <span
                  className="block h-32 animate-pulse rounded-[24px] bg-stone-200/60"
                  key={index}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  </div>
)

const MainLayout = ({ children, currentPath }: MainLayoutProps) => {
  const [pet, setPet] = useState<Pet | null>(null)
  const [isPetLoading, setIsPetLoading] = useState(true)
  const [petError, setPetError] = useState('')
  const [isStatusUpdating, setIsStatusUpdating] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [isAvatarProcessing, setIsAvatarProcessing] = useState(false)
  const [avatarLoadError, setAvatarLoadError] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const status = pet?.status ?? 'active'
  const theme = mainThemes[status]
  const ageText = useMemo(() => getAgeText(pet?.birthday), [pet?.birthday])
  const avatarFallback =
    status === 'active'
      ? '/images/auth/create-pet-page/active_upload_avatar_icon.png'
      : '/images/auth/create-pet-page/memorial_upload_avatar_icon.png'
  const hasAvatar = Boolean(pet?.avatar) && !avatarLoadError
  const avatarSrc = hasAvatar ? pet?.avatar || avatarFallback : avatarFallback
  const avatarButtonClass =
    status === 'active'
      ? 'bg-gradient-to-r from-orange-600 to-orange-500 shadow-[0_18px_34px_rgba(234,88,12,0.26)] hover:from-orange-500 hover:to-orange-400'
      : 'bg-gradient-to-r from-purple-600 to-purple-500 shadow-[0_18px_34px_rgba(126,34,206,0.24)] hover:from-purple-500 hover:to-purple-400'

  const handleStatusChange = async (nextStatus: PetStatus) => {
    if (!pet || nextStatus === status || isStatusUpdating || isPetLoading) {
      return
    }

    setIsStatusUpdating(true)
    setStatusError('')

    try {
      const response = await updatePet(pet.id, {
        status: frontendStatusToBackendStatus(nextStatus),
      })
      const updatedPet = backendPetToFrontendPet(response.data.pet)

      setPet(updatedPet)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAccessToken()
        clearCurrentPetId()
        navigateTo('/login')
        return
      }

      setStatusError('状态更新失败，请稍后重试')
    } finally {
      setIsStatusUpdating(false)
    }
  }

  const closeAvatarModal = () => {
    setIsAvatarModalOpen(false)
    setAvatarError('')
  }

  const handleAvatarFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    if (!avatarImageTypes.has(file.type)) {
      setAvatarError('请选择 JPG、PNG、WEBP 或 GIF 格式的图片')
      return
    }

    if (file.size > avatarMaxSizeBytes) {
      setAvatarError('头像图片不能超过 10MB')
      return
    }

    setAvatarError('')
    setIsAvatarProcessing(true)

    if (!pet) {
      return
    }

    const previousPet = pet
    const previewUrl = URL.createObjectURL(file)

    setPet({
      ...previousPet,
      avatar: previewUrl,
    })
    setAvatarLoadError(false)

    let uploadedAvatarUrl = ''

    try {
      const uploadResponse = await uploadImage(file, previousPet.id)
      uploadedAvatarUrl = uploadResponse.data.file.url
      const updateResponse = await updatePet(previousPet.id, {
        avatarUrl: uploadedAvatarUrl,
      })
      const updatedPet = backendPetToFrontendPet(updateResponse.data.pet)

      setPet(updatedPet)
    } catch {
      setPet(previousPet)
      setAvatarLoadError(false)
      setAvatarError(
        uploadedAvatarUrl
          ? '头像更新失败，请稍后再试'
          : '头像上传失败，请稍后再试',
      )
    } finally {
      URL.revokeObjectURL(previewUrl)
      setIsAvatarProcessing(false)
    }
  }

  useEffect(() => {
    ;[
      ...Object.values(mainHeaderBackgrounds),
      ...Object.values(mainContentBackgrounds),
    ].forEach((src) => {
      const image = new Image()
      image.src = src
    })
  }, [])

  useEffect(() => {
    let isCancelled = false

    const loadCurrentPet = async () => {
      const token = getAccessToken()

      if (!token) {
        clearCurrentPetId()
        navigateTo('/login')
        return
      }

      setIsPetLoading(true)
      setPetError('')

      try {
        const response = await listPetsWithRequestDedupe()

        if (isCancelled) {
          return
        }

        const pets = response.data.pets

        if (pets.length === 0) {
          clearCurrentPetId()
          navigateTo('/create-pet')
          return
        }

        const savedPetId = getCurrentPetId()
        const currentPet =
          pets.find((item) => item.id === savedPetId) ?? pets[0]
        const nextPet = backendPetToFrontendPet(currentPet)

        setCurrentPetId(currentPet.id)
        setPet(nextPet)
      } catch (error) {
        if (isCancelled) {
          return
        }

        if (error instanceof ApiError && error.status === 401) {
          clearAccessToken()
          clearCurrentPetId()
          navigateTo('/login')
          return
        }

        setPetError('无法读取宠物信息，请稍后重试')
      } finally {
        if (!isCancelled) {
          setIsPetLoading(false)
        }
      }
    }

    void loadCurrentPet()

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    setAvatarLoadError(false)
  }, [pet?.avatar, status])

  useEffect(() => {
    closeAvatarModal()
  }, [currentPath, status])

  useEffect(() => {
    if (!isAvatarModalOpen) {
      return undefined
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAvatarModal()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isAvatarModalOpen])

  const contextValue = useMemo<MainPetContextValue | null>(
    () =>
      pet
        ? {
            ageText,
            isPetLoading,
            pet,
            petError,
            status,
            theme,
          }
        : null,
    [ageText, isPetLoading, pet, petError, status, theme],
  )
  const activeNavIndex = Math.max(
    0,
    mainNavItems.findIndex((item) => item.path === currentPath),
  )

  return (
    <MainPetContext.Provider value={contextValue}>
      <style>
        {`
          @keyframes mainPetPageIn {
            from {
              opacity: 0;
              transform: translateY(6px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes mainAvatarOverlayIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes mainAvatarModalIn {
            from {
              opacity: 0;
              transform: translate(-50%, -48%) scale(0.96);
            }
            to {
              opacity: 1;
              transform: translate(-50%, -50%) scale(1);
            }
          }
        `}
      </style>
      <main
        className={`flex min-h-screen items-center justify-center overflow-hidden p-4 text-stone-800 transition-colors duration-300 ${
          isPetLoading || petError || !pet ? 'bg-[#f7f4ef]' : theme.background
        }`}
      >
        <div className="h-[95vh] w-[80vw] min-w-[min(980px,calc(100vw-32px))] max-w-[1440px] overflow-hidden rounded-[34px] bg-white/82 shadow-[0_28px_80px_rgba(116,72,28,0.18)]">
          {isPetLoading || petError || !pet ? (
            <MainLayoutSkeleton petError={petError} />
          ) : (
            <>
          <header
            className="relative h-[calc(30%-30px)] min-h-[158px] w-full overflow-hidden text-stone-900 [font-size:0] [line-height:0]"
          >
            {(['active', 'memorial'] as const).map((backgroundStatus) => (
              <img
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-px left-1/2 z-0 block h-auto min-h-[calc(100%+2px)] w-full min-w-full max-w-none transition-opacity duration-300 ease-out ${
                  status === backgroundStatus ? 'opacity-100' : 'opacity-0'
                }`}
                decoding="async"
                key={backgroundStatus}
                loading="eager"
                src={mainHeaderBackgrounds[backgroundStatus]}
                style={{
                  ...mainHeaderImageStyles[backgroundStatus],
                  transformOrigin: 'bottom center',
                }}
              />
            ))}

            <div className="relative z-10 flex h-full w-full px-8 py-6">
              <div className="flex h-full flex-1 items-center gap-4">
                <button
                  aria-label="查看并切换宠物头像"
                  className="flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-white/75 bg-white/70 shadow-[0_14px_34px_rgba(116,72,28,0.16)] transition duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-white/86 hover:shadow-[0_18px_42px_rgba(116,72,28,0.22)] active:scale-[0.97]"
                  onClick={() => {
                    setAvatarError('')
                    setIsAvatarModalOpen(true)
                  }}
                  type="button"
                >
                  <img
                    alt={pet.name || '奶糖'}
                    className={`h-full w-full ${
                      hasAvatar ? 'object-cover' : 'object-contain p-5'
                    }`}
                    onError={() => setAvatarLoadError(true)}
                    src={avatarSrc}
                  />
                </button>

                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-black text-stone-900">
                      {pet.name || '奶糖'}
                    </h1>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-black text-white ${theme.primaryBg}`}
                    >
                      {pet.sex === 'male' ? '♂' : '♀'}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-black text-stone-700">
                      {pet.breed || '布偶猫'}
                    </span>
                    <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-black text-stone-700">
                      {ageText}
                    </span>
                    <span className={`rounded-full bg-white/70 px-3 py-1 text-xs font-black ${theme.primary}`}>
                      {status === 'active' ? '陪伴中' : '纪念中'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex h-full flex-col items-end justify-between">
                <div className="flex gap-2 text-sm font-black text-stone-600">
                  <button
                    className="rounded-full bg-white/60 px-4 py-2 shadow-sm transition hover:bg-white"
                    type="button"
                  >
                    通知
                  </button>
                  <button
                    className="rounded-full bg-white/60 px-4 py-2 shadow-sm transition hover:bg-white"
                    type="button"
                  >
                    我的
                  </button>
                </div>

                <div className="relative">
                  <div
                    aria-busy={isStatusUpdating}
                    className="grid w-[236px] grid-cols-2 rounded-full border border-white/70 bg-white/70 p-1 shadow-[0_14px_34px_rgba(87,66,40,0.12)] backdrop-blur"
                  >
                    <span
                      className={`absolute bottom-1 left-1 top-1 w-[calc(50%_-_4px)] rounded-full transition-transform duration-300 ease-out ${
                        theme.switchThumb
                      } ${
                        status === 'memorial'
                          ? 'translate-x-full'
                          : 'translate-x-0'
                      }`}
                    />
                    {[
                      { label: '陪伴中', value: 'active' as const },
                      { label: '纪念中', value: 'memorial' as const },
                    ].map((item) => (
                      <button
                        className={`relative z-10 h-10 rounded-full text-sm font-black transition-colors duration-300 disabled:cursor-wait disabled:opacity-70 ${
                          status === item.value
                            ? 'text-white'
                            : `${theme.primary} opacity-70 hover:opacity-100`
                        }`}
                        disabled={isStatusUpdating || isPetLoading}
                        key={item.value}
                        onClick={() => void handleStatusChange(item.value)}
                        type="button"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <p
                    aria-live="polite"
                    className="absolute right-0 top-full mt-1 min-h-[16px] text-right text-xs font-bold text-rose-500"
                  >
                    {statusError}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <nav
            className="relative -mt-px grid h-12 grid-cols-4 items-center border-b border-t-0 border-stone-100 bg-white/82 px-8 pt-0"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 z-0 transition-transform duration-300 ease-out"
              style={{
                left: '32px',
                transform: `translateX(${activeNavIndex * 100}%)`,
                width: 'calc((100% - 64px) / 4)',
              }}
            >
              <span
                className={`mx-auto block h-[3px] w-14 rounded-full shadow-sm transition-colors duration-200 ${theme.primaryBg}`}
              />
            </span>
            {mainNavItems.map((item) => {
              const isActive = item.path === currentPath

              return (
                <a
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative z-10 flex h-8 items-center justify-center gap-1.5 px-4 text-[13px] transition-colors duration-200 ${
                    isActive
                      ? `${theme.primary} font-black`
                      : `${theme.inactiveNav} font-extrabold`
                  }`}
                  href={item.path}
                  key={item.path}
                >
                  <span className="text-sm transition-colors duration-200">
                    {item.icon}
                  </span>
                  {item.label}
                </a>
              )
            })}
          </nav>

          <section className="relative h-[calc(70%-17px)] overflow-hidden bg-[#fffaf3]">
            {(['active', 'memorial'] as const).map((backgroundStatus) => (
              <img
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-500 ease-out will-change-[opacity] [backface-visibility:hidden] ${
                  status === backgroundStatus ? 'opacity-100' : 'opacity-0'
                }`}
                decoding="async"
                key={backgroundStatus}
                loading="eager"
                src={mainContentBackgrounds[backgroundStatus]}
              />
            ))}
            <div
              className="relative z-10 h-full"
              key={currentPath}
              style={{
                animation:
                  'mainPetPageIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
              }}
            >
              {children}
            </div>
          </section>
            </>
          )}
        </div>
      </main>
      <input
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleAvatarFileChange}
        ref={avatarInputRef}
        type="file"
      />
      {isAvatarModalOpen && pet
        ? createPortal(
            <div className="fixed inset-0 z-[100]" onClick={closeAvatarModal}>
              <div
                className="absolute inset-0 bg-black/38"
                style={{
                  animation: 'mainAvatarOverlayIn 220ms ease-out both',
                }}
              />
              <section
                className="fixed left-1/2 top-1/2 z-[101] flex max-h-[calc(100vh-48px)] w-[min(560px,calc(100vw-44px))] flex-col overflow-hidden rounded-[30px] border border-white/80 bg-white/95 p-5 shadow-[0_28px_80px_rgba(47,28,8,0.24)] backdrop-blur"
                onClick={(event) => event.stopPropagation()}
                style={{
                  animation:
                    'mainAvatarModalIn 260ms cubic-bezier(0.22, 1, 0.36, 1) both',
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className={`text-xs font-black ${theme.primary}`}>
                      {status === 'active' ? 'Active Avatar' : 'Memory Avatar'}
                    </p>
                    <h3 className="mt-1 truncate text-2xl font-black text-stone-900">
                      {pet.name || '奶糖'}的头像
                    </h3>
                  </div>
                  <button
                    aria-label="关闭头像查看窗口"
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/80 text-lg font-black text-stone-500 shadow-sm transition duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:shadow-md active:scale-95 ${
                      status === 'active'
                        ? 'hover:bg-orange-50 hover:text-orange-600'
                        : 'hover:bg-purple-50 hover:text-purple-600'
                    }`}
                    onClick={closeAvatarModal}
                    type="button"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-5 flex h-[280px] w-full items-center justify-center rounded-[24px] bg-stone-50/80 shadow-inner">
                  <img
                    alt={pet.name || '宠物头像'}
                    className={`h-56 w-56 rounded-full border-4 border-white bg-white/70 shadow-[0_18px_44px_rgba(87,66,40,0.16)] ${
                      hasAvatar ? 'object-cover' : 'object-contain p-10'
                    }`}
                    onError={() => setAvatarLoadError(true)}
                    src={avatarSrc}
                  />
                </div>

                <div className="mt-5 flex flex-col items-center">
                  <button
                    className={`h-11 min-w-[160px] rounded-full bg-gradient-to-r px-8 text-sm font-black text-white transition duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] ${avatarButtonClass}`}
                    disabled={isAvatarProcessing}
                    onClick={() => avatarInputRef.current?.click()}
                    type="button"
                  >
                    {isAvatarProcessing ? '处理中...' : '切换头像'}
                  </button>
                  <p
                    aria-live="polite"
                    className={`mt-3 min-h-[18px] text-center text-xs font-black ${
                      avatarError ? 'text-rose-400' : 'text-stone-400'
                    }`}
                  >
                    {avatarError || '支持 JPG、PNG、WEBP，单张不超过 10MB'}
                  </p>
                </div>
              </section>
            </div>,
            document.body,
          )
        : null}
    </MainPetContext.Provider>
  )
}

export default MainLayout
