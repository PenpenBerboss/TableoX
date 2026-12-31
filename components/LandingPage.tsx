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
    <div className="h-[400px] sm:h-[500px] w-full rounded-2xl bg-[#F5F6FC] border border-[#E4E7F2] flex flex-col items-center justify-center gap-3 text-[#474AF0]">
      <i className="fa-solid fa-layer-group text-2xl" aria-hidden="true" />
      <span className="text-sm font-semibold text-[#5A607F]">Chargement du plan 3D…</span>
    </div>
  ),
});

const Table3DViewer = dynamic(() => import('@/components/Table3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[360px] sm:h-[440px] w-full rounded-2xl bg-[#F5F6FC] border border-[#E4E7F2] flex flex-col items-center justify-center gap-3 text-[#474AF0]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-semibold text-[#5A607F]">Chargement de la table 3D…</span>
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
  const [activeSegment, setActiveSegment] = useState<'single' | 'wine_cellar' | 'chain' | 'cloud' | 'hotel'>('single');
  const [previewTab, setPreviewTab] = useState<'client' | 'server' | 'kitchen' | 'admin'>('client');
  const [contactForm, setContactForm] = useState({ name: '', establishment: '', phone: '', email: '' });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const workflowSteps = [
    {
      num: '01',
      icon: 'fa-solid fa-layer-group',
      title: 'Configurez votre salle et votre carte',
      description:
        'Importez vos plats, définissez vos prix en FCFA, organisez vos zones en 3D et générez les QR codes par table.',
    },
    {
      num: '02',
      icon: 'fa-solid fa-tablet-screen-button',
      title: 'Vos clients commandent en toute confidentialité',
      description:
        'Sur tablette ou mobile, chaque table parcourt le menu visuel, ajoute ses options et valide sans voir les autres clients.',
    },
    {
      num: '03',
      icon: 'fa-solid fa-fire-burner',
      title: 'Cuisine, serveurs et caisse synchronisés',
      description:
        'Les tickets KOT/BOT partent en cuisine, les serveurs sont alertés dès qu’un plat est prêt et l’encaissement reste immédiat.',
    },
  ];

  const roleCards = [
    {
      role: 'client' as AppView,
      title: 'Client',
      subtitle: 'Choix de table en 3D, menu visuel et commande privée.',
      icon: 'fa-solid fa-tablet-screen-button',
      accent: 'bg-[#474AF0] text-white',
      hoverBorder: 'hover:border-[#474AF0]',
    },
    {
      role: 'server' as AppView,
      title: 'Serveur',
      subtitle: 'Suivi fluide de la salle, alertes plats prêts et encaissement.',
      icon: 'fa-solid fa-bell-concierge',
      accent: 'bg-[#0F9B8E] text-white',
      hoverBorder: 'hover:border-[#0F9B8E]',
    },
    {
      role: 'kitchen' as AppView,
      title: 'Cuisine',
      subtitle: 'Écran mur et tablette de validation des tickets KOT / BOT.',
      icon: 'fa-solid fa-fire-burner',
      accent: 'bg-[#14162B] text-[#BFC2FC]',
      hoverBorder: 'hover:border-[#14162B]',
    },
    {
      role: 'cashier' as AppView,
      title: 'Caisse',
      subtitle: 'Paiements Mobile Money, espèces, carte et réservations.',
      icon: 'fa-solid fa-cash-register',
      accent: 'bg-[#E8EAFF] text-[#2F32C7]',
      hoverBorder: 'hover:border-[#474AF0]',
    },
    {
      role: 'admin' as AppView,
      title: 'Admin',
      subtitle: 'Gestion de la carte, TVA, devises, logos et QR codes.',
      icon: 'fa-solid fa-chart-pie',
      accent: 'bg-[#EEF0FF] text-[#474AF0]',
      hoverBorder: 'hover:border-[#474AF0]',
    },
    {
      role: 'superadmin' as AppView,
      title: 'Super Admin',
      subtitle: 'Pilotage multi-établissements et suivi des abonnements.',
      icon: 'fa-solid fa-crown',
      accent: 'bg-[#14162B] text-[#5EDAD0]',
      hoverBorder: 'hover:border-[#0F9B8E]',
    },
  ];

  const segments = {
    single: {
      title: 'Restaurants & Bistros',
      description: 'Tablettes clients privées, envoi direct en cuisine et facturation QR claire.',
      highlights: [
        'Menu visuel avec options et accompagnements',
        'Confidentialité totale par table',
        'Mobile Money, Carte & Espèces',
      ],
      metric: '+38%',
      metricLabel: 'rotation des tables',
      image: '/images/solution_restaurant_dining.jpg',
    },
    wine_cellar: {
      title: 'Caves à vin & Spiritueux',
      description: 'Présentez vos grands crus, millésimes et whiskies rares avec fiches de dégustation et service à table.',
      highlights: [
        'Cartes vins, champagnes & whiskies illustrées',
        'Service au verre, à la bouteille ou carafage',
        'Suivi en direct du stock de cave et des salons',
      ],
      metric: '100%',
      metricLabel: 'maîtrise des millésimes',
      image: '/images/solution_wine_cellar.jpg',
    },
    chain: {
      title: 'Chaînes Multi-sites',
      description: 'Pilotez vos établissements, équipes et cartes depuis un espace centralisé.',
      highlights: [
        'Catalogue et tarifs synchronisés',
        'Rôles Admin, Serveur, Cuisine & Caisse',
        'Facturation multi-devises africaines',
      ],
      metric: '4x',
      metricLabel: 'moins d’erreurs de commande',
      image: '/images/solution_multi_chain.jpg',
    },
    cloud: {
      title: 'Cantines & Dark Kitchens',
      description: 'Tickets KOT/BOT séparés et suivi des commandes en temps réel.',
      highlights: [
        'Sur place, à emporter et livraison',
        'Chronomètre en direct sur chaque ticket',
        'QR codes par comptoir ou zone',
      ],
      metric: '-25%',
      metricLabel: 'temps de préparation',
      image: '/images/solution_dark_kitchen.jpg',
    },
    hotel: {
      title: 'Hôtels & Lounges',
      description: 'Une expérience soignée en salle, terrasse, espace VIP et room service.',
      highlights: [
        'Zones personnalisées et plan 3D',
        'Attribution au serveur disponible',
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
      desc: 'Choix de table en 3D, menu lisible et validation directe sans interférer avec les autres tables.',
      role: 'client',
      cta: 'Tester l’espace client',
    },
    server: {
      label: 'Serveur',
      icon: 'fa-solid fa-bell-concierge',
      title: 'Coordination fluide en salle',
      desc: 'Réception automatique des plats prêts, gestion des tables réservées et encaissement rapide.',
      role: 'server',
      cta: 'Ouvrir l’espace serveur',
    },
    kitchen: {
      label: 'Cuisine',
      icon: 'fa-solid fa-fire-burner',
      title: 'Écran cuisine KOT / BOT',
      desc: 'Affichage mur ou tablette de validation, tickets chronométrés et alerte immédiate aux serveurs.',
      role: 'kitchen',
      cta: 'Ouvrir la cuisine',
    },
    admin: {
      label: 'Admin',
      icon: 'fa-solid fa-sliders',
      title: 'TVA, devises & QR codes',
      desc: 'Paramétrez vos taxes, devises africaines, logos d’établissement, équipes et reçus en quelques clics.',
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
    <div className="min-h-screen bg-white text-[#14162B] flex flex-col">
      <div className="brand-accent-bar h-1 w-full sticky top-0 z-50" aria-hidden="true" />

      {/* Header : Crisp white, balanced navigation, generous side margins */}
      <header className="sticky top-1 z-40 bg-white border-b border-[#E4E7F2]">
        <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16 h-16 flex items-center justify-between gap-8">
          <div className="shrink-0">
            <BrandLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#5A607F]">
            <a href="#fonctionnement" className="hover:text-[#474AF0] transition-colors whitespace-nowrap">
              Fonctionnement
            </a>
            <a href="#tables-3d" className="hover:text-[#474AF0] transition-colors whitespace-nowrap">
              Plan 3D
            </a>
            <a href="#solutions" className="hover:text-[#474AF0] transition-colors whitespace-nowrap">
              Solutions
            </a>
            <a href="#tarifs" className="hover:text-[#474AF0] transition-colors whitespace-nowrap">
              Tarifs
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOnboardingPlan('pro');
                setOnboardingOpen(true);
              }}
              className="btn-split-outline hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D8DCEB] bg-white text-[#14162B] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <i className="fa-solid fa-plus text-xs text-[#0F9B8E] transition-colors" aria-hidden="true" />
              <span>Créer mon espace</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="btn-split hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#474AF0] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>Lancer la démo</span>
              <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 rounded-xl border border-[#E4E7F2] bg-white flex items-center justify-center text-[#14162B] cursor-pointer"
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
              className="md:hidden overflow-hidden border-t border-[#E4E7F2] bg-white"
            >
              <div className="px-6 py-5 space-y-2">
                <a
                  href="#fonctionnement"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-semibold text-[#14162B] hover:bg-[#F5F6FC] hover:text-[#474AF0] transition-colors"
                >
                  Fonctionnement
                </a>
                <a
                  href="#tables-3d"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-semibold text-[#14162B] hover:bg-[#F5F6FC] hover:text-[#474AF0] transition-colors"
                >
                  Plan 3D
                </a>
                <a
                  href="#solutions"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-semibold text-[#14162B] hover:bg-[#F5F6FC] hover:text-[#474AF0] transition-colors"
                >
                  Solutions
                </a>
                <a
                  href="#tarifs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg font-semibold text-[#14162B] hover:bg-[#F5F6FC] hover:text-[#474AF0] transition-colors"
                >
                  Tarifs
                </a>
                <div className="pt-3 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setOnboardingPlan('pro');
                      setOnboardingOpen(true);
                    }}
                    className="btn-split-outline w-full py-3 rounded-xl border border-[#D8DCEB] bg-white text-[#14162B] font-semibold text-sm cursor-pointer"
                  >
                    <span>Créer mon espace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSelectRole('client');
                    }}
                    className="btn-split w-full py-3 rounded-xl bg-[#474AF0] text-white font-semibold text-sm cursor-pointer"
                  >
                    <span>Lancer la démo</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* 1. HERO : Full remaining viewport height below header with muted looping background video */}
        <section className="hero-viewport relative overflow-hidden bg-[#101326] min-h-[520px] flex items-center">
          <img
            src="/images/hero_mboaeats_dining_1798203858387.jpg"
            alt="Salle de restaurant TableoX"
            aria-hidden="true"
            className="legacy-hero-poster hidden absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
          <video
            src="/images/1791186230902_indxr6_Chaotic-Italian-Restaurant-3D-Animation.mp4"
            poster="/images/hero_mboaeats_dining_1798203858387.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />

          {/* Warm espresso scrim for crisp legibility while preserving the vivid 3D scene */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0C0E1E]/82 via-[#0C0E1E]/58 to-[#0C0E1E]/28 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0C0E1E]/55 via-transparent to-[#0C0E1E]/20 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 lg:px-16 w-full py-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className="max-w-xl space-y-6 text-center sm:text-left mx-auto sm:mx-0"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A3A6FF]">
                Plateforme de gestion pour la restauration
              </p>

              <h1 className="text-[clamp(2rem,3.6vw,3.15rem)] font-extrabold text-white leading-[1.12] tracking-tight [text-wrap:balance]">
                Commandez, préparez et encaissez depuis un seul espace.
              </h1>

              <p className="text-sm sm:text-base text-[#E4E7F5] leading-relaxed max-w-lg mx-auto sm:mx-0">
                Centralisez la salle en 3D, les tablettes clients privées, l’écran cuisine en direct et la facturation QR sans alourdir votre service.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReservationOpen(true)}
                  className="btn-split w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#474AF0] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shadow-lg"
                >
                  <i className="fa-regular fa-calendar-check text-sm" aria-hidden="true" />
                  <span>Réserver une table</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRole('client')}
                  className="btn-split-outline w-full sm:w-auto px-6 py-3.5 rounded-xl border border-white/40 bg-white text-[#14162B] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-lg"
                >
                  <i className="fa-solid fa-play text-xs text-[#474AF0] transition-colors" aria-hidden="true" />
                  <span>Lancer la démo</span>
                </button>
              </div>
            </motion.div>
          </div>

          <a
            href="#fonctionnement"
            aria-label="Découvrir le fonctionnement"
            className="hidden sm:inline-flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-10 h-10 rounded-full border border-white/30 bg-[#0C0E1E]/35 text-white/90 hover:bg-[#474AF0] hover:border-[#474AF0] items-center justify-center transition-colors"
          >
            <i className="fa-solid fa-chevron-down text-xs" aria-hidden="true" />
          </a>
        </section>

        {/* 2. COMMENT ÇA MARCHE : Calm 3-step horizontal flow on soft warm surface */}
        <section id="fonctionnement" className="bg-[#F5F6FC] border-y border-[#E4E7F2] py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-14 sm:mb-16 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Comment ça marche
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Un flux simple de la table jusqu’à l’addition
              </h2>
              <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                Trois étapes suffisent pour connecter vos clients, votre salle et votre cuisine en temps réel.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
              {workflowSteps.map((step, idx) => (
                <div
                  key={step.num}
                  className={`flex flex-col space-y-4 ${
                    idx > 0 ? 'md:border-l md:border-[#D8DCEB] md:pl-10 lg:pl-12' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#474AF0] tabular-nums">{step.num}</span>
                    <span className="w-10 h-10 rounded-xl bg-white border border-[#E4E7F2] text-[#0F9B8E] inline-flex items-center justify-center text-sm">
                      <i className={step.icon} aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#14162B] leading-snug">{step.title}</h3>
                  <p className="text-sm text-[#5A607F] leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. ESPACES MÉTIERS : Spacious 2x3 grid (no cramped 6-across strip) */}
        <section id="espaces" className="bg-white py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-14 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Espaces métiers
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Un rôle clair pour chaque membre de l’équipe
              </h2>
              <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                Ouvrez directement l’espace adapté à votre poste pour tester le parcours complet.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {roleCards.map((card, idx) => (
                <motion.button
                  key={card.role}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.32, delay: idx * 0.04, ease: EASE_OUT }}
                  whileHover={{ y: -3 }}
                  onClick={() => onSelectRole(card.role)}
                  className={`group text-left bg-white border border-[#E4E7F2] ${card.hoverBorder} rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-[0_18px_40px_-22px_rgba(20, 22, 43,0.16)] flex flex-col cursor-pointer`}
                >
                  <div className="h-44 w-full overflow-hidden border-b border-[#E4E7F2] bg-[#F5F6FC]">
                    <RoleIllustration role={card.role} />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <h3 className="text-lg font-bold text-[#14162B]">{card.title}</h3>
                      <div className={`w-9 h-9 rounded-xl ${card.accent} flex items-center justify-center shrink-0`}>
                        <i className={`${card.icon} text-sm`} aria-hidden="true" />
                      </div>
                    </div>
                    <p className="text-sm text-[#5A607F] leading-relaxed flex-1">{card.subtitle}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#474AF0] group-hover:gap-2.5 transition-all">
                      Ouvrir l’espace
                      <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. APERÇU INTERACTIF DES INTERFACES */}
        <section className="bg-[#F5F6FC] border-y border-[#E4E7F2] py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-10 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Aperçu produit
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Lisible sur tablette, grand écran et ordinateur
              </h2>
              <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                Des écrans pensés pour les tablettes de salle, le moniteur cuisine et le pilotage administratif.
              </p>
            </div>

            <div className="flex justify-center mb-10">
              <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 border border-[#E4E7F2] bg-white rounded-xl">
                {(Object.keys(previews) as Array<keyof typeof previews>).map((key) => {
                  const active = previewTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreviewTab(key)}
                      className={`relative px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
                        active ? 'text-white' : 'text-[#5A607F] hover:text-[#14162B]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-preview-tab"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 bg-[#474AF0] rounded-lg"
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
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border border-[#E4E7F2] rounded-2xl p-6 sm:p-10 bg-white"
              >
                <div className="lg:col-span-4 space-y-5">
                  <h3 className="text-xl sm:text-2xl font-bold text-[#14162B] leading-snug">
                    {currentPreview.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                    {currentPreview.desc}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectRole(currentPreview.role)}
                    className="btn-split px-6 py-3 rounded-xl bg-[#474AF0] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{currentPreview.cta}</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
                <div className="lg:col-span-8">
                  <div className="rounded-xl overflow-hidden border border-[#E4E7F2] bg-white shadow-sm aspect-[16/10]">
                    <AppScreenPreview mode={previewTab} />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* 5. EXPÉRIENCE 3D INTERACTIVE */}
        <section id="tables-3d" className="bg-white py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-10 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Expérience 3D
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Visualisez votre salle et vos tables en 3D
              </h2>
              <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                Faites pivoter le plan interactif ou testez la configuration d’une table selon le nombre de convives.
              </p>
            </div>

            <div className="flex justify-center mb-10">
              <div className="inline-flex items-center gap-1 p-1.5 rounded-xl border border-[#E4E7F2] bg-[#F5F6FC]">
                <button
                  type="button"
                  onClick={() => setView3DMode('floor')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                    view3DMode === 'floor'
                      ? 'bg-[#474AF0] text-white'
                      : 'text-[#5A607F] hover:text-[#14162B]'
                  }`}
                >
                  <i className="fa-solid fa-layer-group text-xs" aria-hidden="true" />
                  <span>Plan 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView3DMode('table')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                    view3DMode === 'table'
                      ? 'bg-[#474AF0] text-white'
                      : 'text-[#5A607F] hover:text-[#14162B]'
                  }`}
                >
                  <i className="fa-solid fa-cube text-xs" aria-hidden="true" />
                  <span>Table 3D</span>
                </button>
              </div>
            </div>

            {view3DMode === 'floor' ? (
              <div className="space-y-6">
                <div className="rounded-2xl overflow-hidden border border-[#E4E7F2]">
                  <RestaurantFloor3D
                    heightClass="h-[400px] sm:h-[500px]"
                    disableOccupied
                    onSelectTable={() => onSelectRole('client')}
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <p className="text-sm text-[#5A607F]">
                    Cliquez sur une table libre pour accéder directement à la prise de commande privée.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="btn-split-petrol px-6 py-3 rounded-xl bg-[#0F9B8E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Tester une commande</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border border-[#E4E7F2] rounded-2xl p-6 sm:p-10 bg-[#F5F6FC]">
                <div className="lg:col-span-4 space-y-5">
                  <h3 className="text-xl font-bold text-[#14162B]">Configuration selon vos convives</h3>
                  <p className="text-sm text-[#5A607F] leading-relaxed">
                    La table, les chaises et la tablette de commande s’adaptent automatiquement au nombre de places choisi.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[2, 4, 6, 8].map((count) => {
                      const active = demoSeats === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setDemoSeats(count)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer tabular-nums inline-flex items-center gap-2 ${
                            active
                              ? 'bg-[#474AF0] text-white border-[#474AF0]'
                              : 'bg-white text-[#14162B] border-[#E4E7F2] hover:border-[#474AF0]'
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
                    className="btn-split-petrol px-6 py-3 rounded-xl bg-[#0F9B8E] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Tester avec une commande</span>
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
                <div className="lg:col-span-8">
                  <div className="rounded-xl overflow-hidden border border-[#E4E7F2] bg-white">
                    <Table3DViewer
                      seats={demoSeats}
                      tableLabel={`Table ${demoSeats} places`}
                      heightClass="h-[360px] sm:h-[440px]"
                      initialFinish="oak"
                      showControls
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 6. SOLUTIONS PAR SECTEUR */}
        <section id="solutions" className="bg-[#F5F6FC] border-y border-[#E4E7F2] py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-10 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F9B8E]">
                Solutions par secteur
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Adapté à la réalité de votre établissement
              </h2>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 mb-10">
              {[
                { key: 'single', label: 'Restaurants', icon: 'fa-solid fa-utensils' },
                { key: 'wine_cellar', label: 'Caves à vin', icon: 'fa-solid fa-wine-glass' },
                { key: 'chain', label: 'Multi-sites', icon: 'fa-solid fa-store' },
                { key: 'cloud', label: 'Dark Kitchens', icon: 'fa-solid fa-kitchen-set' },
                { key: 'hotel', label: 'Hôtels', icon: 'fa-solid fa-hotel' },
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setActiveSegment(seg.key as typeof activeSegment)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer border ${
                    activeSegment === seg.key
                      ? 'bg-[#14162B] text-white border-[#14162B]'
                      : 'bg-white text-[#5A607F] border-[#E4E7F2] hover:border-[#474AF0] hover:text-[#474AF0]'
                  }`}
                >
                  <i className={`${seg.icon} text-xs`} aria-hidden="true" />
                  <span>{seg.label}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSegment}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-white rounded-2xl border border-[#E4E7F2] overflow-hidden"
              >
                <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between gap-8">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#14162B]">{currentSegment.title}</h3>
                    <p className="text-sm sm:text-base text-[#5A607F] mt-3 leading-relaxed">
                      {currentSegment.description}
                    </p>
                    <ul className="mt-6 space-y-3">
                      {currentSegment.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-3 text-sm font-medium text-[#14162B]">
                          <i className="fa-solid fa-check text-[#474AF0] text-xs mt-1 shrink-0" aria-hidden="true" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-6 border-t border-[#E4E7F2] flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-[#474AF0] tabular-nums">{currentSegment.metric}</span>
                    <span className="text-sm text-[#5A607F]">{currentSegment.metricLabel}</span>
                  </div>
                </div>
                <div className="lg:col-span-7 min-h-[280px]">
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

        {/* 7. AVIS CLIENTS : Spacious 3-column Cameroonian hospitality reviews */}
        <section className="bg-white py-20 sm:py-24 lg:py-28">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-14 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Avis clients
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Ce qu’en disent nos partenaires
              </h2>
              <div className="inline-flex items-center justify-center gap-2 text-sm text-[#5A607F] pt-1">
                <span className="inline-flex items-center gap-0.5 text-[#474AF0] text-xs" aria-hidden="true">
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                  <i className="fa-solid fa-star" />
                </span>
                <span className="font-semibold text-[#14162B]">4,9 / 5</span>
                <span>sur les établissements déployés</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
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
                  className="bg-[#F5F6FC] border border-[#E4E7F2] hover:border-[#A8ACFA] transition-colors rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-1 text-[#474AF0] text-xs" aria-label="Note 5 sur 5">
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                        <i className="fa-solid fa-star" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-semibold text-[#0F9B8E]">{t.metric}</span>
                    </div>

                    <blockquote className="text-sm text-[#14162B] leading-relaxed">
                      « {t.quote} »
                    </blockquote>
                  </div>

                  <figcaption className="pt-5 border-t border-[#DDE0EC] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-[#474AF0] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                        {t.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#14162B] truncate">{t.name}</p>
                        <p className="text-xs text-[#5A607F] truncate">
                          {t.role} · {t.city}
                        </p>
                      </div>
                    </div>
                    <i
                      className="fa-solid fa-circle-check text-[#0F9B8E] text-sm shrink-0"
                      title="Client vérifié"
                      aria-hidden="true"
                    />
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 8. TARIFS : Centered max-w-5xl 3-tier transparent pricing */}
        <section id="tarifs" className="bg-[#F5F6FC] border-y border-[#E4E7F2] py-20 sm:py-24 lg:py-28">
          <div className="max-w-5xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="text-center max-w-xl mx-auto mb-14 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#474AF0]">
                Tarifs
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                Des forfaits clairs et sans commission
              </h2>
              <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                Choisissez le rythme adapté à votre établissement et évoluez quand votre activité grandit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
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
                  className={`rounded-2xl p-8 flex flex-col justify-between ${
                    plan.featured
                      ? 'bg-[#14162B] text-white border border-[#14162B] shadow-xl relative overflow-hidden'
                      : 'bg-white text-[#14162B] border border-[#E4E7F2]'
                  }`}
                >
                  {plan.featured && (
                    <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold">{plan.name}</h3>
                      {plan.featured && <span className="text-xs font-semibold text-[#5EDAD0]">Recommandé</span>}
                    </div>
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="text-2xl sm:text-3xl font-extrabold tabular-nums">{plan.price}</span>
                      <span className={`text-sm ${plan.featured ? 'text-white/65' : 'text-[#5A607F]'}`}>
                        {plan.period}
                      </span>
                    </div>
                    <ul className="mt-7 space-y-3 pt-6 border-t border-current/10">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-sm">
                          <i
                            className={`fa-solid fa-check text-xs ${plan.featured ? 'text-[#5EDAD0]' : 'text-[#474AF0]'}`}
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
                    className={`mt-8 w-full py-3 rounded-xl font-semibold text-sm cursor-pointer ${
                      plan.featured
                        ? 'btn-split bg-[#474AF0] text-white'
                        : 'btn-split-outline border border-[#D8DCEB] bg-white text-[#14162B]'
                    }`}
                  >
                    <span>{plan.cta}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. CONTACT : Balanced centered split */}
        <section id="contact" className="bg-white py-20 sm:py-24 lg:py-28">
          <div className="max-w-5xl mx-auto px-6 sm:px-10 lg:px-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0F9B8E]">Contact</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14162B] tracking-tight [text-wrap:balance]">
                  Lancez votre établissement
                </h2>
                <p className="text-sm sm:text-base text-[#5A607F] leading-relaxed">
                  Parlez-nous de votre salle et recevez un accompagnement rapide pour déployer TableoX.
                </p>
                <div className="space-y-3 pt-2 text-sm font-semibold text-[#14162B]">
                  <p className="flex items-center gap-3 tabular-nums">
                    <i className="fa-solid fa-phone text-[#474AF0] w-5 text-center" aria-hidden="true" />
                    <a href="tel:+237692303995" className="hover:text-[#474AF0] transition-colors">
                      +237 692303995
                    </a>
                  </p>
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-envelope text-[#474AF0] w-5 text-center" aria-hidden="true" />
                    <a href="mailto:contact@icigsarl.com" className="hover:text-[#474AF0] transition-colors">
                      contact@icigsarl.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#F5F6FC] border border-[#E4E7F2] rounded-2xl p-7 sm:p-9">
                {formSubmitted ? (
                  <div className="py-8 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[#E6F6F4] text-[#0F9B8E] inline-flex items-center justify-center text-xl">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-bold text-[#14162B]">Demande reçue</h3>
                    <p className="text-sm text-[#5A607F]">
                      Merci {contactForm.name}. Notre équipe vous contactera très vite.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setContactForm({ name: '', establishment: '', phone: '', email: '' });
                      }}
                      className="btn-split-outline px-5 py-2.5 rounded-xl border border-[#D8DCEB] bg-white text-sm font-semibold text-[#14162B] cursor-pointer"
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
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E7F2] focus:border-[#474AF0] focus:ring-2 focus:ring-[#474AF0]/15 outline-none text-sm"
                      />
                      <input
                        id="lead-est"
                        type="text"
                        value={contactForm.establishment}
                        onChange={(e) => setContactForm({ ...contactForm, establishment: e.target.value })}
                        placeholder="Établissement"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E7F2] focus:border-[#474AF0] focus:ring-2 focus:ring-[#474AF0]/15 outline-none text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        id="lead-phone"
                        type="tel"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                        placeholder="Téléphone (+237...)"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E7F2] focus:border-[#474AF0] focus:ring-2 focus:ring-[#474AF0]/15 outline-none text-sm"
                      />
                      <input
                        id="lead-email"
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="E-mail professionnel"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E7F2] focus:border-[#474AF0] focus:ring-2 focus:ring-[#474AF0]/15 outline-none text-sm"
                      />
                    </div>

                    {formError && (
                      <p className="text-sm font-semibold text-[#D1435B] flex items-center gap-2">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="btn-split w-full py-3.5 rounded-xl bg-[#474AF0] text-white font-semibold text-sm cursor-pointer inline-flex items-center justify-center gap-2"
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

      {/* Quiet Footer with links and Back-to-Top button */}
      <footer className="bg-[#F5F6FC] border-t border-[#E4E7F2] py-12">
        <div className="max-w-6xl mx-auto px-6 sm:px-10 lg:px-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#DDE0EC]">
            <BrandLogo size="sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

            <nav className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-[#5A607F]">
              <a href="#fonctionnement" className="hover:text-[#474AF0] transition-colors">
                Fonctionnement
              </a>
              <a href="#espaces" className="hover:text-[#474AF0] transition-colors">
                Espaces
              </a>
              <a href="#tables-3d" className="hover:text-[#474AF0] transition-colors">
                Plan 3D
              </a>
              <a href="#solutions" className="hover:text-[#474AF0] transition-colors">
                Solutions
              </a>
              <a href="#tarifs" className="hover:text-[#474AF0] transition-colors">
                Tarifs
              </a>
              <a href="#contact" className="hover:text-[#474AF0] transition-colors">
                Contact
              </a>
            </nav>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="btn-split-outline px-4 py-2 rounded-xl border border-[#D8DCEB] bg-white text-xs font-semibold text-[#14162B] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <i className="fa-solid fa-arrow-up text-[11px]" aria-hidden="true" />
              <span>Revenir en haut</span>
            </button>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A607F]">
            <p>© {new Date().getFullYear()} TableoX. Tous droits réservés.</p>
            <p>+237 692303995 · contact@icigsarl.com</p>
          </div>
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
