import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref, RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  backendAlbumPhotoToFrontend,
  listAlbumPhotos,
  type FrontendAlbumPhoto,
} from '../api/albumApi'
import {
  ApiError,
  clearAccessToken,
  clearCurrentPetId,
} from '../api/httpClient'
import { useMainPetLayout } from '../components/MainLayout'
import {
  albumExamplePhotos,
  type AlbumExamplePhoto,
} from '../data/albumExamples'
import type { Pet, PetType } from '../types'
import { navigateTo } from '../utils/navigation'

const activeMoodOptions = ['开心', '安静', '兴奋', '撒娇', '疲惫', '有点emo']
const memorialMoodOptions = ['安详', '想念', '温柔', '平静', '守护', '怀念']
const catDietTags = ['猫粮', '主粮罐', '零食罐', '冻干', '猫草', '小鱼干', '鸡胸肉']
const dogDietTags = [
  '狗粮',
  '主食罐',
  '鸡胸肉',
  '牛肉',
  '鸡蛋黄',
  '南瓜',
  '红薯',
  '羊奶粉',
  '磨牙零食',
]

type HomePopover = 'mood' | 'diet' | 'activity' | null

type HomeMemoryDetail = {
  date: string
  description: string
  id: string
  image: string
  title: string
}

type HomeAlbumMemorySnapshot = {
  latestMemory: HomeMemoryDetail
  memorialMemory: HomeMemoryDetail
  petId: string
}

type DietRecord = {
  customFood: string
  note: string
  tags: string[]
}

type DietSpecies = PetType

type ActivityRecord = {
  activityText: string
  duration: string
}

const normalizeSpeciesValue = (value: unknown): DietSpecies | null => {
  if (typeof value !== 'string') {
    return null
  }

  const normalizedValue = value.trim().toLowerCase()

  if (normalizedValue === 'dog' || normalizedValue.includes('狗')) {
    return 'dog'
  }

  if (
    normalizedValue === 'cat' ||
    normalizedValue.includes('猫') ||
    normalizedValue.includes('貓')
  ) {
    return 'cat'
  }

  return null
}

const getPetDietSpecies = (pet: Pet): DietSpecies =>
  normalizeSpeciesValue((pet as Record<string, unknown>).species) ??
  normalizeSpeciesValue((pet as Record<string, unknown>).petType) ??
  normalizeSpeciesValue((pet as Record<string, unknown>).type) ??
  'cat'

const getDietOptions = (species: DietSpecies) =>
  species === 'dog' ? dogDietTags : catDietTags

const getDefaultDietRecord = (species: DietSpecies): DietRecord => ({
  customFood: '',
  note: '',
  tags: [species === 'dog' ? '狗粮' : '猫粮'],
})

const speciesMismatchedDietTags: Record<DietSpecies, Set<string>> = {
  cat: new Set(['狗粮', '磨牙零食']),
  dog: new Set(['猫粮', '主粮罐', '零食罐', '猫草', '小鱼干']),
}

const sanitizeDietRecord = (
  record: Partial<DietRecord>,
  species: DietSpecies,
  useDefaultWhenEmpty = true,
): DietRecord => {
  const defaultRecord = getDefaultDietRecord(species)
  const disallowedTags = speciesMismatchedDietTags[species]
  const tags = Array.isArray(record.tags)
    ? record.tags.filter(
        (tag): tag is string =>
          typeof tag === 'string' &&
          tag.trim().length > 0 &&
          !disallowedTags.has(tag),
      )
    : defaultRecord.tags
  const customFood =
    typeof record.customFood === 'string' ? record.customFood : ''
  const note = typeof record.note === 'string' ? record.note : ''

  if (
    useDefaultWhenEmpty &&
    tags.length === 0 &&
    customFood.trim().length === 0
  ) {
    return defaultRecord
  }

  return {
    customFood,
    note,
    tags,
  }
}

const defaultActivityRecord: ActivityRecord = {
  activityText: '散步',
  duration: '30',
}

const getDietItems = (record: DietRecord) => {
  const customFood = record.customFood.trim()
  return [customFood, ...record.tags].filter(Boolean)
}

const getDietPreview = (record: DietRecord) => {
  const items = getDietItems(record)
  const sortedItems = [...items].sort((first, second) => {
    const firstIsCompact = first.length <= 4 ? 0 : 1
    const secondIsCompact = second.length <= 4 ? 0 : 1

    if (firstIsCompact !== secondIsCompact) {
      return firstIsCompact - secondIsCompact
    }

    return first.length - second.length
  })
  const visibleItems: string[] = []
  let widthScore = 0
  const maxWidthScore = 7

  for (const item of sortedItems) {
    const score = Math.min(item.length, 4) + 1

    if (
      item.length > 6 ||
      visibleItems.length >= 2 ||
      widthScore + score > maxWidthScore
    ) {
      continue
    }

    visibleItems.push(item)
    widthScore += score
  }

  return {
    count: items.length,
    remainingCount: Math.max(items.length - visibleItems.length, 0),
    visibleItems,
  }
}

const formatActivitySummary = (record: ActivityRecord) => {
  const activity = record.activityText.trim() || defaultActivityRecord.activityText
  const duration = record.duration.trim()
  return duration ? `${activity} ${duration} 分钟` : activity
}

const getPetBirthday = (pet: Pet) =>
  pet.birthday ||
  (pet as Pet & {
    birthDate?: string
  }).birthDate ||
  ''

