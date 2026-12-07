import { OWNER } from "@/lib/config";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 space-y-1 px-4 text-center text-sm text-[#444]">
      <p>
        <a href="/privacy" className="underline">गोपनीयता / Privacy</a>
        <span aria-hidden="true"> · </span>
        <a href={OWNER.portfolioUrl} target="_blank" rel="noopener noreferrer" className="underline">
          Portfolio: {OWNER.portfolioLabel}
        </a>
      </p>
      <p>© {year} {OWNER.name}. All rights reserved.</p>
    </footer>
  );
}
