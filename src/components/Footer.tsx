import TourButton from './TourButton';
import { profile } from '@/lib/content';

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 font-mono text-[11px] uppercase tracking-widest text-mute md:flex-row md:items-center md:justify-between md:px-8">
        <p>© {new Date().getFullYear()} {profile.name} · {profile.role} · {profile.location}</p>
        <p>
          <TourButton className="hover:text-acid">Replay build tour</TourButton> · <a href="/build-film" className="hover:text-acid">Build film</a> · <a href="/build-trace" className="hover:text-acid">Agent run</a> · <a href="#home" className="text-paper hover:text-acid">Back to top ↑</a>
        </p>
      </div>
    </footer>
  );
}