const parseDateParts = (date: string) => {
  const normalizedDate = date.replaceAll('.', '-').replaceAll('/', '-')
  const [year, month, day] = normalizedDate.split('-').map(Number)

  if (!year || !month || !day) {
    return null
  }

  const parsedDate = new Date(year, month - 1, day)

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null
  }

  return { day, month, year }
}

const formatBirthdayDisplay = (birthday: string) => {
  const dateParts = parseDateParts(birthday)

  if (!dateParts) {
    return '未设置生日'
  }

  return `${dateParts.year}.${String(dateParts.month).padStart(2, '0')}.${String(
    dateParts.day,
  ).padStart(2, '0')}`
}

const getDaysUntilBirthday = (birthday: string) => {
  const dateParts = parseDateParts(birthday)

  if (!dateParts) {
    return null
  }

  const today = new Date()
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  )
  let nextBirthday = new Date(
    today.getFullYear(),
    dateParts.month - 1,
    dateParts.day,
  )

  if (nextBirthday.getTime() < todayStart.getTime()) {
    nextBirthday = new Date(
      today.getFullYear() + 1,
      dateParts.month - 1,
      dateParts.day,
    )
  }

  return Math.round(
    (nextBirthday.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000),
  )
}

const formatHomeMemoryDate = (date: string) =>
  date ? date.replaceAll('-', '.') : '暂无日期'

const toHomeMemoryDetail = (
  photo: FrontendAlbumPhoto | AlbumExamplePhoto,
): HomeMemoryDetail => {
  const note = 'note' in photo ? photo.note?.trim() || '' : ''
  const title = 'title' in photo ? photo.title : note || '未添加简介'

  return {
    date: formatHomeMemoryDate(photo.date),
    description: note || ('title' in photo ? photo.title : '未添加描述'),
    id: photo.id,
    image: photo.image.trim(),
    title,
  }
}

const homeAlbumLoadRequests = new Map<
  string,
  Promise<FrontendAlbumPhoto[]>
>()

const loadHomeAlbumPhotos = (petId: string) => {
  const pending = homeAlbumLoadRequests.get(petId)
  if (pending) return pending

  const request = listAlbumPhotos(petId)
    .then((response) =>
      response.data.photos.map((photo) => backendAlbumPhotoToFrontend(photo)),
    )
    .finally(() => homeAlbumLoadRequests.delete(petId))

  homeAlbumLoadRequests.set(petId, request)
  return request
}

type HomeCardProps = {
  cardRef?: Ref<HTMLElement>
  children?: ReactNode
  className?: string
  contentClassName?: string
  icon?: string
  iconClassName?: string
  iconImageClassName?: string
  iconSrc?: string
  onClick?: () => void
  showArrow?: boolean
  arrowOpen?: boolean
  arrowClassName?: string
  title: string
}

