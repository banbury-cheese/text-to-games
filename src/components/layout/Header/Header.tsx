'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/common/Button';
import styles from './Header.module.scss';

export function Header() {
  const router = useRouter();
  const { user, setUser, isAuthenticated } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    // Get initial session
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [setUser]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    router.push('/');
  };

  return (
    <header className={styles.header}>
      <div className={styles.header__container}>
        <Link href="/" className={styles.header__logo}>
          Text to Games
        </Link>

        <nav className={styles.header__nav}>
          {isAuthenticated ? (
            <>
              <Link href="/dashboard" className={styles.header__link}>
                Dashboard
              </Link>
              <Link href="/upload" className={styles.header__link}>
                Upload
              </Link>
              <div className={styles.header__user}>
                <button
                  className={styles.header__avatar}
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  aria-label="User menu"
                >
                  {user?.email?.[0].toUpperCase()}
                </button>
                {isMenuOpen && (
                  <div className={styles.header__menu}>
                    <span className={styles.header__email}>{user?.email}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSignOut}
                      fullWidth
                    >
                      Sign Out
                    </Button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={styles.header__link}>
                Sign In
              </Link>
              <Button
                size="sm"
                onClick={() => router.push('/signup')}
              >
                Get Started
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
