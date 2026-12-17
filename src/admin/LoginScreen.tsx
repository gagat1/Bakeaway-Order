import { FormEvent, useState } from 'react';
import { LogIn } from 'lucide-react';
import { signIn } from '../lib/adminApi';
import { Field, inputClass, primaryButton } from './ui';

export function LoginScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const session = await signIn(email.trim(), password);
      if (!session.isAdmin) {
        setError('Akun ini belum terdaftar sebagai admin.');
        return;
      }
      onSignedIn();
    } catch (err) {
      setError(
        err instanceof Error && /invalid/i.test(err.message)
          ? 'Email atau password salah.'
          : err instanceof Error
            ? err.message
            : 'Gagal masuk.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F6FC] px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-[25px] bg-[#EFEBF8] p-6 sm:p-8"
      >
        <div className="flex flex-col items-center gap-3 rounded-[20px] bg-[#5B56A3] px-6 py-6">
          <img
            src="/assets/aistudio/logo-bakeaway_d03f7d67.png"
            alt="Bakeawayy Cake"
            className="h-9 w-auto object-contain"
          />
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/85">
            Admin
          </span>
        </div>

        <Field label="Email" htmlFor="admin-email" required>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Password" htmlFor="admin-password" required>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>

        {error && <p className="text-xs font-medium text-[#6B2E78]">{error}</p>}

        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>{busy ? 'Masuk…' : 'Masuk'}</span>
        </button>
      </form>
    </div>
  );
}
