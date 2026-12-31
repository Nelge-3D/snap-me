// Icônes au trait, dessinées en code : rien à télécharger.
const TRAITS = {
  camera: "M4 8h3l1.6-2.4h6.8L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8ZM15.7 13.6a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0Z",
  accueil: "M3.5 11 12 4l8.5 7M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5",
  carnet: "M6.5 4h11v16.5L12 16.2l-5.5 4.3V4Z",
  reviser: "M12 5 2.5 9.5 12 14l9.5-4.5L12 5ZM6.5 11.5V16c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4v-4.5",
  progres: "M5 20v-6M12 20V9M19 20V4",
  eclair: "M13.5 2.5 5 13.5h6l-1 8 8.5-11.5h-6l1-7.5Z",
  cible: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 12h.01",
  livre: "M12 6.5C10 5 7 4.5 3.5 4.7v13.8c3.5-.2 6.5.3 8.5 1.8 2-1.5 5-2 8.5-1.8V4.7C17 4.5 14 5 12 6.5ZM12 6.5v13.8",
  horloge: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5.3l3.3 2",
  avance: "m5 6 6 6-6 6M13 6l6 6-6 6",
  suite: "m9 5 7 7-7 7",
  retour: "m15 5-7 7 7 7",
  son: "M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4",
  recherche: "M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM16 16l4.5 4.5",
  coeur: "M12 20S3.5 15 3.5 9.2A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.2C20.5 15 12 20 12 20Z",
  corbeille: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13M10.2 11v5.5M13.8 11v5.5",
  cadenas: "M6 11h12v9H6v-9ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  exemple: "M4 5h16v11.5H10L6 20v-3.5H4V5ZM8 9.3h8M8 12.5h5",
  valide: "m5 12.5 4.5 4.5L19 7.5",
  croix: "m6 6 12 12M18 6 6 18",
} as const;

export type NomIcone = keyof typeof TRAITS;

export function Icone({ nom, className = "h-6 w-6", plein = false }: { nom: NomIcone; className?: string; plein?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={plein ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d={TRAITS[nom]} />
    </svg>
  );
}
