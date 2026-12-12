import { useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { $authModalMode } from '../../lib/store';
import { X, Leaf } from 'lucide-preact';

export default function AuthModal() {
  const mode = useStore($authModalMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (mode === 'closed') return null;

  const isLogin = mode === 'login';

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin
      ? { email, password }
      : { email, password, first_name: firstName, phone };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Произошла ошибка');
        setLoading(false);
        return;
      }

      // Reload page to apply HttpOnly session cookies across SSR
      window.location.reload();
    } catch {
      setError('Ошибка соединения с сервером');
      setLoading(false);
    }
  }

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-verdify-green-900/60 backdrop-blur-xs p-4">
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 shadow-xl border border-verdify-gold-300">
        <button
          type="button"
          onClick={() => $authModalMode.set('closed')}
          class="absolute right-4 top-4 text-gray-400 hover:text-verdify-green-800 transition-colors"
          aria-label="Закрыть"
        >
          <X class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-2 text-verdify-green-700 mb-2">
          <Leaf class="w-5 h-5 text-verdify-gold-500" />
          <span class="text-xs font-semibold uppercase tracking-wider text-verdify-gold-600">
            Verdify Club
          </span>
        </div>

        <h2 class="font-serif text-2xl font-bold text-verdify-green-900">
          {isLogin ? 'Вход в личный кабинет' : 'Регистрация'}
        </h2>
        <p class="mt-1 text-sm text-gray-500">
          {isLogin
            ? 'Отслеживайте заказы и сохраняйте купленные растения'
            : 'Создайте аккаунт для быстрого оформления заказов'}
        </p>

        {error && (
          <div class="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} class="mt-6 space-y-4">
          {!isLogin && (
            <>
              <div>
                <label class="block text-sm font-medium text-verdify-green-900 mb-1">Имя</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onInput={(e) => setFirstName((e.target as HTMLInputElement).value)}
                  placeholder="Анна"
                  class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-verdify-green-900 mb-1">Телефон</label>
                <input
                  type="tel"
                  value={phone}
                  onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
                  placeholder="+7 (999) 000-00-00"
                  class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label class="block text-sm font-medium text-verdify-green-900 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
              placeholder="you@example.ru"
              class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-verdify-green-900 mb-1">Пароль</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
              placeholder="Минимум 8 символов"
              class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            class="w-full rounded-full bg-verdify-green-700 py-3 text-sm font-medium text-white hover:bg-verdify-green-800 transition-colors disabled:opacity-50"
          >
            {loading ? 'Подождите...' : isLogin ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-gray-600">
          {isLogin ? (
            <>
              Нет аккаунта?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  $authModalMode.set('register');
                }}
                class="font-semibold text-verdify-green-700 hover:text-verdify-gold-600 underline"
              >
                Зарегистрироваться
              </button>
            </>
          ) : (
            <>
              Уже есть аккаунт?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  $authModalMode.set('login');
                }}
                class="font-semibold text-verdify-green-700 hover:text-verdify-gold-600 underline"
              >
                Войти
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
