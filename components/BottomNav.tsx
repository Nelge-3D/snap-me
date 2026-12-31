"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icone, type NomIcone } from "@/components/Icons";
import { Wordmark } from "@/components/Wordmark";
import { couperSons } from "@/lib/sons";
import { demanderAccueil, proposerPhoto } from "@/lib/photoEnAttente";

const ONGLETS: { href: string; label: string; icone: NomIcone }[] = [
  { href: "/app", label: "Accueil", icone: "accueil" },
  { href: "/app/carnet", label: "Carnet", icone: "carnet" },
  { href: "/app/reviser", label: "Réviser", icone: "reviser" },
  { href: "/app/progres", label: "Progrès", icone: "progres" },
];

/** En bas sur téléphone, à gauche sur ordinateur. */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  const onglet = ({ href, label, icone }: (typeof ONGLETS)[number]) => {
    const actif = href === pathname;
    return (
      <Link
        key={href}
        href={href}
        onClick={() => {
          couperSons();
          if (href === "/app") demanderAccueil();
        }}
        aria-current={actif ? "page" : undefined}
        className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-xs transition-colors lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${
          actif ? "font-bold text-second lg:bg-second-soft" : "font-medium text-foreground hover:text-second"
        }`}
      >
        <Icone nom={icone} plein={actif && icone !== "progres"} />
        {label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Navigation de l'application"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:inset-y-0 lg:right-auto lg:w-60 lg:border-r lg:border-t-0 lg:p-5"
    >
      <Link href="/" className="mb-8 hidden px-4 pt-3 lg:block" aria-label="Snap Me, page de présentation">
        <Wordmark className="text-3xl" />
      </Link>
      <div className="mx-auto flex w-full max-w-md items-center px-2 py-2 lg:max-w-none lg:flex-col lg:items-stretch lg:gap-2 lg:p-0">
        {ONGLETS.slice(0, 2).map(onglet)}
        <label className="group relative mx-1 flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center gap-3 rounded-full bg-accent text-accent-foreground shadow-md shadow-accent/20 transition active:scale-95 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground lg:order-first lg:mx-0 lg:mb-4 lg:w-full lg:rounded-2xl">
          <Icone nom="camera" className="h-7 w-7" />
          <span className="sr-only lg:not-sr-only lg:whitespace-nowrap lg:text-[0.95rem] lg:font-bold">Prendre une photo</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const photo = e.target.files?.[0];
              e.target.value = "";
              if (!photo) return;
              proposerPhoto(photo);
              if (pathname !== "/app") router.push("/app");
            }}
          />
        </label>
        {ONGLETS.slice(2).map(onglet)}
      </div>
    </nav>
  );
}
