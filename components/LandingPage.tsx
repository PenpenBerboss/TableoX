'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { AppView, SubscriptionPlan } from '@/store/useStore';
import BrandLogo from '@/components/BrandLogo';
import DishImage from '@/components/DishImage';
import RoleIllustration from '@/components/RoleIllustrations';
import AppScreenPreview from '@/components/AppScreenPreview';
import ReservationModal from '@/components/ReservationModal';
import InstitutionOnboardingModal from '@/components/InstitutionOnboardingModal';

const RestaurantFloor3D = dynamic(() => import('@/components/RestaurantFloor3D'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] sm:h-[520px] w-full rounded-2xl bg-white border border-[#ECE8E3] flex flex-col items-center justify-center gap-3 text-[#CA6E20]">
      <i className="fa-solid fa-layer-group text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-[#6B5B50]">Chargement du plan 3D…</span>
    </div>
  ),
});

const Table3DViewer = dynamic(() => import('@/components/Table3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] sm:h-[460px] w-full rounded-2xl bg-white border border-[#ECE8E3] flex flex-col items-center justify-center gap-3 text-[#CA6E20]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-[#6B5B50]">Chargement de la table 3D…</span>
    </div>
  ),
});

interface LandingPageProps {
  onSelectRole: (role: AppView) => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LandingPage({ onSelectRole }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingPlan, setOnboardingPlan] = useState<SubscriptionPlan>('pro');
  const [view3DMode, setView3DMode] = useState<'floor' | 'table'>('floor');
  const [demoSeats, setDemoSeats] = useState<number>(4);
  const [activeSegment, setActiveSegment] = useState<'single' | 'chain' | 'cloud' | 'hotel'>('single');
  const [previewTab, setPreviewTab] = useState<'client' | 'server' | 'kitchen' | 'admin'>('client');
  const [contactForm, setContactForm] = useState({ name: '', establishment: '', phone: '', email: '' });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const segments = {
    single: {
      title: 'Restaurants & Bistros',
      description: 'Tablettes clients privées, envoi direct cuisine et facturation QR.',
      highlights: [
        'Menu visuel avec options et accompagnements',
        'Confidentialité totale par table',
        'Mobile Money, Carte & Espèces',
      ],
      metric: '+38%',
      metricLabel: 'rotation des tables',
      image: '/images/solution_restaurant_dining.jpg',
    },
    chain: {
      title: 'Chaînes Multi-sites',
      description: 'Pilotez vos établissements et vos cartes depuis un seul espace.',
      highlights: [
        'Catalogue et prix synchronisés',
        'Rôles Admin, Serveur, Cuisine & Caisse',
        'Facturation multi-devises africaines',
      ],
      metric: '4x',
      metricLabel: 'moins d’erreurs de commande',
      image: '/images/solution_multi_chain.jpg',
    },
    cloud: {
      title: 'Cantines & Dark Kitchens',
      description: 'Tickets KOT/BOT séparés et suivi des stocks en temps réel.',
      highlights: [
        'Sur place, à emporter et livraison',
        'Chronomètre live sur chaque ticket',
        'QR codes par table ou comptoir',
      ],
      metric: '-25%',
      metricLabel: 'temps de préparation',
      image: '/images/solution_dark_kitchen.jpg',
    },
    hotel: {
      title: 'Hôtels & Lounges',
      description: 'Une expérience soignée en salle, terrasse, VIP et room service.',
      highlights: [
        'Zones personnalisées et plan 3D',
        'Attribution au serveur libre',
        'Reçus TVA et QR code prêts à imprimer',
      ],
      metric: '0%',
      metricLabel: 'commission prélevée',
      image: '/images/solution_hotel_lounge.jpg',
    },
  };