const HomeCard = ({
  arrowClassName = '',
  arrowOpen = false,
  cardRef,
  children,
  className = '',
  contentClassName = '',
  icon,
  iconClassName = '',
  iconImageClassName = 'h-11 w-11',
  iconSrc,
  onClick,
  showArrow = false,
  title,
}: HomeCardProps) => (
  <article
    className={`group cursor-pointer rounded-[20px] border border-white/70 bg-white/82 px-4 py-3.5 text-left shadow-[0_14px_34px_rgba(116,72,28,0.10)] backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/90 ${className}`}
    onClick={onClick}
    ref={cardRef}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-inner ${iconClassName}`}
        >
          {iconSrc ? (
            <img
              alt=""
              aria-hidden="true"
              className={`${iconImageClassName} object-contain`}
              src={iconSrc}
            />
          ) : (
            icon
          )}
        </span>
        <h3 className="text-[15px] font-extrabold text-stone-800">{title}</h3>
      </div>

      {showArrow ? (
        <span
          aria-hidden="true"
          className={`mt-1 text-xl font-black leading-none transition duration-300 ease-out group-hover:translate-x-1 group-active:scale-95 ${arrowClassName} ${
            arrowOpen ? 'rotate-90' : ''
          }`}
        >
          ›
        </span>
      ) : null}
    </div>
    {children ? (
      <div className={`mt-2.5 ${contentClassName}`}>{children}</div>
    ) : null}
  </article>
)

const MemorialPreciousMomentsGrid = ({
  error,
  isLoading,
  photos,
}: {
  error: string
  isLoading: boolean
  photos: HomeMemoryDetail[]
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-1.5">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="h-12 animate-pulse rounded-xl border border-white/70 bg-purple-50/80 shadow-inner"
            key={index}
          />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-[102px] items-center justify-center rounded-xl border border-dashed border-purple-200 bg-purple-50/72 px-4 text-center">
        <p className="text-xs font-black leading-5 text-purple-500">
          {error}
        </p>
      </div>
    )
  }

  if (photos.length === 0) {
    return (
      <div className="flex h-[102px] items-center justify-center rounded-xl border border-dashed border-purple-200 bg-purple-50/72 px-4 text-center">
        <p className="text-xs font-black leading-5 text-purple-500">
          还没有珍贵瞬间，去相册添加照片吧
        </p>
      </div>
    )
  }

  if (photos.length === 1) {
    return (
      <img
        alt={photos[0].title}
        className="h-[102px] w-full rounded-xl border border-white/70 object-cover shadow-inner"
        src={photos[0].image}
      />
    )
  }

  return (
    <div className="grid grid-cols-2 gap-1.5">
      {photos.map((photo, index) => (
        <img
          alt={photo.title || `珍贵瞬间 ${index + 1}`}
          className="h-12 rounded-xl border border-white/70 object-cover shadow-inner"
          key={photo.id}
          src={photo.image}
        />
      ))}
    </div>
  )
}

const MemorialMoodVisual = () => (
  <div className="relative mx-auto flex h-[126px] w-[136px] items-center justify-center">
    <div className="absolute inset-2 rounded-full bg-gradient-to-b from-purple-100/80 to-white shadow-[inset_0_-14px_30px_rgba(139,92,246,0.12)]" />
    <div className="absolute right-4 top-5 h-7 w-7 rounded-full bg-white/80 shadow-sm" />
    <div className="absolute left-3 top-9 h-14 w-6 rotate-[-18deg] rounded-full bg-purple-200/55 blur-[1px]" />

    <div className="relative z-10 h-[86px] w-[86px] rounded-full bg-gradient-to-b from-[#fff4c8] to-[#ffe2a8] shadow-[0_14px_30px_rgba(126,34,206,0.14)]">
      <span className="absolute left-[22px] top-[36px] h-2 w-4 rounded-b-full border-b-2 border-purple-500" />
      <span className="absolute right-[22px] top-[36px] h-2 w-4 rounded-b-full border-b-2 border-purple-500" />
      <span className="absolute left-1/2 top-[54px] h-3 w-8 -translate-x-1/2 rounded-b-full border-b-2 border-purple-500" />
      <span className="absolute -right-3 bottom-3 text-lg leading-none text-purple-300">
        ♥
      </span>
    </div>

    <div className="absolute bottom-2 left-5 flex h-14 w-5 rotate-[18deg] flex-col items-center justify-end">
      <span className="h-12 w-0.5 rounded-full bg-purple-300" />
      <span className="absolute bottom-8 left-2 h-2 w-2 rounded-full bg-purple-400" />
      <span className="absolute bottom-11 right-1 h-2 w-2 rounded-full bg-purple-300" />
      <span className="absolute bottom-5 right-0 h-2 w-2 rounded-full bg-purple-400" />
    </div>
  </div>
)

type MoodSelectPopoverProps = {
  anchorRef: RefObject<HTMLElement | null>
  onSelect: (mood: string) => void
  options: string[]
  popoverRef: RefObject<HTMLDivElement | null>
  selectedMood: string
  status: 'active' | 'memorial'
}

type HomeCardPopoverFrameProps = {
  anchorRef: RefObject<HTMLElement | null>
  children: ReactNode
  panelWidth?: number
  popoverRef: RefObject<HTMLDivElement | null>
}

const HomeCardPopoverFrame = ({
  anchorRef,
  children,
  panelWidth = 280,
  popoverRef,
}: HomeCardPopoverFrameProps) => {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(
    null,
  )

  useLayoutEffect(() => {
    const updatePosition = () => {
      const anchor = anchorRef.current

      if (!anchor) {
        return
      }

      const rect = anchor.getBoundingClientRect()
      const panelHeight = popoverRef.current?.offsetHeight || 304
      const sideGap = 16
      const safeGap = 10
      const homeContent = anchor.closest('[data-home-content="true"]')
      const bounds = homeContent?.getBoundingClientRect()
      const minCenter =
        (bounds?.top ?? safeGap) + safeGap + panelHeight / 2
      const maxCenter =
        (bounds?.bottom ?? window.innerHeight - safeGap) -
        safeGap -
        panelHeight / 2
      const desiredCenter = rect.top + rect.height / 2
      const top =
        maxCenter >= minCenter
          ? Math.min(Math.max(desiredCenter, minCenter), maxCenter)
          : Math.max(desiredCenter, minCenter)
      const left = Math.min(
        rect.right + sideGap,
        window.innerWidth - panelWidth - safeGap,
      )

      setPosition({
        left: Math.max(safeGap, left),
        top,
      })
    }

    updatePosition()
    const frameId = window.requestAnimationFrame(updatePosition)

    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [anchorRef, panelWidth, popoverRef])

  return createPortal(
    <div
      className="fixed z-[60] max-w-[calc(100vw-32px)] origin-left overflow-hidden rounded-[24px] border border-white/80 bg-white/90 p-2 shadow-[0_18px_44px_rgba(87,66,40,0.18)] backdrop-blur"
      ref={popoverRef}
      style={{
        animation:
          'createPetBreedPopoverIn 380ms cubic-bezier(0.22, 1, 0.36, 1) both',
        left: position ? `${position.left}px` : 0,
        top: position ? `${position.top}px` : 0,
        transformOrigin: 'left center',
        visibility: position ? 'visible' : 'hidden',
        width: `${panelWidth}px`,
      }}
    >
      {children}
    </div>,
    document.body,
  )
}

const MoodSelectPopover = ({
  anchorRef,
  onSelect,
  options,
  popoverRef,
  selectedMood,
  status,
}: MoodSelectPopoverProps) => {
  const selectedClass =
    status === 'active' ? 'bg-orange-500 text-white' : 'bg-purple-500 text-white'
  const titleClass = status === 'active' ? 'text-orange-500' : 'text-purple-500'
  const optionHoverClass =
    status === 'active'
      ? 'hover:bg-orange-50 hover:text-orange-600 hover:shadow-[0_8px_18px_rgba(251,146,60,0.14),inset_0_0_0_1px_rgba(251,146,60,0.18)]'
      : 'hover:bg-purple-50 hover:text-purple-600 hover:shadow-[0_8px_18px_rgba(139,92,246,0.14),inset_0_0_0_1px_rgba(139,92,246,0.18)]'

  return (
    <HomeCardPopoverFrame
      anchorRef={anchorRef}
      panelWidth={280}
      popoverRef={popoverRef}
    >
      <div
        className="create-pet-breed-scroll max-h-[300px] overflow-y-auto pr-1"
        style={{ maxHeight: 'min(300px, calc(100vh - 48px))' }}
      >
        <p className={`px-4 pb-2 pt-1 text-sm font-black ${titleClass}`}>
          选择今日心情
        </p>
        {options.map((mood) => (
          <button
            className={`block h-10 w-full cursor-pointer rounded-2xl px-4 text-left text-sm font-bold transition duration-200 ease-out active:scale-[0.98] ${
              selectedMood === mood
                ? selectedClass
                : `text-stone-600 ${optionHoverClass}`
            }`}
            key={mood}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(mood)
            }}
            type="button"
          >
            {mood}
          </button>
        ))}
      </div>
    </HomeCardPopoverFrame>
  )
}

type DietRecordPopoverProps = {
  anchorRef: RefObject<HTMLElement | null>
  draft: DietRecord
  dietOptions: string[]
  onChange: (record: DietRecord) => void
  onSave: () => void
  popoverRef: RefObject<HTMLDivElement | null>
}

const DietRecordPopover = ({
  anchorRef,
  draft,
  dietOptions,
  onChange,
  onSave,
  popoverRef,
}: DietRecordPopoverProps) => {
  const toggleTag = (tag: string) => {
    const nextTags = draft.tags.includes(tag)
      ? draft.tags.filter((item) => item !== tag)
      : [...draft.tags, tag]

    onChange({ ...draft, tags: nextTags })
  }

  return (
    <HomeCardPopoverFrame
      anchorRef={anchorRef}
      panelWidth={336}
      popoverRef={popoverRef}
    >
      <div className="space-y-3 p-2">
        <p className="px-2 text-sm font-black text-orange-500">今日饮食</p>

        <div>
          <p className="px-2 text-xs font-black text-stone-500">常用食物</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {dietOptions.map((tag) => {
              const selected = draft.tags.includes(tag)
              return (
                <button
                  className={`rounded-full px-3 py-1.5 text-xs font-black transition duration-200 ease-out active:scale-[0.97] ${
                    selected
                      ? 'bg-orange-500 text-white shadow-[0_8px_18px_rgba(249,115,22,0.20)]'
                      : 'bg-orange-50/70 text-stone-600 hover:bg-orange-100 hover:text-orange-600 hover:shadow-[0_8px_16px_rgba(251,146,60,0.14)]'
                  }`}
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  type="button"
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </div>

        <label className="block px-2 text-xs font-black text-stone-500">
          自定义添加
          <input
            className="mt-1.5 h-10 w-full rounded-2xl border border-orange-100 bg-white/85 px-3 text-sm font-bold text-stone-700 outline-none transition duration-200 ease-out placeholder:text-stone-300 focus:border-orange-300 focus:shadow-[0_0_0_3px_rgba(251,146,60,0.14)]"
            onChange={(event) =>
              onChange({ ...draft, customFood: event.target.value })
            }
            placeholder="请输入今天吃了什么"
            value={draft.customFood}
          />
        </label>

        <label className="block px-2 text-xs font-black text-stone-500">
          备注
          <textarea
            className="mt-1.5 h-16 w-full resize-none rounded-2xl border border-orange-100 bg-white/85 px-3 py-2 text-sm font-bold text-stone-700 outline-none transition duration-200 ease-out placeholder:text-stone-300 focus:border-orange-300 focus:shadow-[0_0_0_3px_rgba(251,146,60,0.14)]"
            onChange={(event) =>
              onChange({ ...draft, note: event.target.value })
            }
            placeholder="例如：胃口正常、吃得少、吃得多"
            value={draft.note}
          />
        </label>

        <button
          className="h-10 w-full rounded-2xl bg-orange-500 text-sm font-black text-white shadow-[0_12px_24px_rgba(249,115,22,0.22)] transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-orange-400 active:scale-[0.97]"
          onClick={onSave}
          type="button"
        >
          保存
        </button>
      </div>
    </HomeCardPopoverFrame>
  )
}

type ActivityRecordPopoverProps = {
  anchorRef: RefObject<HTMLElement | null>
  draft: ActivityRecord
  onChange: (record: ActivityRecord) => void
  onSave: () => void
  popoverRef: RefObject<HTMLDivElement | null>
}

const ActivityRecordPopover = ({
  anchorRef,
  draft,
  onChange,
  onSave,
  popoverRef,
}: ActivityRecordPopoverProps) => (
  <HomeCardPopoverFrame
    anchorRef={anchorRef}
    panelWidth={320}
    popoverRef={popoverRef}
  >
    <div className="space-y-3 p-2">
      <p className="px-2 text-sm font-black text-orange-500">今日活动</p>

      <label className="block px-2 text-xs font-black text-stone-500">
        活动内容
        <input
          className="mt-1.5 h-10 w-full rounded-2xl border border-orange-100 bg-white/85 px-3 text-sm font-bold text-stone-700 outline-none transition duration-200 ease-out placeholder:text-stone-300 focus:border-orange-300 focus:shadow-[0_0_0_3px_rgba(251,146,60,0.14)]"
          onChange={(event) =>
            onChange({ ...draft, activityText: event.target.value })
          }
          placeholder="例如：散步、玩球、训练、洗澡"
          value={draft.activityText}
        />
      </label>

      <label className="block px-2 text-xs font-black text-stone-500">
        活动时长
        <div className="mt-1.5 flex items-center gap-2">
          <input
            className="h-10 min-w-0 flex-1 rounded-2xl border border-orange-100 bg-white/85 px-3 text-sm font-bold text-stone-700 outline-none transition duration-200 ease-out placeholder:text-stone-300 focus:border-orange-300 focus:shadow-[0_0_0_3px_rgba(251,146,60,0.14)]"
            inputMode="numeric"
            onChange={(event) =>
              onChange({ ...draft, duration: event.target.value })
            }
            placeholder="30"
            value={draft.duration}
          />
          <span className="shrink-0 text-sm font-black text-orange-500">分钟</span>
        </div>
      </label>

      <button
        className="h-10 w-full rounded-2xl bg-orange-500 text-sm font-black text-white shadow-[0_12px_24px_rgba(249,115,22,0.22)] transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-orange-400 active:scale-[0.97]"
        onClick={onSave}
        type="button"
      >
        保存
      </button>
    </div>
  </HomeCardPopoverFrame>
)

const Home = () => {
  const {
    ageText,
    isPetLoading,
    pet: layoutPet,
    petError,
    status,
    theme,
  } = useMainPetLayout()
  const pet = layoutPet
  const isMemorial = status === 'memorial'
  const currentSpecies = getPetDietSpecies(pet)
  const [activeMood, setActiveMood] = useState('开心')
  const [memorialMood, setMemorialMood] = useState('安详')
  const [dietRecord, setDietRecord] = useState(() =>
    getDefaultDietRecord(currentSpecies),
  )
  const [activityRecord, setActivityRecord] = useState(defaultActivityRecord)
  const [dietDraft, setDietDraft] = useState(() =>
    getDefaultDietRecord(currentSpecies),
  )
  const [activityDraft, setActivityDraft] = useState(defaultActivityRecord)
  const [albumMemorySnapshot, setAlbumMemorySnapshot] =
    useState<HomeAlbumMemorySnapshot | null>(null)
  const [isAlbumMemoryLoading, setIsAlbumMemoryLoading] = useState(true)
  const [albumMemoryError, setAlbumMemoryError] = useState('')
  const [selectedMemory, setSelectedMemory] =
    useState<HomeMemoryDetail | null>(null)
  const [openPopover, setOpenPopover] = useState<HomePopover>(null)
  const moodCardRef = useRef<HTMLElement | null>(null)
  const dietCardRef = useRef<HTMLElement | null>(null)
  const activityCardRef = useRef<HTMLElement | null>(null)
  const homePopoverRef = useRef<HTMLDivElement | null>(null)
  const centerGrassBaseClass =
    'pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 object-contain transition-opacity duration-500 ease-out will-change-[opacity] [backface-visibility:hidden]'
  const activeCenterGrassClass = 'top-[calc(50%_+_14px)] w-[136%] max-w-[448px]'
  const memorialCenterGrassClass = 'top-[calc(50%_-_32px)] w-[163%] max-w-[538px]'
  const currentMood = isMemorial ? memorialMood : activeMood
  const moodOptions = isMemorial ? memorialMoodOptions : activeMoodOptions
  const dietOptions = getDietOptions(currentSpecies)
  const dietPreview = getDietPreview(
    sanitizeDietRecord(dietRecord, currentSpecies),
  )
  const activitySummary = formatActivitySummary(activityRecord)
  const petBirthday = getPetBirthday(pet)
  const birthdayDisplay = formatBirthdayDisplay(petBirthday)
  const daysUntilBirthday = getDaysUntilBirthday(petBirthday)
  const currentAlbumMemorySnapshot =
    albumMemorySnapshot?.petId === layoutPet.id ? albumMemorySnapshot : null
  const latestAlbumMemory = currentAlbumMemorySnapshot?.latestMemory ?? null
  const memorialAlbumMemory =
    currentAlbumMemorySnapshot?.memorialMemory ?? null

  useEffect(() => {
    const nextDietRecord = getDefaultDietRecord(currentSpecies)
    setDietRecord(nextDietRecord)
    setDietDraft(nextDietRecord)
  }, [currentSpecies])

  useEffect(() => {
    setSelectedMemory(null)
  }, [status])

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node

      if (
        !moodCardRef.current?.contains(target) &&
        !dietCardRef.current?.contains(target) &&
        !activityCardRef.current?.contains(target) &&
        !homePopoverRef.current?.contains(target)
      ) {
        setOpenPopover(null)
      }

    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPopover(null)
        setSelectedMemory(null)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    let isCancelled = false

    if (petError) {
      setAlbumMemorySnapshot(null)
      setAlbumMemoryError(petError)
      setIsAlbumMemoryLoading(false)
      return () => {
        isCancelled = true
      }
    }

    if (isPetLoading) {
      setAlbumMemorySnapshot(null)
      setAlbumMemoryError('')
      setIsAlbumMemoryLoading(true)
      return () => {
        isCancelled = true
      }
    }

    const petId = layoutPet.id
    setAlbumMemorySnapshot(null)
    setAlbumMemoryError('')
    setIsAlbumMemoryLoading(true)

    void loadHomeAlbumPhotos(petId)
      .then((photos) => {
        if (isCancelled) {
          return
        }

        const sortedPhotos = [...photos].sort((first, second) => {
          const createdAtCompare = second.createdAt.localeCompare(
            first.createdAt,
          )
          return createdAtCompare || first.id.localeCompare(second.id)
        })
        const latestPhoto = sortedPhotos[0] ?? albumExamplePhotos.active[0]
        const memorialPhoto =
          sortedPhotos.length > 0
            ? sortedPhotos[Math.floor(Math.random() * sortedPhotos.length)]
            : albumExamplePhotos.memorial[0]

        setAlbumMemorySnapshot({
          latestMemory: toHomeMemoryDetail(latestPhoto),
          memorialMemory: toHomeMemoryDetail(memorialPhoto),
          petId,
        })
      })
      .catch((error) => {
        if (isCancelled) {
          return
        }

        if (error instanceof ApiError && error.status === 401) {
          clearAccessToken()
          clearCurrentPetId()
          navigateTo('/login')
          return
        }

        setAlbumMemoryError('相册回忆加载失败，请稍后重试')
      })
      .finally(() => {
        if (!isCancelled) {
          setIsAlbumMemoryLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [isPetLoading, layoutPet.id, petError])

  const handleMoodSelect = (mood: string) => {
    if (isMemorial) {
      setMemorialMood(mood)
    } else {
      setActiveMood(mood)
    }

    setOpenPopover(null)
  }

  const toggleHomePopover = (popover: HomePopover) => {
    if (popover === 'diet') {
      setDietDraft(sanitizeDietRecord(dietRecord, currentSpecies))
    }

    if (popover === 'activity') {
      setActivityDraft(activityRecord)
    }

    setOpenPopover((current) => (current === popover ? null : popover))
  }

  const handleDietSave = () => {
    const nextRecord = sanitizeDietRecord(
      {
        customFood: dietDraft.customFood.trim(),
        note: dietDraft.note.trim(),
        tags: dietDraft.tags,
      },
      currentSpecies,
      false,
    )

    const hasSelectedDiet =
      nextRecord.tags.length > 0 || nextRecord.customFood.trim().length > 0

    if (!hasSelectedDiet) {
      return
    }

    setDietRecord(nextRecord)
    setOpenPopover(null)
  }

  const handleActivitySave = () => {
    const nextRecord = {
      activityText: activityDraft.activityText.trim(),
      duration: activityDraft.duration.trim(),
    }

    if (!nextRecord.activityText) {
      return
    }

    setActivityRecord(nextRecord)
    setOpenPopover(null)
  }

  if (isPetLoading || petError) {
    return (
      <div
        className="relative flex h-full items-center justify-center bg-transparent px-7 py-4"
        data-home-content="true"
      >
        <div className="rounded-[24px] border border-white/70 bg-white/86 px-8 py-5 text-center shadow-[0_18px_44px_rgba(116,72,28,0.10)]">
          <p className={`text-sm font-black ${theme.primary}`}>
            {petError || '正在读取宠物信息...'}
          </p>
          {petError ? (
            <button
              className={`mt-4 h-10 rounded-full px-6 text-sm font-black text-white ${theme.primaryBg}`}
              onClick={() => window.location.reload()}
              type="button"
            >
              重新加载
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div
      className="relative h-full overflow-hidden bg-transparent px-7 py-4"
      data-home-content="true"
    >
      <style>
        {`
          @keyframes createPetBreedPopoverIn {
            from {
              opacity: 0;
              transform: translateX(-8px) translateY(-50%) scaleX(0.18) scaleY(0.88);
            }
            to {
              opacity: 1;
              transform: translateX(0) translateY(-50%) scaleX(1) scaleY(1);
            }
          }

          @keyframes homeMemoryDetailOverlayIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes homeMemoryDetailModalIn {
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white/70 to-transparent" />
      <div className="relative z-10 grid h-full grid-cols-[minmax(190px,0.88fr)_minmax(260px,1.24fr)_minmax(190px,0.88fr)] items-center gap-5">
        <div className="flex h-[340px] flex-col gap-3">
          <div className={isMemorial ? 'relative h-[330px]' : 'relative h-[112px]'}>
            <HomeCard
              cardRef={moodCardRef}
              className={isMemorial ? 'flex h-full flex-col' : 'h-full'}
              contentClassName={
                isMemorial ? 'flex flex-1 flex-col' : ''
              }
              icon={isMemorial ? '♥' : '☀'}
              iconClassName={isMemorial ? 'bg-purple-50 text-2xl text-purple-500' : ''}
              iconImageClassName="h-[65px] w-[65px] max-h-none max-w-none"
              iconSrc={
                isMemorial
                  ? '/images/auth/home-page/mood_memorial_icon.png'
                  : '/images/auth/home-page/mood_icon.png'
              }
              onClick={() => toggleHomePopover('mood')}
              showArrow
              arrowOpen={openPopover === 'mood'}
              arrowClassName={theme.primary}
              title="今日心情"
            >
              {isMemorial ? (
                <div className="flex flex-1 flex-col items-center justify-between text-center">
                  <MemorialMoodVisual />

                  <div>
                    <p className={`text-[24px] leading-none font-black ${theme.primary}`}>
                      {currentMood}
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2 text-purple-300">
                      <span className="h-px w-12 bg-purple-200" />
                      <span className="text-sm leading-none">♥</span>
                      <span className="h-px w-12 bg-purple-200" />
                    </div>
                  </div>

                  <p className="text-[15px] font-bold leading-7 text-purple-700/80">
                    愿你在彩虹桥那边
                    <br />
                    每天都很安好。
                  </p>
                </div>
              ) : (
                <p className={`text-[22px] leading-tight font-black ${theme.primary}`}>
                  {currentMood}
                </p>
              )}
            </HomeCard>

            {openPopover === 'mood' ? (
              <MoodSelectPopover
                anchorRef={moodCardRef}
                onSelect={handleMoodSelect}
                options={moodOptions}
                popoverRef={homePopoverRef}
                selectedMood={currentMood}
                status={status}
              />
            ) : null}
          </div>

          {!isMemorial ? (
            <>
              <div className="relative flex-[1.1]">
                <HomeCard
                  arrowClassName={theme.primary}
                  arrowOpen={openPopover === 'diet'}
                  cardRef={dietCardRef}
                  className="relative flex h-full flex-col justify-between"
                  contentClassName="!mt-0"
                  iconImageClassName="h-[65px] w-[65px] max-h-none max-w-none translate-x-[2px]"
                  iconSrc="/images/auth/home-page/food_icon.png"
                  onClick={() => toggleHomePopover('diet')}
                  showArrow
                  title="今日饮食"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="shrink-0 whitespace-nowrap text-[15px] leading-none font-black text-stone-800">
                      {dietPreview.count > 0
                        ? `已记录 ${dietPreview.count} 项`
                        : '未记录'}
                    </p>
                    {dietPreview.count > 0 ? (
                      <div className="flex min-w-0 max-w-[128px] flex-nowrap justify-end gap-1.5 overflow-hidden whitespace-nowrap">
                        {dietPreview.visibleItems.map((item) => (
                          <span
                            className="max-w-[50px] shrink-0 truncate rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-black leading-5 text-orange-500"
                            key={item}
                          >
                            {item}
                          </span>
                        ))}
                        {dietPreview.remainingCount > 0 ? (
                          <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-black leading-5 text-orange-500">
                            +{dietPreview.remainingCount}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </HomeCard>

                {openPopover === 'diet' ? (
                  <DietRecordPopover
                    anchorRef={dietCardRef}
                    draft={dietDraft}
                    dietOptions={dietOptions}
                    onChange={setDietDraft}
                    onSave={handleDietSave}
                    popoverRef={homePopoverRef}
                  />
                ) : null}
              </div>

              <div className="relative flex-1">
              <HomeCard
                  arrowClassName={theme.primary}
                  arrowOpen={openPopover === 'activity'}
                  cardRef={activityCardRef}
                  className="flex h-full flex-col"
                  contentClassName="flex flex-1 items-center"
                  iconImageClassName="h-[65px] w-[65px] max-h-none max-w-none translate-x-[2px]"
                  iconSrc="/images/auth/home-page/activity_icon.png"
                  onClick={() => toggleHomePopover('activity')}
                  showArrow
                  title="今日活动"
                >
                  <p className="text-[20px] leading-tight font-black text-stone-800">
                    {activitySummary}
                  </p>
                </HomeCard>

                {openPopover === 'activity' ? (
                  <ActivityRecordPopover
                    anchorRef={activityCardRef}
                    draft={activityDraft}
                    onChange={setActivityDraft}
                    onSave={handleActivitySave}
                    popoverRef={homePopoverRef}
                  />
                ) : null}
              </div>
            </>
          ) : null}
        </div>

        <div className="relative flex h-full -translate-y-2 flex-col items-center justify-center">
          <img
            alt=""
            aria-hidden="true"
            className={`${centerGrassBaseClass} ${activeCenterGrassClass} ${
              isMemorial ? 'opacity-0' : 'opacity-100'
            }`}
            decoding="async"
            src="/images/auth/home-page/active_central_grass.webp"
          />
          <img
            alt=""
            aria-hidden="true"
            className={`${centerGrassBaseClass} ${memorialCenterGrassClass} ${
              isMemorial ? 'opacity-100' : 'opacity-0'
            }`}
            decoding="async"
            src="/images/auth/home-page/memorial_central_grass.webp"
          />
          <div className="group relative z-30 flex h-[min(30vh,270px)] w-[min(27vw,330px)] items-center justify-center">
            <img
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition duration-300 ease-out ${
                isMemorial ? 'opacity-0' : 'opacity-100'
              }`}
              src="/images/auth/create-pet-page/dashed-active.png"
            />
            <img
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition duration-300 ease-out ${
                isMemorial ? 'opacity-100' : 'opacity-0'
              }`}
              src="/images/auth/create-pet-page/dashed-memorial.png"
            />
          </div>

          <div className="relative z-40 mt-4 flex translate-y-12 items-center gap-2.5 rounded-full bg-white/86 px-[18px] py-2.5 shadow-[0_12px_28px_rgba(116,72,28,0.12)]">
            <span className="text-[13px] font-black leading-none text-stone-500">
              {pet.breed || '布偶猫'}
            </span>
            <span className={`h-2 w-2 rounded-full ${theme.primaryBg}`} />
            <span className="text-[15px] font-black leading-none text-stone-900">
              {pet.name || '奶糖'}
            </span>
            <span className={`h-2 w-2 rounded-full ${theme.primaryBg}`} />
            <span className="text-[13px] font-black leading-none text-stone-500">
              {ageText}
            </span>
          </div>
        </div>

        <div className="flex h-[330px] flex-col gap-3">
          <HomeCard
            className="h-[112px]"
            icon={isMemorial ? '☆' : undefined}
            iconImageClassName={isMemorial ? 'h-8 w-8' : undefined}
            iconSrc={
              isMemorial
                ? '/images/auth/home-page/important_days_icon.png'
                : '/images/auth/home-page/important_days_icon.png'
            }
            title="重要日子"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-5 text-stone-500">
                  距离生日还有
                </p>
                      <p
                        className="mt-1 truncate text-xs font-black leading-4 text-stone-400"
                        style={{ transform: 'translateY(-0.1cm)' }}
                      >
                        生日：{birthdayDisplay}
                      </p>
              </div>
              <p
                className={`shrink-0 pr-1 text-[32px] leading-none font-black ${theme.primary}`}
              >
                {daysUntilBirthday === null ? '--' : daysUntilBirthday} 天
              </p>
            </div>
          </HomeCard>

          {isMemorial ? (
            <HomeCard
              className="flex-1"
              iconImageClassName="h-8 w-8"
              iconSrc="/images/auth/home-page/precious_memories_memorial_icon.webp"
              onClick={() => {
                if (memorialAlbumMemory) {
                  setSelectedMemory(memorialAlbumMemory)
                }
              }}
              title="珍贵瞬间"
            >
              <MemorialPreciousMomentsGrid
                error={albumMemoryError}
                isLoading={isAlbumMemoryLoading}
                photos={memorialAlbumMemory ? [memorialAlbumMemory] : []}
              />
            </HomeCard>
          ) : (
            <>
              <HomeCard
                className="flex-1"
                iconSrc="/images/auth/home-page/growth_tip_icon.png"
                title="成长小贴士"
              >
                <p className="text-[13px] font-semibold leading-5 text-stone-500">
                  春季换毛季，记得多梳毛哦~
                </p>
              </HomeCard>

              <HomeCard
                className="flex-1"
                iconSrc="/images/auth/home-page/latest_memory_icon.png"
                onClick={() => {
                  if (latestAlbumMemory) {
                    setSelectedMemory(latestAlbumMemory)
                  }
                }}
                title="最新回忆"
              >
                {isAlbumMemoryLoading ? (
                  <div className="flex items-center gap-2.5" aria-busy="true">
                    <div className="h-12 w-14 shrink-0 animate-pulse rounded-xl bg-orange-100 shadow-inner" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3 w-20 animate-pulse rounded-full bg-orange-100" />
                      <div className="h-3 w-28 animate-pulse rounded-full bg-orange-100" />
                    </div>
                  </div>
                ) : albumMemoryError ? (
                  <p className="text-xs font-black leading-5 text-orange-500">
                    {albumMemoryError}
                  </p>
                ) : latestAlbumMemory ? (
                  <div className="flex items-center gap-2.5">
                    <img
                      alt={latestAlbumMemory.title}
                      className="h-12 w-14 shrink-0 rounded-xl object-cover shadow-inner"
                      src={latestAlbumMemory.image}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-black leading-5 text-stone-800">
                        {latestAlbumMemory.date}
                      </p>
                      <p className="mt-1 truncate text-xs font-black leading-4 text-stone-600">
                        {latestAlbumMemory.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold leading-4 text-stone-400">
                        {latestAlbumMemory.description}
                      </p>
                    </div>
                  </div>
                ) : null}
              </HomeCard>
            </>
          )}
        </div>
      </div>
      {selectedMemory
        ? createPortal(
            <div
              className="fixed inset-0 z-[100]"
              onClick={() => setSelectedMemory(null)}
            >
              <div
                className="absolute inset-0 bg-black/38"
                style={{
                  animation: 'homeMemoryDetailOverlayIn 220ms ease-out both',
                }}
              />
              <section
                className="fixed left-1/2 top-1/2 z-[101] flex max-h-[calc(100vh-48px)] w-[min(560px,calc(100vw-44px))] flex-col overflow-hidden rounded-[30px] border border-white/80 bg-white/95 p-5 shadow-[0_28px_80px_rgba(47,28,8,0.24)] backdrop-blur"
                onClick={(event) => event.stopPropagation()}
                style={{
                  animation:
                    'homeMemoryDetailModalIn 260ms cubic-bezier(0.22, 1, 0.36, 1) both',
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className={`text-xs font-black ${theme.primary}`}>
                      {selectedMemory.date}
                    </p>
                    <h3 className="mt-1 truncate text-2xl font-black text-stone-900">
                      回忆详情
                    </h3>
                  </div>
                  <button
                    aria-label="关闭回忆详情"
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/80 text-lg font-black text-stone-500 shadow-sm transition duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:shadow-md active:scale-95 ${
                      isMemorial
                        ? 'hover:bg-purple-50 hover:text-purple-600'
                        : 'hover:bg-orange-50 hover:text-orange-600'
                    }`}
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelectedMemory(null)
                    }}
                    type="button"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-5 min-h-0 overflow-y-auto pr-1">
                  {selectedMemory.image ? (
                    <img
                      alt={selectedMemory.title}
                      className="h-[280px] w-full rounded-[24px] bg-stone-50 object-contain shadow-inner"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                      src={selectedMemory.image}
                    />
                  ) : (
                    <div
                      className={`flex h-[280px] w-full items-center justify-center rounded-[24px] shadow-inner ${
                        isMemorial
                          ? 'bg-gradient-to-br from-purple-100 via-white to-purple-50 text-purple-300'
                          : 'bg-gradient-to-br from-orange-100 via-white to-orange-50 text-orange-300'
                      }`}
                    >
                      <span className="text-4xl font-black">♡</span>
                    </div>
                  )}
                  <div className={`mt-4 rounded-[22px] px-4 py-4 ${theme.softBg}`}>
                    <p className="text-xs font-black text-stone-400">
                      回忆标题
                    </p>
                    <p className="mt-2 text-sm font-semibold leading-7 text-stone-600">
                      {selectedMemory.title}
                    </p>
                    <p className="mt-3 text-xs font-black text-stone-400">
                      回忆描述
                    </p>
                    <p className="mt-2 text-sm font-semibold leading-7 text-stone-600">
                      {selectedMemory.description || '未添加描述'}
                    </p>
                    <p className="mt-3 text-xs font-black text-stone-400">
                      日期
                    </p>
                    <p className={`mt-1 text-sm font-black ${theme.primary}`}>
                      {selectedMemory.date}
                    </p>
                  </div>
                </div>
              </section>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

export default Home
