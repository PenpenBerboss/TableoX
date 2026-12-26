import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F6F7FC] text-[#14162B] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full bg-white border border-[#E2E5F0] rounded-2xl p-8 text-center space-y-5 shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-[#EEF0FF] text-[#474AF0] inline-flex items-center justify-center text-xl mx-auto">
          <i className="fa-solid fa-compass" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F9B8E]">Erreur 404</p>
          <h1 className="text-2xl font-extrabold text-[#14162B]">Page introuvable</h1>
          <p className="text-sm text-[#5A607F] leading-relaxed">
            L’espace ou la ressource demandée n’existe pas ou a été déplacée.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-sm font-semibold transition-colors"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Retour à l’accueil TableoX</span>
        </Link>
      </div>
    </div>
  );
}
