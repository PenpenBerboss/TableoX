'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { AppView } from '@/store/useStore';
import BrandLogo from '@/components/BrandLogo';
import DishImage from '@/components/DishImage';

const Table3DViewer = dynamic(() => import('@/components/Table3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] sm:h-[400px] w-full rounded-2xl bg-[#F2EDFC] border border-[#E3DBF4] flex flex-col items-center justify-center gap-3 text-[#7C5CBF]">
      <i className="fa-solid fa-cube text-2xl" aria-hidden="true" />
      <span className="text-sm font-bold text-[#655B7A]">Chargement de la table 3D…</span>
    </div>
  ),
});

interface LandingPageProps {
  onSelectRole: (role: AppView) => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LandingPage({ onSelectRole }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoSeats, setDemoSeats] = useState<number>(4);
  const [activeSegment, setActiveSegment] = useState<'single' | 'chain' | 'cloud' | 'hotel'>('single');
  const [previewTab, setPreviewTab] = useState<'client' | 'server' | 'kitchen' | 'admin'>('client');
  const [contactForm, setContactForm] = useState({ name: '', establishment: '', phone: '', email: '' });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const segments = {
    single: {
      title: 'Restaurants, Bistros & Cafés',
      description:
        'Digitalisez chaque table en quelques minutes. Vos clients choisissent leurs places sur table 3D, passent commande en toute confidentialité et la cuisine reçoit les tickets KOT en temps réel.',
      highlights: [
        'Menu interactif avec photos haute définition et options',
        'Confidentialité totale : chaque client ne voit que ses commandes',
        'Encaissement multi-devises : Carte, Espèces et Mobile Money',
        'Facturation conforme avec calcul TVA (HT/TTC) et QR code',
      ],
      metric: '+38%',
      metricLabel: 'vitesse de rotation des tables aux heures de pointe',
      image: '/images/dish_poulet_braise_1798203859444.jpg',
    },
    chain: {
      title: 'Chaînes & Multi-Établissements',
      description:
        'Pilotez l’ensemble de vos points de vente depuis un espace unique. Harmonisez vos cartes, ajustez vos paramètres fiscaux par site et suivez la charge des équipes en direct.',
      highlights: [
        'Catalogue centralisé avec prix et disponibilités synchronisés',
        'Comparatif des revenus journaliers et meilleurs produits',
        'Gestion précise des rôles : Admin, Serveur, Cuisine et Client',
        'Numérotation de factures et préfixes personnalisables',
      ],
      metric: '4x',
      metricLabel: 'moins d’erreurs de transmission entre salle et cuisine',
      image: '/images/dish_mboa_burger_1798203857726.jpg',
    },
    cloud: {
      title: 'Food Courts, Cantines & Dark Kitchens',
      description:
        'Fluidifiez les pics d’activité. Séparez automatiquement les tickets Cuisine (KOT) et Bar (BOT) tout en suivant les ruptures de stock dès chaque validation.',
      highlights: [
        'Flux dédié Sur place, À emporter et Service rapide',
        'Écran cuisine haute lisibilité avec chronomètre par ticket',
        'Suivi instantané : Attente, Préparation, Prête, Servie',
        'QR codes téléchargeables individuellement par table ou comptoir',
      ],
      metric: '-25%',
      metricLabel: 'de temps moyen de préparation par commande',
      image: '/images/dish_suya_wrap_1798203858506.jpg',
    },
    hotel: {
      title: 'Hôtels, Lounges & Room Service',
      description:
        'Offrez une expérience soignée en salle, en terrasse ou en chambre. Vos zones disposent chacune d’un plan de tables adapté et d’une équipe équilibrée automatiquement.',
      highlights: [
        'Organisation par zones : Salle, Terrasse, Salon VIP, Bar',
        'Attribution intelligente au serveur disponible le moins chargé',
        'Facturation complète : frais de service, remise et pied de reçu',
        'Interface élégante, responsive et pensée pour tablettes',
      ],
      metric: '0%',
      metricLabel: 'de commission prélevée sur vos commandes directes',
      image: '/images/dish_tropical_drink_1798203860229.jpg',
    },
  };

