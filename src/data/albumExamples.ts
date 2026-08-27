import type { PetStatus } from '../types'

export type AlbumExamplePhoto = {
  date: string
  id: string
  image: string
  isExample?: boolean
  isFavorite?: boolean
  status: PetStatus
  title: string
}

export const albumExamplePhotos: Record<
  PetStatus,
  AlbumExamplePhoto[]
> = {
  active: [
    {
      date: '2024.07.17',
      id: 'active-example-bath',
      image: '/images/auth/album-page/bath.webp',
      isExample: true,
      isFavorite: true,
      status: 'active',
      title: '第一次洗澡',
    },
    {
      date: '2024.07.15',
      id: 'active-example-bed',
      image: '/images/auth/album-page/bed.webp',
      isExample: true,
      status: 'active',
      title: '窝在毯子里的午睡',
    },
    {
      date: '2024.07.12',
      id: 'active-example-birthday',
      image: '/images/auth/album-page/birthday.webp',
      isExample: true,
      isFavorite: true,
      status: 'active',
      title: '生日小记录',
    },
    {
      date: '2024.07.08',
      id: 'active-example-garden',
      image: '/images/auth/album-page/garden.webp',
      isExample: true,
      status: 'active',
      title: '花园里的小探险',
    },
    {
      date: '2024.07.06',
      id: 'active-example-play',
      image: '/images/auth/album-page/play.webp',
      isExample: true,
      status: 'active',
      title: '今天也很开心',
    },
    {
      date: '2024.07.01',
      id: 'active-example-sun',
      image: '/images/auth/album-page/sun.webp',
      isExample: true,
      isFavorite: true,
      status: 'active',
      title: '阳光下的小懒觉',
    },
  ],
  memorial: [
    {
      date: '2024.07.17',
      id: 'memorial-example-1',
      image: '/images/auth/album-page/memorial1.webp',
      isExample: true,
      isFavorite: true,
      status: 'memorial',
      title: '最喜欢的照片',
    },
    {
      date: '2024.07.15',
      id: 'memorial-example-2',
      image: '/images/auth/album-page/memorial2.webp',
      isExample: true,
      status: 'memorial',
      title: '第一次回家',
    },
    {
      date: '2024.07.12',
      id: 'memorial-example-3',
      image: '/images/auth/album-page/memorial3.webp',
      isExample: true,
      isFavorite: true,
      status: 'memorial',
      title: '安静看着你的样子',
    },
    {
      date: '2024.07.08',
      id: 'memorial-example-4',
      image: '/images/auth/album-page/memorial4.webp',
      isExample: true,
      status: 'memorial',
      title: '花丛里的回忆',
    },
    {
      date: '2024.07.06',
      id: 'memorial-example-5',
      image: '/images/auth/album-page/memorial5.webp',
      isExample: true,
      status: 'memorial',
      title: '生日那天',
    },
    {
      date: '2024.07.01',
      id: 'memorial-example-6',
      image: '/images/auth/album-page/memorial6.webp',
      isExample: true,
      isFavorite: true,
      status: 'memorial',
      title: '最后一次散步',
    },
  ],
}
