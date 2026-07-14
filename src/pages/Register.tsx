import { useState } from 'react'
import type { FormEvent } from 'react'
import { register as registerUser } from '../api/authApi'
import { ApiError, clearCurrentPetId, setAccessToken } from '../api/httpClient'
import LoginAuthLayout, { authCardBaseClass } from '../components/LoginAuthLayout'
import { navigateTo } from '../utils/navigation'

type RegisterFieldErrors = Partial<
  Record<'agreement' | 'confirmPassword' | 'email' | 'password' | 'username', string>
>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d)\S{8,64}$/

const Register = () => {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedName = username.trim()
    const normalizedEmail = email.trim().toLowerCase()
    const nextErrors: RegisterFieldErrors = {}

    if (!trimmedName) nextErrors.username = '请输入用户名'
    else if (trimmedName.length < 2) nextErrors.username = '用户名至少需要2个字符'
    else if (trimmedName.length > 30) nextErrors.username = '用户名不能超过30个字符'

    if (!normalizedEmail) nextErrors.email = '请输入邮箱地址'
    else if (!emailPattern.test(normalizedEmail)) nextErrors.email = '请输入有效的邮箱地址'

    if (!password) nextErrors.password = '请输入密码'
    else if (!passwordPattern.test(password)) {
      nextErrors.password = '密码需为8-64位，包含字母和数字，且不能有空格'
    }

    if (!confirmPassword) nextErrors.confirmPassword = '请再次输入密码'
    else if (password !== confirmPassword) nextErrors.confirmPassword = '两次输入的密码不一致'

    if (!agreed) nextErrors.agreement = '请先阅读并同意用户协议'

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setError('')
      return
    }

    setError('')
    setIsLoading(true)

    try {
      const registerResponse = await registerUser({
        email: normalizedEmail,
        name: trimmedName,
        password,
      })

      setAccessToken(registerResponse.data.accessToken)
      clearCurrentPetId()
      navigateTo('/create-pet')
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        const message = requestError.message

        if (requestError.status === 409 || /邮箱.*(存在|注册)|Email already/i.test(message)) {
          setFieldErrors({ email: '邮箱已存在，请直接登录' })
        } else if (/邮箱|email/i.test(message)) {
          setFieldErrors({ email: '请输入有效的邮箱地址' })
        } else if (/用户名|name/i.test(message)) {
          setFieldErrors({ username: message })
        } else if (/密码|password/i.test(message)) {
          setFieldErrors({ password: message })
        } else {
          setError(message || '注册失败，请稍后再试')
        }
      } else {
        setError('注册失败，请稍后再试')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  return (
    <LoginAuthLayout>
      <form
        className={`${authCardBaseClass} px-[clamp(22px,2.1vw,32px)] pt-[clamp(12px,1.6vh,18px)] pb-[clamp(16px,2vh,22px)]`}
        onSubmit={handleSubmit}
      >
        <div className="mx-auto flex h-[clamp(42px,3.6vw,50px)] w-[clamp(42px,3.6vw,50px)] items-center justify-center">
          <img
            alt="AI宠物记忆空间标志"
            className="pointer-events-none h-full w-full select-none object-contain"
            src="/images/auth/login-page/pet_logo.webp"
          />
        </div>

        <div className="mt-1 text-center">
          <div className="flex items-center justify-center gap-4">
            <span className="h-3.5 w-3.5 rotate-45 rounded-[4px] bg-orange-300" />
            <h2 className="text-[clamp(22px,1.7vw,26px)] font-black text-stone-950">
              立即注册
            </h2>
            <span className="h-3.5 w-3.5 rotate-45 rounded-[4px] bg-orange-300" />
          </div>
          <p className="mt-0.5 text-[13px] font-semibold text-stone-700">
            注册你的宠物记忆空间账号
          </p>
        </div>

        <div className="mt-2 space-y-1">
          <label className="block">
            <span className="text-[12px] font-black leading-4 text-stone-900">
              用户名
            </span>
            <input
              aria-invalid={Boolean(fieldErrors.username)}
              className={`mt-0.5 h-[36px] w-full rounded-2xl border bg-white/70 px-4 text-sm font-medium outline-none transition placeholder:text-stone-400 focus:bg-white focus:ring-4 focus:ring-orange-100 ${fieldErrors.username ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-stone-200/90 focus:border-orange-400 focus:ring-orange-100'}`}
              disabled={isLoading}
              maxLength={30}
              onChange={(event) => {
                clearFieldError('username')
                setUsername(event.target.value)
              }}
              placeholder="请输入用户名"
              type="text"
              value={username}
            />
            <span className="block min-h-3 text-[10px] font-semibold leading-3 text-rose-500">
              {fieldErrors.username || ''}
            </span>
          </label>

          <label className="block">
            <span className="text-[12px] font-black leading-4 text-stone-900">
              邮箱地址
            </span>
            <input
              aria-invalid={Boolean(fieldErrors.email)}
              className={`mt-0.5 h-[36px] w-full rounded-2xl border bg-white/70 px-4 text-sm font-medium outline-none transition placeholder:text-stone-400 focus:bg-white focus:ring-4 focus:ring-orange-100 ${fieldErrors.email ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-stone-200/90 focus:border-orange-400 focus:ring-orange-100'}`}
              disabled={isLoading}
              onChange={(event) => {
                clearFieldError('email')
                setEmail(event.target.value)
              }}
              placeholder="请输入邮箱地址"
              type="email"
              value={email}
            />
            <span className="block min-h-3 text-[10px] font-semibold leading-3 text-rose-500">
              {fieldErrors.email || ''}
            </span>
          </label>

          <label className="block">
            <span className="text-[12px] font-black leading-4 text-stone-900">
              密码
            </span>
            <span className={`mt-0.5 flex h-[36px] items-center rounded-2xl border bg-white/70 px-4 transition focus-within:bg-white focus-within:ring-4 ${fieldErrors.password ? 'border-rose-300 focus-within:border-rose-400 focus-within:ring-rose-100' : 'border-stone-200/90 focus-within:border-orange-400 focus-within:ring-orange-100'}`}>
              <input
                aria-invalid={Boolean(fieldErrors.password)}
                className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-stone-400"
                disabled={isLoading}
                maxLength={64}
                onChange={(event) => {
                  clearFieldError('password')
                  clearFieldError('confirmPassword')
                  setPassword(event.target.value)
                }}
                placeholder="请输入密码"
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                className="ml-3 text-xs font-bold text-stone-500"
                onClick={() => setShowPassword((value) => !value)}
                type="button"
              >
                {showPassword ? '隐藏' : '显示'}
              </button>
            </span>
            <span className={`block min-h-3 text-[10px] font-semibold leading-3 ${fieldErrors.password ? 'text-rose-500' : 'text-stone-400'}`}>
              {fieldErrors.password || '建议使用未在其他网站使用过的唯一密码'}
            </span>
          </label>

          <label className="block">
            <span className="text-[12px] font-black leading-4 text-stone-900">
              确认密码
            </span>
            <input
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              className={`mt-0.5 h-[36px] w-full rounded-2xl border bg-white/70 px-4 text-sm font-medium outline-none transition placeholder:text-stone-400 focus:bg-white focus:ring-4 focus:ring-orange-100 ${fieldErrors.confirmPassword ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-stone-200/90 focus:border-orange-400 focus:ring-orange-100'}`}
              disabled={isLoading}
              maxLength={64}
              onChange={(event) => {
                clearFieldError('confirmPassword')
                setConfirmPassword(event.target.value)
              }}
              placeholder="请再次输入密码"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
            />
            <span className="block min-h-3 text-[10px] font-semibold leading-3 text-rose-500">
              {fieldErrors.confirmPassword || ''}
            </span>
          </label>
        </div>

        <label className="mt-1.5 flex items-start gap-2 text-[11px] leading-4 text-stone-600">
          <input
            checked={agreed}
            className="mt-0.5 h-4 w-4 rounded border-stone-300 text-orange-500"
            disabled={isLoading}
            onChange={(event) => {
              clearFieldError('agreement')
              setAgreed(event.target.checked)
            }}
            type="checkbox"
          />
          <span>
            我已阅读并同意
            <span className="font-bold text-orange-500">《用户协议》</span>
            与
            <span className="font-bold text-orange-500">《隐私政策》</span>
          </span>
        </label>
        <p className="min-h-3 text-[10px] font-semibold leading-3 text-rose-500">
          {fieldErrors.agreement || ''}
        </p>

        <p
          aria-live="polite"
          className={`mt-1 flex h-6 items-center rounded-xl bg-orange-50 px-3 text-[11px] font-semibold text-orange-700 ${
            error ? 'visible' : 'invisible'
          }`}
        >
          {error || '请完整填写注册信息'}
        </p>

        <button
          className="mt-1.5 h-[42px] w-full rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 text-base font-black text-white shadow-[0_13px_26px_rgba(234,88,12,0.26)] transition hover:from-orange-500 hover:to-orange-400 disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? '注册中...' : '立即注册'}
        </button>

        <p className="mt-1.5 border-b border-stone-200 pb-1.5 text-center text-xs font-medium text-stone-600">
          已有账号?
          <a className="ml-2 font-black text-orange-500" href="/login">
            去登录
          </a>
        </p>

        <p className="mt-1 text-center text-[11px] leading-4 text-stone-500">
          登录即代表你同意我们的《用户协议》与《隐私政策》
        </p>
      </form>
    </LoginAuthLayout>
  )
}

export default Register
