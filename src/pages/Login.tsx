import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useLogin } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

const schema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

type FormValues = z.infer<typeof schema>

export default function Login() {
  const { mutate: login, isPending, error } = useLogin()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = (data: FormValues) => login(data)

  const errorMessage =
    error instanceof Error
      ? (error as { response?: { data?: { message?: string } } }).response?.data?.message ??
        '用户名或密码错误'
      : null

  return (
    <div className="min-h-screen bg-hud-bg flex items-center justify-center">
      {/* 背景装饰 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-purple-900/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-purple-800/5 blur-2xl" />
      </div>

      <div className="relative w-full max-w-sm mx-4">
        {/* Logo 区域 */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded bg-[#7F00FF] flex items-center justify-center">
              <span className="text-white text-xs font-mono font-bold">K</span>
            </div>
            <span className="text-white font-mono text-lg tracking-widest uppercase">Kakago</span>
          </div>
          <p className="text-gray-500 text-xs font-mono tracking-wider">COMMAND CENTER</p>
        </div>

        {/* 登录卡片 */}
        <div
          className={cn(
            'border border-hud-border rounded-lg p-8',
            'bg-[#1a1a1a]',
          )}
        >
          <h1 className="text-white font-mono text-sm tracking-widest uppercase mb-6">
            管理员登录
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* 用户名 */}
            <div className="space-y-1.5">
              <label className="block text-gray-400 text-xs font-mono tracking-wider uppercase">
                用户名
              </label>
              <input
                {...register('username')}
                type="text"
                autoComplete="username"
                placeholder="admin"
                className={cn(
                  'w-full bg-[#0d0d0d] border rounded px-3 py-2.5',
                  'text-white font-mono text-sm placeholder-gray-600',
                  'focus:outline-none focus:border-[#7F00FF] transition-colors',
                  errors.username ? 'border-red-500' : 'border-hud-border',
                )}
              />
              {errors.username && (
                <p className="text-red-400 text-xs font-mono">{errors.username.message}</p>
              )}
            </div>

            {/* 密码 */}
            <div className="space-y-1.5">
              <label className="block text-gray-400 text-xs font-mono tracking-wider uppercase">
                密码
              </label>
              <input
                {...register('password')}
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className={cn(
                  'w-full bg-[#0d0d0d] border rounded px-3 py-2.5',
                  'text-white font-mono text-sm placeholder-gray-600',
                  'focus:outline-none focus:border-[#7F00FF] transition-colors',
                  errors.password ? 'border-red-500' : 'border-hud-border',
                )}
              />
              {errors.password && (
                <p className="text-red-400 text-xs font-mono">{errors.password.message}</p>
              )}
            </div>

            {/* 后端错误 */}
            {errorMessage && (
              <p className="text-red-400 text-xs font-mono bg-red-900/10 border border-red-900/30 rounded px-3 py-2">
                {errorMessage}
              </p>
            )}

            {/* 提交 */}
            <button
              type="submit"
              disabled={isPending}
              className={cn(
                'w-full py-2.5 rounded font-mono text-sm tracking-widest uppercase',
                'bg-[#7F00FF] text-white',
                'hover:bg-purple-700 transition-colors',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              {isPending ? '登录中...' : '登录'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