  const previews: Record<
    typeof previewTab,
    { label: string; icon: string; title: string; desc: string; image: string; role: AppView; cta: string }
  > = {
    client: {
      label: 'Tablette Client',
      icon: 'fa-solid fa-tablet-screen-button',
      title: 'Visualisation 3D de la table & commande 100% privée',
      desc: 'Le client choisit sa zone, règle le nombre de places en 3D, passe la commande pour chaque convive et suit uniquement ses propres commandes de session.',
      image: '/assets/aistudio/image_07555d47.png',
      role: 'client',
      cta: 'Tester la tablette client',
    },
    server: {
      label: 'Espace Serveur',
      icon: 'fa-solid fa-bell-concierge',
      title: 'Attribution automatique dès qu’une commande est prête',
      desc: 'Les serveurs visualisent uniquement ce qui compte pour le service, gèrent leur disponibilité et valident la livraison à table en un geste.',
      image: '/assets/aistudio/image_137aedd4.png',
      role: 'server',
      cta: 'Ouvrir l’espace serveur',
    },
    kitchen: {
      label: 'Cuisine (KDS)',
      icon: 'fa-solid fa-fire-burner',
      title: 'Écran cuisine épuré, filtrage KOT / BOT et chronos',
      desc: 'Visualisez les tickets de tout l’établissement par table et nombre de convives, puis déclenchez l’attribution au serveur libre dès la fin de préparation.',
      image: '/assets/aistudio/image_00bb292a.png',
      role: 'kitchen',
      cta: 'Ouvrir l’écran cuisine',
    },
    admin: {
      label: 'Admin & Facturation',
      icon: 'fa-solid fa-sliders',
      title: 'Paramètres TVA, devises, reçus et génération de QR codes',
      desc: 'Configurez votre entité légale, le taux de TVA (HT ou TTC), les frais de service, les moyens de paiement et téléchargez les QR codes de chaque table.',
      image: '/assets/aistudio/image_ef8eacbb.png',
      role: 'admin',
      cta: 'Ouvrir l’administration',
    },
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.establishment.trim() || !contactForm.email.includes('@')) {
      setFormError('Veuillez renseigner votre nom, votre établissement et une adresse e-mail valide.');
      return;
    }
    setFormError('');
    setFormSubmitted(true);
  };

  const currentSegment = segments[activeSegment];
  const currentPreview = previews[previewTab];

  return (
    <div className="min-h-screen bg-[#FAF9FD] text-[#1F1830] flex flex-col">
      <div className="brand-accent-bar h-1 w-full sticky top-0 z-50" aria-hidden="true" />

      {/* Top Navigation Bar — 3 clean zones */}
      <header className="sticky top-1 z-40 bg-white/95 backdrop-blur-md border-b border-[#EAE5F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <BrandLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-[#655B7A]">
            <a href="#espaces" className="hover:text-[#7C5CBF] transition-colors whitespace-nowrap shrink-0">
              Espaces
            </a>
            <a href="#tables-3d" className="hover:text-[#7C5CBF] transition-colors whitespace-nowrap shrink-0">
              Tables 3D
            </a>
            <a href="#fonctionnalites" className="hover:text-[#7C5CBF] transition-colors whitespace-nowrap shrink-0">
              Fonctionnalités
            </a>
            <a href="#solutions" className="hover:text-[#7C5CBF] transition-colors whitespace-nowrap shrink-0">
              Solutions
            </a>
            <a href="#tarifs" className="hover:text-[#7C5CBF] transition-colors whitespace-nowrap shrink-0">
              Tarifs
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <span>Lancer la démo</span>
              <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 rounded-xl border border-[#EAE5F3] bg-white flex items-center justify-center text-[#1F1830] cursor-pointer"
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
              className="md:hidden overflow-hidden border-t border-[#EAE5F3] bg-white"
            >
              <div className="px-4 py-4 space-y-1.5">
                {[
                  { href: '#espaces', label: 'Espaces' },
                  { href: '#tables-3d', label: 'Tables 3D' },
                  { href: '#fonctionnalites', label: 'Fonctionnalités' },
                  { href: '#solutions', label: 'Solutions' },
                  { href: '#tarifs', label: 'Tarifs' },
                  { href: '#contact', label: 'Contact' },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-3 rounded-lg font-bold text-[#1F1830] hover:bg-[#F2EDFC] hover:text-[#7C5CBF] transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectRole('client');
                  }}
                  className="w-full mt-2 py-3 rounded-xl bg-[#7C5CBF] text-white font-bold text-sm cursor-pointer"
                >
                  Lancer la démo interactive
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {/* HERO SECTION — Airy, minimal, high clarity */}
        <section className="relative bg-white border-b border-[#EAE5F3] overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-[420px] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 65% 55% at 75% 15%, rgba(124,92,191,0.09), transparent 70%), radial-gradient(ellipse 45% 45% at 15% 5%, rgba(14,159,132,0.06), transparent 65%)',
            }}
            aria-hidden="true"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-22">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
                className="lg:col-span-6 space-y-6"
              >
                <p className="text-sm font-bold text-[#7C5CBF] tracking-wide flex items-center gap-2">
                  <i className="fa-solid fa-star text-[#0E9F84]" aria-hidden="true" />
                  Restaurants, cafés, hôtels & lounges · 0% commission
                </p>

                <h1 className="text-[clamp(2.25rem,4.1vw,3.55rem)] font-black text-[#1F1830] leading-[1.08] tracking-tight [text-wrap:balance]">
                  Un seul espace pour commander, préparer et facturer avec fluidité.
                </h1>

                <p className="text-base sm:text-lg text-[#655B7A] leading-relaxed max-w-xl">
                  Connectez vos tablettes clients avec tables 3D interactives, vos serveurs, votre cuisine et votre
                  facturation TVA + QR code en temps réel. Chaque rôle voit exactement ce qui le concerne.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="px-7 py-3.5 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-base transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <i className="fa-solid fa-play text-xs" aria-hidden="true" />
                    Essayer la démo
                  </button>
                  <a
                    href="#tables-3d"
                    className="px-6 py-3.5 rounded-xl border border-[#E3DBF4] bg-[#FAF9FD] hover:border-[#7C5CBF] hover:text-[#7C5CBF] text-[#1F1830] font-bold text-base transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <i className="fa-solid fa-cube text-[#7C5CBF]" aria-hidden="true" />
                    Explorer les tables 3D
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm text-[#655B7A] font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#0E9F84]" aria-hidden="true" />
                    Confidentialité client garantie
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#0E9F84]" aria-hidden="true" />
                    TVA & QR codes configurables
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#0E9F84]" aria-hidden="true" />
                    Multi-devises
                  </span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT }}
                className="lg:col-span-6"
              >
                <div className="rounded-2xl overflow-hidden border border-[#EAE5F3] shadow-[0_28px_70px_-24px_rgba(31,24,48,0.18)] bg-white">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <DishImage
                      src="/images/hero_mboaeats_dining_1798203858387.jpg"
                      alt="Salle contemporaine équipée de la plateforme Tabléo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-5 py-4 bg-white border-t border-[#EAE5F3] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#F2EDFC] text-[#7C5CBF] inline-flex items-center justify-center">
                        <i className="fa-solid fa-shield-halved" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-black text-[#1F1830]">Flux cloisonné par rôle</p>
                        <p className="text-xs text-[#655B7A]">Tablettes privées · Serveurs & cuisine synchronisés</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#0E9F84] bg-[#E8F7F4] px-2.5 py-1 rounded-lg">
                      Temps réel
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-12 mt-14 border-t border-[#EAE5F3]">
              {[
                { value: '0%', label: 'Commission sur vos commandes' },
                { value: '1 à 8 places', label: 'Tables 3D générées dynamiquement' },
                { value: '4 espaces', label: 'Client, Serveur, Cuisine & Admin' },
                { value: 'QR & TVA', label: 'Facturation réglable de A à Z' },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_OUT }}
                >
                  <p className="text-2xl sm:text-3xl font-black text-[#1F1830] tabular-nums">{stat.value}</p>
                  <p className="text-sm text-[#655B7A] mt-1">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ACCÈS AUX 4 ESPACES */}
        <section id="espaces" className="py-16 lg:py-22 bg-[#FAF9FD]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="max-w-2xl mb-12"
            >
              <p className="text-sm font-bold text-[#7C5CBF] mb-2">Démonstration interactive</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight [text-wrap:balance]">
                Quatre espaces complémentaires, un seul flux
              </h2>
              <p className="text-base text-[#655B7A] mt-3 leading-relaxed">
                Ouvrez chaque rôle pour tester le parcours complet : table 3D côté client, ticket en cuisine,
                attribution automatique au serveur libre et facturation QR côté admin.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  role: 'client' as AppView,
                  title: 'Tablette Client',
                  subtitle: 'Tables 3D par convives, commande privée et reçu clair avant envoi.',
                  icon: 'fa-solid fa-tablet-screen-button',
                  accent: 'bg-[#7C5CBF] text-white',
                  hoverBorder: 'hover:border-[#7C5CBF]',
                  img: '/images/item_burger_smash.jpg',
                },
                {
                  role: 'server' as AppView,
                  title: 'Espace Serveur',
                  subtitle: 'Réception des commandes prêtes, plan de tables et validation de service.',
                  icon: 'fa-solid fa-bell-concierge',
                  accent: 'bg-[#0E9F84] text-white',
                  hoverBorder: 'hover:border-[#0E9F84]',
                  img: '/images/item_poulet_braise.jpg',
                },
                {
                  role: 'kitchen' as AppView,
                  title: 'Écran Cuisine (KDS)',
                  subtitle: 'Tickets KOT / BOT par table, chronos et attribution auto au serveur libre.',
                  icon: 'fa-solid fa-fire-burner',
                  accent: 'bg-[#1F1830] text-[#C8B6F0]',
                  hoverBorder: 'hover:border-[#1F1830]',
                  img: '/images/item_wrap_suya.jpg',
                },
                {
                  role: 'admin' as AppView,
                  title: 'Admin & Facturation',
                  subtitle: 'Revenus, catalogue, stocks, TVA (HT/TTC) et QR codes téléchargeables.',
                  icon: 'fa-solid fa-chart-pie',
                  accent: 'bg-[#F2EDFC] text-[#7C5CBF]',
                  hoverBorder: 'hover:border-[#7C5CBF]',
                  img: '/images/item_brownie_cacao.jpg',
                },
              ].map((card, idx) => (
                <motion.button
                  key={card.role}
                  type="button"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.38, delay: idx * 0.05, ease: EASE_OUT }}
                  whileHover={{ y: -4 }}
                  onClick={() => onSelectRole(card.role)}
                  className={`group text-left bg-white border border-[#EAE5F3] ${card.hoverBorder} rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-[0_20px_45px_-20px_rgba(124,92,191,0.28)] flex flex-col cursor-pointer`}
                >
                  <div className="h-36 w-full overflow-hidden bg-[#F2EDFC]">
                    <DishImage
                      src={card.img}
                      alt={card.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className={`w-10 h-10 rounded-xl ${card.accent} flex items-center justify-center mb-4`}>
                      <i className={`${card.icon} text-base`} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-black text-[#1F1830] mb-1.5">{card.title}</h3>
                    <p className="text-sm text-[#655B7A] leading-relaxed flex-1">{card.subtitle}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#7C5CBF] group-hover:gap-3 transition-all">
                      Ouvrir l’espace
                      <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* DÉMO INTERACTIVE TABLES 3D */}
        <section id="tables-3d" className="py-16 lg:py-22 bg-white border-y border-[#EAE5F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, ease: EASE_OUT }}
                className="lg:col-span-5 space-y-6"
              >
                <p className="text-sm font-bold text-[#0E9F84]">Visualisation interactive</p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight [text-wrap:balance]">
                  Des tables 3D qui s’adaptent au nombre de places
                </h2>
                <p className="text-[#655B7A] leading-relaxed">
                  Vos clients visualisent instantanément leur table en volume avant de commander. Changez le nombre de
                  convives ci-dessous ou faites pivoter la scène : le plateau, la disposition des chaises et les
                  couverts s’ajustent en temps réel.
                </p>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#655B7A]">
                    Choisir le nombre de places
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[2, 4, 6, 8].map((count) => {
                      const active = demoSeats === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setDemoSeats(count)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer tabular-nums inline-flex items-center gap-2 ${
                            active
                              ? 'bg-[#7C5CBF] text-white border-[#7C5CBF] shadow-sm'
                              : 'bg-[#FAF9FD] text-[#1F1830] border-[#EAE5F3] hover:border-[#7C5CBF]'
                          }`}
                        >
                          <i className="fa-solid fa-chair text-xs" aria-hidden="true" />
                          {count} places
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="px-6 py-3 rounded-xl bg-[#0E9F84] hover:bg-[#0A7E68] text-white font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    Tester avec une commande
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
                className="lg:col-span-7"
              >
                <Table3DViewer
                  seats={demoSeats}
                  tableLabel={`Aperçu · Table ${demoSeats} places`}
                  heightClass="h-[340px] sm:h-[420px]"
                  initialFinish="oak"
                  showControls
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* FONCTIONNALITÉS CLÉS — Asymmetric Bento Grid */}
        <section id="fonctionnalites" className="py-16 lg:py-22 bg-[#FAF9FD]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="max-w-2xl mb-12"
            >
              <p className="text-sm font-bold text-[#7C5CBF] mb-2">Fonctionnalités complètes</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight [text-wrap:balance]">
                Tout ce qu’il faut, rien de superflu
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
              <div className="md:col-span-4 bg-white border border-[#EAE5F3] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div>
                  <span className="text-xs font-bold text-[#7C5CBF] tabular-nums">01. Confidentialité native</span>
                  <h3 className="text-2xl font-black text-[#1F1830] mt-2">
                    Chaque client voit uniquement ses propres commandes
                  </h3>
                  <p className="text-[#655B7A] mt-2 max-w-2xl leading-relaxed">
                    Sur l’interface client, aucune commande des autres tables ou utilisateurs n’est affichée. Seuls les
                    équipes autorisées (cuisine, serveurs concernés et direction) accèdent à la vue opérationnelle
                    complète de l’établissement.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { src: '/images/item_bissap_glace.jpg', name: 'Infusion Glacée', tag: 'Bar' },
                    { src: '/images/item_gingembre_passion.jpg', name: 'Citronnelle Passion', tag: 'Frais' },
                    { src: '/images/item_alloco_dore.jpg', name: 'Accompagnement Doré', tag: 'Cuisine' },
                  ].map((dish) => (
                    <div key={dish.name} className="rounded-xl overflow-hidden border border-[#EAE5F3] bg-[#FAF9FD]">
                      <div className="aspect-[4/3] overflow-hidden">
                        <DishImage src={dish.src} alt={dish.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-2.5 flex items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-[#1F1830] truncate">{dish.name}</span>
                        <span className="font-bold text-[#0E9F84] whitespace-nowrap hidden sm:inline">
                          {dish.tag}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 bg-[#1F1830] text-white rounded-2xl p-7 flex flex-col justify-between relative overflow-hidden">
                <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                <div>
                  <span className="text-xs font-bold text-[#C8B6F0] tabular-nums">02. Temps réel</span>
                  <h3 className="text-xl font-black mt-2 leading-snug">
                    Attribution intelligente aux serveurs libres
                  </h3>
                  <p className="text-sm text-white/75 mt-3 leading-relaxed">
                    Dès que la cuisine marque une commande « Terminée », Tabléo l’attribue automatiquement au serveur
                    disponible ayant le moins de tickets en cours.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between text-xs font-bold">
                  <span className="text-[#C8B6F0]">
                    <i className="fa-solid fa-people-arrows mr-2" aria-hidden="true" />
                    Équilibrage automatique
                  </span>
                  <i className="fa-solid fa-check text-[#35D0B1]" aria-hidden="true" />
                </div>
              </div>

              {[
                {
                  num: '03',
                  icon: 'fa-solid fa-file-invoice-dollar',
                  title: 'Facturation & TVA réglables',
                  desc: 'Définissez votre raison sociale, NIF/SIRET, devise, taux de TVA (HT ou TTC), frais de service, remise par défaut et préfixe de facture.',
                },
                {
                  num: '04',
                  icon: 'fa-solid fa-qrcode',
                  title: 'Génération de QR codes intégrée',
                  desc: 'Générez des QR codes par table pour le menu, la facture ou le paiement, visualisez le rendu en direct et téléchargez-les en PNG.',
                },
                {
                  num: '05',
                  icon: 'fa-solid fa-boxes-stacked',
                  title: 'Stocks & séparation KOT / BOT',
                  desc: 'Les boissons filent au bar pendant que les plats partent en cuisine, avec décrémentation automatique et alertes de rupture.',
                },
              ].map((feat) => (
                <div
                  key={feat.num}
                  className="md:col-span-2 bg-white border border-[#EAE5F3] rounded-2xl p-6 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-10 h-10 rounded-xl bg-[#F2EDFC] text-[#7C5CBF] inline-flex items-center justify-center">
                      <i className={feat.icon} aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-[#655B7A] tabular-nums">{feat.num}.</span>
                  </div>
                  <h3 className="text-lg font-black text-[#1F1830]">{feat.title}</h3>
                  <p className="text-sm text-[#655B7A] mt-2 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* APERÇU INTERACTIF DES INTERFACES */}
        <section className="py-16 lg:py-22 bg-white border-y border-[#EAE5F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-sm font-bold text-[#7C5CBF] mb-2">Conception pensée pour le terrain</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
                Claire et rapide sur ordinateur, tablette et mobile
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-[#F2EDFC] border border-[#E3DBF4] rounded-2xl max-w-fit mx-auto mb-10">
              {(Object.keys(previews) as Array<keyof typeof previews>).map((key) => {
                const active = previewTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreviewTab(key)}
                    className={`relative px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
                      active ? 'text-[#7C5CBF]' : 'text-[#655B7A] hover:text-[#1F1830]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-preview-tab"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <i className={`${previews[key].icon} relative z-10`} aria-hidden="true" />
                    <span className="relative z-10">{previews[key].label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={previewTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#FAF9FD] border border-[#EAE5F3] rounded-2xl p-6 sm:p-10"
              >
                <div className="lg:col-span-5 space-y-5">
                  <h3 className="text-2xl sm:text-3xl font-black text-[#1F1830] leading-tight">
                    {currentPreview.title}
                  </h3>
                  <p className="text-[#655B7A] leading-relaxed">{currentPreview.desc}</p>
                  <button
                    type="button"
                    onClick={() => onSelectRole(currentPreview.role)}
                    className="px-6 py-3 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    {currentPreview.cta}
                    <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                  </button>
                </div>
                <div className="lg:col-span-7">
                  <div className="rounded-xl overflow-hidden border border-[#EAE5F3] bg-white shadow-md aspect-[16/10]">
                    <img
                      src={currentPreview.image}
                      alt={currentPreview.title}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* SOLUTIONS PAR SECTEUR */}
        <section id="solutions" className="py-16 lg:py-22 bg-[#FAF9FD]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-bold text-[#0E9F84] mb-2">Adapté à toute institution</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
                Une plateforme conçue pour s’adapter à votre métier
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { key: 'single', label: 'Restaurants & Cafés', icon: 'fa-solid fa-utensils' },
                { key: 'chain', label: 'Chaînes Multi-sites', icon: 'fa-solid fa-store' },
                { key: 'cloud', label: 'Cantines & Dark Kitchens', icon: 'fa-solid fa-kitchen-set' },
                { key: 'hotel', label: 'Hôtels & Lounges', icon: 'fa-solid fa-hotel' },
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setActiveSegment(seg.key as typeof activeSegment)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer border ${
                    activeSegment === seg.key
                      ? 'bg-[#1F1830] text-white border-[#1F1830]'
                      : 'bg-white text-[#655B7A] border-[#EAE5F3] hover:border-[#7C5CBF] hover:text-[#7C5CBF]'
                  }`}
                >
                  <i className={seg.icon} aria-hidden="true" />
                  {seg.label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeSegment}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white rounded-2xl border border-[#EAE5F3] overflow-hidden"
              >
                <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-[#1F1830]">{currentSegment.title}</h3>
                    <p className="text-[#655B7A] mt-3 leading-relaxed">{currentSegment.description}</p>
                    <ul className="mt-6 space-y-3">
                      {currentSegment.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-3 text-sm font-bold text-[#1F1830]">
                          <i className="fa-solid fa-circle-check text-[#0E9F84] mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#EAE5F3] flex items-center gap-4">
                    <span className="text-3xl font-black text-[#7C5CBF] tabular-nums">{currentSegment.metric}</span>
                    <span className="text-sm text-[#655B7A] leading-snug max-w-xs">{currentSegment.metricLabel}</span>
                  </div>
                </div>
                <div className="lg:col-span-6 min-h-[260px]">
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

        {/* TÉMOIGNAGES */}
        <section className="py-16 lg:py-22 bg-white border-y border-[#EAE5F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-bold text-[#7C5CBF] mb-2">Retours d’équipes</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
                Pensé pour la sérénité en salle et en direction
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote:
                    'La séparation des droits a tout simplifié : les clients ne voient plus que leur propre commande et la cuisine garde une vue claire sur l’ensemble des tables.',
                  name: 'Nadia Bencheikh',
                  role: 'Directrice · Bistro Atelier',
                  initials: 'NB',
                },
                {
                  quote:
                    'Le choix des places en 3D sur la tablette donne tout de suite une image moderne à notre lounge. Les groupes prennent leur commande plus vite et sans confusion.',
                  name: 'Hervé Njoya',
                  role: 'Gérant · Terrace Lounge & Grill',
                  initials: 'HN',
                },
                {
                  quote:
                    'Nous avons paramétré notre TVA, notre préfixe de facture et imprimé les QR codes de toutes nos tables en dix minutes depuis l’espace administrateur.',
                  name: 'Claire Moreau',
                  role: 'Responsable Ops · Hôtel Veranda',
                  initials: 'CM',
                },
              ].map((t) => (
                <figure
                  key={t.name}
                  className="bg-[#FAF9FD] border border-[#EAE5F3] rounded-2xl p-6 flex flex-col justify-between"
                >
                  <blockquote className="text-sm sm:text-base text-[#1F1830] leading-relaxed">
                    « {t.quote} »
                  </blockquote>
                  <figcaption className="mt-6 pt-4 border-t border-[#EAE5F3] flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#F2EDFC] text-[#7C5CBF] text-xs font-black inline-flex items-center justify-center shrink-0 border border-[#E3DBF4]">
                      {t.initials}
                    </span>
                    <div>
                      <p className="text-sm font-black text-[#1F1830]">{t.name}</p>
                      <p className="text-xs text-[#655B7A]">{t.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* TARIFS */}
        <section id="tarifs" className="py-16 lg:py-22 bg-[#FAF9FD]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-bold text-[#7C5CBF] mb-2">Tarifs transparents</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
                Zéro commission, adaptable à chaque taille d’établissement
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {[
                {
                  name: 'Essentiel',
                  audience: 'Pour cafés, snacks et petites salles',
                  price: '0 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Démarrer gratuitement',
                  features: [
                    'Jusqu’à 5 tables actives',
                    'Tables 3D de 1 à 8 places',
                    'Confidentialité client intégrée',
                    'Envoi direct cuisine (KDS)',
                  ],
                },
                {
                  name: 'Pro',
                  audience: 'Pour restaurants, lounges et hôtels',
                  price: '19 000 FCFA',
                  period: '/ mois',
                  featured: true,
                  cta: 'Choisir Pro',
                  features: [
                    'Tables et zones illimitées',
                    'Attribution auto aux serveurs libres',
                    'Paramètres TVA, remises & frais de service',
                    'Génération illimitée de QR codes PNG',
                    'Support prioritaire 7j/7',
                  ],
                },
                {
                  name: 'Entreprise',
                  audience: 'Pour chaînes et groupes multi-sites',
                  price: '39 000 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Demander une démo',
                  features: [
                    'Multi-établissements centralisé',
                    'Multi-devises & facturation personnalisée',
                    'Rapports avancés par serveur & zone',
                    'Accompagnement à la mise en service',
                  ],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl p-7 flex flex-col justify-between ${
                    plan.featured
                      ? 'bg-[#1F1830] text-white border border-[#1F1830] shadow-xl relative overflow-hidden'
                      : 'bg-white text-[#1F1830] border border-[#EAE5F3]'
                  }`}
                >
                  {plan.featured && (
                    <div className="brand-accent-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-black">{plan.name}</h3>
                      {plan.featured && (
                        <span className="text-xs font-bold text-[#35D0B1]">Populaire</span>
                      )}
                    </div>
                    <p className={`text-sm mt-1.5 ${plan.featured ? 'text-white/75' : 'text-[#655B7A]'}`}>
                      {plan.audience}
                    </p>
                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="text-3xl font-black tabular-nums">{plan.price}</span>
                      <span className={`text-sm ${plan.featured ? 'text-white/65' : 'text-[#655B7A]'}`}>
                        {plan.period}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-3 pt-6 border-t border-current/10">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm">
                          <i
                            className={`fa-solid fa-check mt-1 shrink-0 ${
                              plan.featured ? 'text-[#35D0B1]' : 'text-[#7C5CBF]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      plan.name === 'Entreprise'
                        ? document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
                        : onSelectRole('client')
                    }
                    className={`mt-8 w-full py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                      plan.featured
                        ? 'bg-[#7C5CBF] hover:bg-[#9172D4] text-white'
                        : 'bg-[#F2EDFC] hover:bg-[#7C5CBF] text-[#7C5CBF] hover:text-white'
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="py-16 lg:py-22 bg-white border-t border-[#EAE5F3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-sm font-bold text-[#0E9F84]">Parlons de votre établissement</p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#1F1830] tracking-tight">
                  Configurez votre salle et votre facturation en un jour
                </h2>
                <p className="text-[#655B7A] leading-relaxed">
                  Notre équipe vous accompagne dans la mise en place de votre carte, de vos paramètres fiscaux et des
                  tablettes adaptées à votre activité.
                </p>
                <div className="space-y-3 pt-2 text-sm font-bold text-[#1F1830]">
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-globe text-[#7C5CBF] w-5 text-center" aria-hidden="true" />
                    Disponible partout · Multi-devises (FCFA, EUR, USD, MAD, CHF)
                  </p>
                  <p className="flex items-center gap-3 tabular-nums">
                    <i className="fa-solid fa-phone text-[#7C5CBF] w-5 text-center" aria-hidden="true" />
                    +33 1 84 00 00 00
                  </p>
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-envelope text-[#7C5CBF] w-5 text-center" aria-hidden="true" />
                    contact@tableo-app.com
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#FAF9FD] border border-[#EAE5F3] rounded-2xl p-6 sm:p-8">
                {formSubmitted ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-[#E8F7F4] text-[#0E9F84] inline-flex items-center justify-center text-2xl">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" />
                    </div>
                    <h3 className="text-2xl font-black text-[#1F1830]">Demande bien reçue</h3>
                    <p className="text-[#655B7A] max-w-md mx-auto">
                      Merci {contactForm.name}. Un conseiller Tabléo vous recontactera très vite pour configurer{' '}
                      <span className="font-bold text-[#1F1830]">{contactForm.establishment}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setContactForm({ name: '', establishment: '', phone: '', email: '' });
                      }}
                      className="text-sm font-bold text-[#7C5CBF] hover:underline cursor-pointer"
                    >
                      Envoyer une autre demande
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#1F1830] mb-1.5" htmlFor="lead-name">
                          Nom complet
                        </label>
                        <input
                          id="lead-name"
                          type="text"
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="Ex : Nadia Bencheikh"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#EAE5F3] focus:border-[#7C5CBF] focus:ring-2 focus:ring-[#7C5CBF]/15 outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#1F1830] mb-1.5" htmlFor="lead-est">
                          Établissement
                        </label>
                        <input
                          id="lead-est"
                          type="text"
                          value={contactForm.establishment}
                          onChange={(e) => setContactForm({ ...contactForm, establishment: e.target.value })}
                          placeholder="Ex : Bistro Atelier"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#EAE5F3] focus:border-[#7C5CBF] focus:ring-2 focus:ring-[#7C5CBF]/15 outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#1F1830] mb-1.5" htmlFor="lead-phone">
                          Téléphone
                        </label>
                        <input
                          id="lead-phone"
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="Ex : +33 6 XX XX XX XX"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#EAE5F3] focus:border-[#7C5CBF] focus:ring-2 focus:ring-[#7C5CBF]/15 outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#1F1830] mb-1.5" htmlFor="lead-email">
                          E-mail professionnel
                        </label>
                        <input
                          id="lead-email"
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="Ex : direction@mon-etablissement.com"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#EAE5F3] focus:border-[#7C5CBF] focus:ring-2 focus:ring-[#7C5CBF]/15 outline-none text-sm"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p className="text-sm font-bold text-[#D1435B] flex items-center gap-2">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-[#7C5CBF] hover:bg-[#6343A8] text-white font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <i className="fa-solid fa-paper-plane text-xs" aria-hidden="true" />
                      Demander ma démonstration
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="bg-[#FAF9FD] border-t border-[#EAE5F3] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-sm">
            <BrandLogo size="sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
            <p className="text-sm text-[#655B7A]">
              Plateforme universelle de commande à table 3D, coordination salle/cuisine et facturation QR.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-bold text-[#655B7A]">
            <button type="button" onClick={() => onSelectRole('client')} className="hover:text-[#7C5CBF] cursor-pointer">
              Client
            </button>
            <button type="button" onClick={() => onSelectRole('server')} className="hover:text-[#7C5CBF] cursor-pointer">
              Serveur
            </button>
            <button type="button" onClick={() => onSelectRole('kitchen')} className="hover:text-[#7C5CBF] cursor-pointer">
              Cuisine
            </button>
            <button type="button" onClick={() => onSelectRole('admin')} className="hover:text-[#7C5CBF] cursor-pointer">
              Admin & QR
            </button>
          </div>

          <p className="text-xs text-[#655B7A]">© {new Date().getFullYear()} Tabléo. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
