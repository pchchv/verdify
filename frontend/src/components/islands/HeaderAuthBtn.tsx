import { useEffect } from 'preact/hooks';
import { $authModalMode, $currentUser, type ClientUser } from '../../lib/store';
import { User } from 'lucide-preact';

interface Props {
  initialUser: ClientUser | null;
}

export default function HeaderAuthBtn({ initialUser }: Props) {
  useEffect(() => {
    $currentUser.set(initialUser);
  }, [initialUser]);

  if (initialUser) {
    return (
      <a
        href="/account"
        class="inline-flex items-center gap-2 text-sm font-medium text-verdify-green-800 hover:text-verdify-gold-600 transition-colors"
      >
        <User class="w-4 h-4 text-verdify-gold-600" />
        <span>{initialUser.first_name || initialUser.email}</span>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => $authModalMode.set('login')}
      class="inline-flex items-center gap-1.5 text-sm font-medium text-verdify-green-800 hover:text-verdify-gold-600 transition-colors"
    >
      <User class="w-4 h-4 text-verdify-gold-600" />
      <span>Войти</span>
    </button>
  );
}