  const previews: Record<
    typeof previewTab,
    { label: string; icon: string; title: string; desc: string; role: AppView; cta: string }
  > = {
    client: {
      label: 'Client',
      icon: 'fa-solid fa-tablet-screen-button',
      title: 'Commande privée sur tablette',
      desc: 'Choix de table en 3D, menu clair et paiement direct sans voir les autres clients.',
      role: 'client',
      cta: 'Tester l’espace client',
    },
    server: {
      label: 'Serveur',
      icon: 'fa-solid fa-bell-concierge',
      title: 'Coordination fluide en salle',
      desc: 'Réception automatique des plats prêts et encaissement rapide à table.',
      role: 'server',
      cta: 'Ouvrir l’espace serveur',
    },
    kitchen: {
      label: 'Cuisine',
      icon: 'fa-solid fa-fire-burner',
      title: 'Écran cuisine KOT / BOT',
      desc: 'Tickets classés par table avec chronos et alerte immédiate aux serveurs.',
      role: 'kitchen',
      cta: 'Ouvrir la cuisine',
    },
    admin: {
      label: 'Admin',
      icon: 'fa-solid fa-sliders',
      title: 'TVA, devises & QR codes',
      desc: 'Paramétrez vos taxes, devises africaines, équipes et reçus en quelques clics.',
      role: 'admin',
      cta: 'Ouvrir l’admin',
    },
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.establishment.trim() || !contactForm.email.includes('@')) {
      setFormError('Renseignez votre nom, votre établissement et une adresse e-mail valide.');
      return;
    }
    setFormError('');
    setFormSubmitted(true);
  };

  const currentSegment = segments[activeSegment];
  const currentPreview = previews[previewTab];

  return (
    <div className="min-h-screen bg-white text-[#231A14] flex flex-col">
      <div className="brand-accent-bar h-1 w-full sticky top-0 z-50" aria-hidden="true" />

      {/* Minimal Header : pure white, essential links only */}
      <header className="sticky top-1 z-40 bg-white border-b border-[#ECE8E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <BrandLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-[#6B5B50]">
            <a href="#tables-3d" className="hover:text-[#CA6E20] transition-colors whitespace-nowrap">
              Plan 3D
            </a>
            <a href="#tarifs" className="hover:text-[#CA6E20] transition-colors whitespace-nowrap">
              Tarifs
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOnboardingPlan('pro');
                setOnboardingOpen(true);
              }}
              className="btn-split-outline hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5DDD5] bg-white text-[#231A14] text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-plus text-xs text-[#1E4E5F] transition-colors" aria-hidden="true" />
              <span>Créer mon espace</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="btn-split hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#CA6E20] text-white text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <span>Lancer la démo</span>
              <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 rounded-xl border border-[#ECE8E3] bg-white flex items-center justify-center text-[#231A14] cursor-pointer"
              aria-label="Menu"
            >
              <i className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="md:hidden overflow-hidden border-t border-[#ECE8E3] bg-white"
            >
              <div className="px-4 py-4 space-y-2">
                <a
                  href="#tables-3d"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-bold text-[#231A14] hover:bg-[#F7F4F0] hover:text-[#CA6E20] transition-colors"
                >
                  Plan 3D
                </a>
                <a
                  href="#tarifs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-bold text-[#231A14] hover:bg-[#F7F4F0] hover:text-[#CA6E20] transition-colors"
                >
                  Tarifs
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setOnboardingPlan('pro');
                    setOnboardingOpen(true);
                  }}
                  className="btn-split-outline w-full py-3 rounded-xl border border-[#E5DDD5] bg-white text-[#231A14] font-bold text-sm cursor-pointer"
                >
                  <span>Créer mon espace</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectRole('client');
                  }}
                  className="btn-split w-full py-3 rounded-xl bg-[#CA6E20] text-white font-bold text-sm cursor-pointer"
                >
                  <span>Lancer la démo</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* HERO : Pure white, airy, zero stat clutter */}
        <section className="relative bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                className="lg:col-span-6 space-y-5"
              >
                <h1 className="text-[clamp(2.25rem,4.2vw,3.6rem)] font-black text-[#231A14] leading-[1.06] tracking-tight [text-wrap:balance]">
                  Commandez, préparez et encaissez en un seul espace.
                </h1>

                <p className="text-base sm:text-lg text-[#6B5B50] leading-relaxed max-w-lg">
                  Salle en 3D, tablettes privées, cuisine en direct et facturation QR.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setReservationOpen(true)}
                    className="btn-split px-7 py-3.5 rounded-xl bg-[#CA6E20] text-white font-bold text-base inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                  >
                    <i className="fa-regular fa-calendar-check text-sm" aria-hidden="true" />
                    <span>Réserver une table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="btn-split-outline px-6 py-3.5 rounded-xl border border-[#E5DDD5] bg-white text-[#231A14] font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <i className="fa-solid fa-play text-xs text-[#CA6E20] transition-colors" aria-hidden="true" />
                    <span>Lancer la démo</span>
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.06, ease: EASE_OUT }}
                className="lg:col-span-6 flex items-center justify-center"
              >
                <img
                  src="/images/hero_reunion_cutout.png"
                  alt="Collaboration fluide sur la plateforme TableoX"
                  referrerPolicy="no-referrer"
                  className="w-full max-w-[660px] h-auto max-h-[430px] object-contain select-none"
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* PLAN ARCHITECTURAL 3D DU RESTAURANT (Featured right after Hero!) */}
        <section id="tables-3d" className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div className="max-w-xl">
                <p className="text-xs font-bold uppercase tracking-wider text-[#CA6E20] mb-2">
                  Expérience 3D
                </p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                  Votre établissement en 3D interactive
                </h2>
                <p className="text-[#6B5B50] mt-2">
                  Explorez la salle, la cuisine, la caisse ou cliquez sur une table libre.
                </p>
              </div>

              {/* Clean toggle between full cutaway architectural plan & single table configurator */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[#ECE8E3] bg-white shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => setView3DMode('floor')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                    view3DMode === 'floor'
                      ? 'bg-[#CA6E20] text-white'
                      : 'text-[#6B5B50] hover:text-[#231A14]'
                  }`}
                >
                  <i className="fa-solid fa-layer-group text-xs" aria-hidden="true" />
                  <span>Plan 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView3DMode('table')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                    view3DMode === 'table'
                      ? 'bg-[#CA6E20] text-white'
                      : 'text-[#6B5B50] hover:text-[#231A14]'
                  }`}
                >
                  <i className="fa-solid fa-cube text-xs" aria-hidden="true" />
                  <span>Table 3D</span>
                </button>
              </div>
            </div>

            {view3DMode === 'floor' ? (
              <div className="space-y-5">
                <RestaurantFloor3D
                  heightClass="h-[420px] sm:h-[540px]"
                  disableOccupied
                  onSelectTable={() => onSelectRole('client')}
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <p className="text-sm text-[#6B5B50]">
                    Faites pivoter la maquette et cliquez sur une table libre ou réservée pour commander.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="btn-split-petrol px-6 py-3 rounded-xl bg-[#1E4E5F] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Tester une commande</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-5">
                  <p className="text-sm text-[#6B5B50] leading-relaxed">
                    La table, les chaises et la tablette de commande s’ajustent instantanément selon le nombre de convives.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[2, 4, 6, 8].map((count) => {
                      const active = demoSeats === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setDemoSeats(count)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors cursor-pointer tabular-nums inline-flex items-center gap-2 ${
                            active
                              ? 'bg-[#CA6E20] text-white border-[#CA6E20]'
                              : 'bg-white text-[#231A14] border-[#ECE8E3] hover:border-[#CA6E20]'
                          }`}
                        >
                          <i className="fa-solid fa-chair text-xs" aria-hidden="true" />
                          <span>{count} pl.</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="btn-split-petrol px-6 py-3 rounded-xl bg-[#1E4E5F] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Tester avec une commande</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
                <div className="lg:col-span-8">
                  <Table3DViewer
                    seats={demoSeats}
                    tableLabel={`Table ${demoSeats} places`}
                    heightClass="h-[380px] sm:h-[460px]"
                    initialFinish="oak"
                    showControls
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ACCÈS AUX ESPACES : Crisp white cards, ultra-short labels */}
        <section id="espaces" className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl mb-10">
              <p className="text-xs font-bold uppercase tracking-wider text-[#CA6E20] mb-2">
                Espaces métiers
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                Un rôle clair pour chaque équipe
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {[
                {
                  role: 'client' as AppView,
                  title: 'Client',
                  subtitle: 'Tables 3D et commande privée.',
                  icon: 'fa-solid fa-tablet-screen-button',
                  accent: 'bg-[#CA6E20] text-white',
                  hoverBorder: 'hover:border-[#CA6E20]',
                },
                {
                  role: 'server' as AppView,
                  title: 'Serveur',
                  subtitle: 'Service salle et encaissement.',
                  icon: 'fa-solid fa-bell-concierge',
                  accent: 'bg-[#1E4E5F] text-white',
                  hoverBorder: 'hover:border-[#1E4E5F]',
                },
                {
                  role: 'kitchen' as AppView,
                  title: 'Cuisine',
                  subtitle: 'Tickets KOT / BOT en direct.',
                  icon: 'fa-solid fa-fire-burner',
                  accent: 'bg-[#231A14] text-[#EBC19B]',
                  hoverBorder: 'hover:border-[#231A14]',
                },
                {
                  role: 'cashier' as AppView,
                  title: 'Caisse',
                  subtitle: 'Mobile Money & réservations.',
                  icon: 'fa-solid fa-cash-register',
                  accent: 'bg-[#FFF0E6] text-[#C24F00]',
                  hoverBorder: 'hover:border-[#CA6E20]',
                },
                {
                  role: 'admin' as AppView,
                  title: 'Admin',
                  subtitle: 'Menu, TVA, devises & QR.',
                  icon: 'fa-solid fa-chart-pie',
                  accent: 'bg-[#FBF1E8] text-[#CA6E20]',
                  hoverBorder: 'hover:border-[#CA6E20]',
                },
                {
                  role: 'superadmin' as AppView,
                  title: 'Super Admin',
                  subtitle: 'Multi-sites & abonnements.',
                  icon: 'fa-solid fa-crown',
                  accent: 'bg-[#231A14] text-[#7BB8CC]',
                  hoverBorder: 'hover:border-[#1E4E5F]',
                },
              ].map((card, idx) => (
                <motion.button
                  key={card.role}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.32, delay: idx * 0.04, ease: EASE_OUT }}
                  whileHover={{ y: -3 }}
                  onClick={() => onSelectRole(card.role)}
                  className={`group text-left bg-white border border-[#ECE8E3] ${card.hoverBorder} rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-[0_18px_40px_-20px_rgba(35,26,20,0.16)] flex flex-col cursor-pointer`}
                >
                  <div className="h-36 w-full overflow-hidden border-b border-[#ECE8E3]">
                    <RoleIllustration role={card.role} />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className={`w-9 h-9 rounded-xl ${card.accent} flex items-center justify-center mb-3`}>
                      <i className={`${card.icon} text-sm`} aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-black text-[#231A14] mb-1">{card.title}</h3>
                    <p className="text-xs text-[#6B5B50] leading-relaxed flex-1">{card.subtitle}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#CA6E20] group-hover:gap-2.5 transition-all">
                      Ouvrir
                      <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* APERÇU INTERACTIF DES INTERFACES (Captured real UI previews preserved!) */}
        <section className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#CA6E20] mb-2">
                  Aperçu produit
                </p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                  Clair sur ordinateur, tablette et mobile
                </h2>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 border border-[#ECE8E3] bg-white rounded-xl self-start">
                {(Object.keys(previews) as Array<keyof typeof previews>).map((key) => {
                  const active = previewTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreviewTab(key)}
                      className={`relative px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
                        active ? 'text-white' : 'text-[#6B5B50] hover:text-[#231A14]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-preview-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 bg-[#CA6E20] rounded-lg"
                          aria-hidden="true"
                        />
                      )}
                      <i className={`${previews[key].icon} relative z-10 text-xs`} aria-hidden="true" />
                      <span className="relative z-10">{previews[key].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={previewTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-[#ECE8E3] rounded-2xl p-6 sm:p-8 bg-white"
              >
                <div className="lg:col-span-4 space-y-5">
                  <h3 className="text-2xl font-black text-[#231A14] leading-tight">
                    {currentPreview.title}
                  </h3>
                  <p className="text-[#6B5B50] leading-relaxed">{currentPreview.desc}</p>
                  <button
                    type="button"
                    onClick={() => onSelectRole(currentPreview.role)}
                    className="btn-split px-6 py-3 rounded-xl bg-[#CA6E20] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{currentPreview.cta}</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
                <div className="lg:col-span-8">
                  <div className="rounded-2xl overflow-hidden border border-[#ECE8E3] bg-white shadow-md aspect-[16/10]">
                    <AppScreenPreview mode={previewTab} />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* SOLUTIONS PAR SECTEUR (All 4 generated editorial photos preserved!) */}
        <section id="solutions" className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1E4E5F] mb-2">
                  Secteurs
                </p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                  Adapté à votre métier
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'single', label: 'Restaurants', icon: 'fa-solid fa-utensils' },
                  { key: 'chain', label: 'Multi-sites', icon: 'fa-solid fa-store' },
                  { key: 'cloud', label: 'Dark Kitchens', icon: 'fa-solid fa-kitchen-set' },
                  { key: 'hotel', label: 'Hôtels', icon: 'fa-solid fa-hotel' },
                ].map((seg) => (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => setActiveSegment(seg.key as typeof activeSegment)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer border ${
                      activeSegment === seg.key
                        ? 'bg-[#231A14] text-white border-[#231A14]'
                        : 'bg-white text-[#6B5B50] border-[#ECE8E3] hover:border-[#CA6E20] hover:text-[#CA6E20]'
                    }`}
                  >
                    <i className={`${seg.icon} text-xs`} aria-hidden="true" />
                    <span>{seg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSegment}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white rounded-2xl border border-[#ECE8E3] overflow-hidden"
              >
                <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between">
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-[#231A14]">{currentSegment.title}</h3>
                    <p className="text-[#6B5B50] mt-2.5 leading-relaxed">{currentSegment.description}</p>
                    <ul className="mt-6 space-y-2.5">
                      {currentSegment.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5 text-sm font-bold text-[#231A14]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#CA6E20] mt-2 shrink-0" aria-hidden="true" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-8 pt-5 border-t border-[#ECE8E3] flex items-center gap-3">
                    <span className="text-3xl font-black text-[#CA6E20] tabular-nums">{currentSegment.metric}</span>
                    <span className="text-sm text-[#6B5B50]">{currentSegment.metricLabel}</span>
                  </div>
                </div>
                <div className="lg:col-span-7 min-h-[260px]">
                  <DishImage
                    src={currentSegment.image}
                    alt={currentSegment.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* TÉMOIGNAGES : Structured Cameroonian hospitality reviews */}
        <section className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#CA6E20] mb-2">
                  Avis clients
                </p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                  Ce qu’en disent nos partenaires
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6B5B50]">
                <span className="inline-flex items-center gap-0.5 text-[#CA6E20]" aria-hidden="true">
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                </span>
                <span>4,9 / 5 sur les établissements déployés</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote:
                    'Nos clients passent commande sans attente et chaque table garde son intimité. En cuisine, les bons KOT/BOT restent parfaitement lisibles même aux heures de pointe.',
                  name: 'Estelle Mbarga',
                  role: 'Gérante · Le Bistro Akwa',
                  city: 'Douala',
                  metric: 'Service plus fluide',
                  initials: 'EM',
                },
                {
                  quote:
                    'Le plan de salle 3D et la carte interactive sur tablette donnent tout de suite une image haut de gamme. Nos serveurs savent instantanément quelles tables sont prêtes.',
                  name: 'Hervé Njoya',
                  role: 'Directeur · Terrace Lounge',
                  city: 'Yaoundé',
                  metric: 'Zéro oubli de table',
                  initials: 'HN',
                },
                {
                  quote:
                    'La configuration de la TVA, des devises en FCFA et des QR codes de tables nous a pris dix minutes. Le suivi caisse et les reçus imprimés sont impeccables.',
                  name: 'Sandrine Kamga',
                  role: 'Responsable · Hôtel Kora',
                  city: 'Kribi',
                  metric: 'Déploiement en 10 min',
                  initials: 'SK',
                },
              ].map((t) => (
                <figure
                  key={t.name}
                  className="bg-[#FBF9F6] border border-[#ECE8E3] hover:border-[#E3BA93] transition-colors rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-1 text-[#CA6E20] text-xs" aria-label="Note 5 sur 5">
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#ECE8E3] text-[11px] font-bold text-[#1E4E5F]">
                        {t.metric}
                      </span>
                    </div>

                    <i className="fa-solid fa-quote-left text-[#CA6E20]/25 text-xl mb-2.5 block" aria-hidden="true" />
                    <blockquote className="text-sm text-[#231A14] leading-relaxed font-medium">
                      {t.quote}
                    </blockquote>
                  </div>

                  <figcaption className="pt-4 border-t border-[#EDE6DE] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-[#CA6E20] text-white text-xs font-black inline-flex items-center justify-center shrink-0">
                        {t.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-[#231A14] truncate">{t.name}</p>
                        <p className="text-xs text-[#6B5B50] truncate">
                          {t.role} · {t.city}
                        </p>
                      </div>
                    </div>
                    <i
                      className="fa-solid fa-circle-check text-[#1E4E5F] text-sm shrink-0"
                      title="Client vérifié"
                      aria-hidden="true"
                    />
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* TARIFS : Crisp white & dark featured card, uniform split buttons */}
        <section id="tarifs" className="py-16 lg:py-22 bg-white border-b border-[#ECE8E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-12">
              <p className="text-xs font-bold uppercase tracking-wider text-[#CA6E20] mb-2">
                Tarifs
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                Simple et sans commission
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {[
                {
                  name: 'Essentiel',
                  price: '0 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Démarrer',
                  features: ['5 tables actives', 'Plan & tables 3D', 'Écran cuisine KDS'],
                },
                {
                  name: 'Pro',
                  price: '19 000 FCFA',
                  period: '/ mois',
                  featured: true,
                  cta: 'Choisir Pro',
                  features: ['Tables illimitées', 'Attribution auto serveurs', 'TVA, devises & QR codes', 'Support 7j/7'],
                },
                {
                  name: 'Entreprise',
                  price: '39 000 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Nous contacter',
                  features: ['Multi-établissements', 'Rapports avancés', 'Accompagnement dédié'],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl p-7 flex flex-col justify-between ${
                    plan.featured
                      ? 'bg-[#231A14] text-white border border-[#231A14] shadow-xl relative overflow-hidden'
                      : 'bg-white text-[#231A14] border border-[#ECE8E3]'
                  }`}
                >
                  {plan.featured && (
                    <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-black">{plan.name}</h3>
                      {plan.featured && <span className="text-xs font-bold text-[#7BB8CC]">Recommandé</span>}
                    </div>
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="text-3xl font-black tabular-nums">{plan.price}</span>
                      <span className={`text-sm ${plan.featured ? 'text-white/65' : 'text-[#6B5B50]'}`}>
                        {plan.period}
                      </span>
                    </div>
                    <ul className="mt-6 space-y-2.5 pt-6 border-t border-current/10">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm">
                          <i
                            className={`fa-solid fa-check text-xs ${plan.featured ? 'text-[#7BB8CC]' : 'text-[#CA6E20]'}`}
                            aria-hidden="true"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setOnboardingPlan(
                        plan.name === 'Essentiel' ? 'essentiel' : plan.name === 'Entreprise' ? 'entreprise' : 'pro'
                      );
                      setOnboardingOpen(true);
                    }}
                    className={`mt-8 w-full py-3 rounded-xl font-bold text-sm cursor-pointer ${
                      plan.featured
                        ? 'btn-split bg-[#CA6E20] text-white'
                        : 'btn-split-outline border border-[#E5DDD5] bg-white text-[#231A14]'
                    }`}
                  >
                    <span>{plan.cta}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="py-16 lg:py-22 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1E4E5F]">Contact</p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#231A14] tracking-tight">
                  Lancez votre établissement
                </h2>
                <div className="space-y-3 pt-2 text-sm font-bold text-[#231A14]">
                  <p className="flex items-center gap-3 tabular-nums">
                    <i className="fa-solid fa-phone text-[#CA6E20] w-5 text-center" aria-hidden="true" />
                    <a href="tel:+237692303995" className="hover:text-[#CA6E20] transition-colors">
                      +237 692303995
                    </a>
                  </p>
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-envelope text-[#CA6E20] w-5 text-center" aria-hidden="true" />
                    <a href="mailto:contact@icigsarl.com" className="hover:text-[#CA6E20] transition-colors">
                      contact@icigsarl.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-[#ECE8E3] rounded-2xl p-6 sm:p-8">
                {formSubmitted ? (
                  <div className="py-8 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[#E8F1F4] text-[#1E4E5F] inline-flex items-center justify-center text-xl">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-black text-[#231A14]">Demande reçue</h3>
                    <p className="text-sm text-[#6B5B50]">
                      Merci {contactForm.name}. Notre équipe vous contactera très vite.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setContactForm({ name: '', establishment: '', phone: '', email: '' });
                      }}
                      className="btn-split-outline px-5 py-2.5 rounded-xl border border-[#E5DDD5] bg-white text-sm font-bold text-[#231A14] cursor-pointer"
                    >
                      <span>Nouvelle demande</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        id="lead-name"
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="Nom complet"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#ECE8E3] focus:border-[#CA6E20] focus:ring-2 focus:ring-[#CA6E20]/15 outline-none text-sm"
                      />
                      <input
                        id="lead-est"
                        type="text"
                        value={contactForm.establishment}
                        onChange={(e) => setContactForm({ ...contactForm, establishment: e.target.value })}
                        placeholder="Établissement"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#ECE8E3] focus:border-[#CA6E20] focus:ring-2 focus:ring-[#CA6E20]/15 outline-none text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        id="lead-phone"
                        type="tel"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        placeholder="Téléphone (+237...)"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#ECE8E3] focus:border-[#CA6E20] focus:ring-2 focus:ring-[#CA6E20]/15 outline-none text-sm"
                      />
                      <input
                        id="lead-email"
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="E-mail professionnel"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#ECE8E3] focus:border-[#CA6E20] focus:ring-2 focus:ring-[#CA6E20]/15 outline-none text-sm"
                      />
                    </div>

                    {formError && (
                      <p className="text-sm font-bold text-[#D1435B] flex items-center gap-2">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="btn-split w-full py-3.5 rounded-xl bg-[#CA6E20] text-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <i className="fa-solid fa-paper-plane text-xs" aria-hidden="true" />
                      <span>Demander une démo</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer with Back-to-Top action */}
      <footer className="bg-white border-t border-[#ECE8E3] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <p className="text-xs text-[#6B5B50] text-center">
            © {new Date().getFullYear()} TableoX · +237 692303995 · contact@icigsarl.com
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="btn-split-outline px-4 py-2 rounded-xl border border-[#E5DDD5] bg-white text-xs font-bold text-[#231A14] inline-flex items-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-arrow-up text-[11px]" aria-hidden="true" />
            <span>Revenir en haut</span>
          </button>
        </div>
      </footer>

      {reservationOpen && (
        <ReservationModal
          onClose={() => setReservationOpen(false)}
          onUseNow={() => {
            setReservationOpen(false);
            onSelectRole('client');
          }}
        />
      )}

      {onboardingOpen && (
        <InstitutionOnboardingModal
          defaultPlan={onboardingPlan}
          onClose={() => setOnboardingOpen(false)}
          onCreated={() => onSelectRole('admin')}
        />
      )}
    </div>
  );
}
