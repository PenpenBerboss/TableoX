'use client';

import { useState } from 'react';
import { AppView } from '@/store/useStore';
import BrandLogo from '@/components/BrandLogo';
import DishImage from '@/components/DishImage';

interface LandingPageProps {
  onSelectRole: (role: AppView) => void;
}

export default function LandingPage({ onSelectRole }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSegment, setActiveSegment] = useState<'single' | 'chain' | 'cloud' | 'hotel'>('single');
  const [previewTab, setPreviewTab] = useState<'client' | 'server' | 'kitchen' | 'admin'>('client');
  const [contactForm, setContactForm] = useState({ name: '', restaurant: '', phone: '', email: '' });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const segments = {
    single: {
      title: 'Restaurants, Braiseries & Cafés',
      description:
        'Digitalisez vos tables en quelques minutes. Vos clients commandent sur tablette ou QR code, la cuisine reçoit les tickets KOT en temps réel et vos serveurs livrent plus vite sans aucune commission sur les ventes.',
      highlights: [
        'Menu interactif avec photos haute définition et suppléments',
        'Gestion multi-convives par table (Personne 1, 2, 3...)',
        'Encaissement fluide : MTN MoMo, Orange Money, Espèces et Carte',
        'Alertes de rupture de stock automatiques à chaque commande',
      ],
      metric: '+38%',
      metricLabel: 'vitesse de rotation des tables aux heures de pointe',
      image: '/images/dish_poulet_braise_1798203859444.jpg',
    },
    chain: {
      title: 'Chaînes & Multi-Restaurants',
      description:
        'Pilotez Douala, Yaoundé, Kribi et Bafoussam depuis un seul tableau de bord centralisé. Harmonisez vos cartes, suivez les ventes par catégorie et optimisez la disponibilité de chaque équipe.',
      highlights: [
        'Catalogue centralisé avec prix et promotions synchronisés',
        'Comparatif des revenus journaliers et meilleurs plats',
        'Gestion des rôles : Admin, Serveur, Cuisine et Client',
        'Reçus standardisés prêts pour l’impression thermique',
      ],
      metric: '4x',
      metricLabel: 'moins d’erreurs de transmission entre salle et cuisine',
      image: '/images/dish_mboa_burger_1798203857726.jpg',
    },
    cloud: {
      title: 'Dark Kitchens & Fast-Casual',
      description:
        'Accélérez le traitement des commandes à emporter et en livraison. Séparez automatiquement les préparations Cuisine (KOT) et Bar (BOT) pour ne jamais rater un délai.',
      highlights: [
        'Flux dédié Sur place, À emporter et Livraison',
        'Écran KDS haute lisibilité avec chronomètre par ticket',
        'Suivi instantané du statut : Attente, Cuisine, Prête, Servie',
        'Mise en avant des combos, réductions et best-sellers',
      ],
      metric: '-25%',
      metricLabel: 'de temps moyen de préparation par commande',
      image: '/images/dish_suya_wrap_1798203858506.jpg',
    },
    hotel: {
      title: 'Hôtels, Lounges & Room Service',
      description:
        'Offrez un service en chambre ou au bord de la piscine aussi élégant que votre établissement. Chaque zone dispose de son propre plan de tables et d’une équipe dédiée.',
      highlights: [
        'Organisation par zones : Salle, Terrasse, Salon VIP, Bar',
        'Affectation intelligente des serveurs libres par charge',
        'Groupement des commandes par service (Entrée, Plat, Boisson, Dessert)',
        'Interface bilingue visuelle, rapide et adaptée aux tablettes',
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
      title: 'Une expérience de commande fluide, à la table de vos clients',
      desc: 'Choix de la table par zone, sélection du nombre de convives, navigation par catégories illustrées, options personnalisées et reçu récapitulatif avant envoi.',
      image: '/assets/aistudio/image_07555d47.png',
      role: 'client',
      cta: 'Tester la tablette client',
    },
    server: {
      label: 'Espace Serveur',
      icon: 'fa-solid fa-bell-concierge',
      title: 'Attribution automatique dès qu’un plat est prêt',
      desc: 'Chaque serveur voit ses commandes prêtes, gère sa disponibilité (Libre / Occupé), consulte le plan de tables et valide le service en un geste.',
      image: '/assets/aistudio/image_137aedd4.png',
      role: 'server',
      cta: 'Ouvrir l’espace serveur',
    },
    kitchen: {
      label: 'Cuisine (KDS)',
      icon: 'fa-solid fa-fire-burner',
      title: 'Écran cuisine lisible, filtrage KOT / BOT et chronos',
      desc: 'Visualisez les tickets groupés par table et convive, démarrez la préparation et déclenchez l’attribution au serveur disponible dès la fin de cuisson.',
      image: '/assets/aistudio/image_00bb292a.png',
      role: 'kitchen',
      cta: 'Ouvrir l’écran cuisine',
    },
    admin: {
      label: 'Tableau de bord',
      icon: 'fa-solid fa-chart-line',
      title: 'Pilotez vos ventes, votre menu et vos stocks en direct',
      desc: 'Suivez le chiffre d’affaires en FCFA, le top des ventes, les alertes de stock faible et gérez votre catalogue produits en temps réel.',
      image: '/assets/aistudio/image_ef8eacbb.png',
      role: 'admin',
      cta: 'Ouvrir le tableau de bord',
    },
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.restaurant.trim() || !contactForm.email.includes('@')) {
      setFormError('Veuillez renseigner votre nom, le nom du restaurant et un email valide.');
      return;
    }
    setFormError('');
    setFormSubmitted(true);
  };

  const currentSegment = segments[activeSegment];
  const currentPreview = previews[previewTab];

  return (
    <div className="min-h-screen bg-white text-[#142019] flex flex-col">
      {/* Fine signature Cameroon bar */}
      <div className="cameroon-bar h-1 w-full sticky top-0 z-50" aria-hidden="true" />

      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-1 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E9E6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <BrandLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-[#4A5750]">
            <a href="#fonctionnalites" className="hover:text-[#007A5E] transition-colors whitespace-nowrap shrink-0">
              Fonctionnalités
            </a>
            <a href="#espaces" className="hover:text-[#007A5E] transition-colors whitespace-nowrap shrink-0">
              Espaces
            </a>
            <a href="#solutions" className="hover:text-[#007A5E] transition-colors whitespace-nowrap shrink-0">
              Solutions
            </a>
            <a href="#tarifs" className="hover:text-[#007A5E] transition-colors whitespace-nowrap shrink-0">
              Tarifs
            </a>
            <a href="#contact" className="hover:text-[#007A5E] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#007A5E] hover:bg-[#00614B] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lancer la démo</span>
              <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 rounded-lg border border-[#E4E9E6] flex items-center justify-center text-[#142019] cursor-pointer"
              aria-label="Menu"
            >
              <i className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E4E9E6] bg-white px-4 py-4 space-y-2 animate-fade-in">
            {[
              { href: '#fonctionnalites', label: 'Fonctionnalités' },
              { href: '#espaces', label: 'Espaces' },
              { href: '#solutions', label: 'Solutions' },
              { href: '#tarifs', label: 'Tarifs' },
              { href: '#contact', label: 'Contact' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-3 rounded-lg font-bold text-[#142019] hover:bg-[#F7F8F7]"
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
              className="w-full mt-2 py-3 rounded-lg bg-[#007A5E] text-white font-bold text-sm"
            >
              Lancer la démo interactive
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION — Foodiv-inspired clean conversion split */}
        <section className="relative bg-[#F7F8F7] border-b border-[#E4E9E6] overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-sm font-bold text-[#007A5E] tracking-wide flex items-center gap-2">
                  <i className="fa-solid fa-star text-[#D4A017]" aria-hidden="true" />
                  Plateforme de gestion restaurant conçue au Cameroun · 0% commission
                </p>

                <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-black text-[#142019] leading-[1.08] tracking-tight [text-wrap:balance]">
                  Un seul système pour commander, cuisiner et servir sans erreur.
                </h1>

                <p className="text-base sm:text-lg text-[#4A5750] leading-relaxed max-w-xl">
                  Connectez vos tablettes clients, vos serveurs, votre cuisine (KDS) et votre caisse en temps réel.
                  Gardez 100% de vos revenus avec un pilotage simple en FCFA pensé pour les restaurants modernes.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectRole('client')}
                    className="px-7 py-3.5 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white font-bold text-base transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                  >
                    <i className="fa-solid fa-play text-xs" aria-hidden="true" />
                    Essayer gratuitement
                  </button>
                  <a
                    href="#espaces"
                    className="px-6 py-3.5 rounded-xl border border-[#CBD4CE] bg-white hover:border-[#007A5E] text-[#142019] font-bold text-base transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <i className="fa-solid fa-layer-group text-[#007A5E]" aria-hidden="true" />
                    Choisir un espace
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-sm text-[#5A6860] font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#007A5E]" aria-hidden="true" />
                    Installation en 10 min
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#007A5E]" aria-hidden="true" />
                    MTN MoMo & Orange Money
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-[#007A5E]" aria-hidden="true" />
                    Sans engagement
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-[#DCE3DE] shadow-[0_24px_60px_-20px_rgba(20,32,25,0.18)] bg-white">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <DishImage
                      src="/images/hero_mboaeats_dining_1798203858387.jpg"
                      alt="Salle de restaurant moderne équipée de tablettes MboaEATS à Douala"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-5 py-4 bg-white border-t border-[#E4E9E6] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-lg bg-[#EBF5F2] text-[#007A5E] inline-flex items-center justify-center">
                        <i className="fa-solid fa-bolt" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-black text-[#142019]">Synchronisation salle & cuisine</p>
                        <p className="text-xs text-[#5A6860]">Table T1 · 3 convives · Prête à servir</p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-[#CE1126] tabular-nums">12 600 FCFA</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Operational Metrics Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-12 mt-12 border-t border-[#E4E9E6]">
              {[
                { value: '0%', label: 'Commission sur vos commandes' },
                { value: '4 espaces', label: 'Client, Serveur, Cuisine & Admin' },
                { value: '< 1 sec', label: 'Transmission temps réel Socket.io' },
                { value: '18 plats', label: 'Carte Cameroun prête à personnaliser' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl sm:text-3xl font-black text-[#142019] tabular-nums">{stat.value}</p>
                  <p className="text-sm text-[#5A6860] mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ACCÈS RAPIDE AUX 4 ESPACES INTERACTIFS */}
        <section id="espaces" className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-bold text-[#CE1126] mb-2">Démonstration interactive</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight [text-wrap:balance]">
                Testez chaque rôle en conditions réelles
              </h2>
              <p className="text-base text-[#5A6860] mt-3 leading-relaxed">
                Ouvrez la tablette client, envoyez une commande, terminez-la en cuisine et observez son attribution
                automatique dans l’espace serveur.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  role: 'client' as AppView,
                  title: 'Tablette Client',
                  subtitle: 'Choix de table, convives et commande multi-personnes avec reçu.',
                  icon: 'fa-solid fa-tablet-screen-button',
                  accent: 'bg-[#007A5E] text-white',
                  hoverBorder: 'hover:border-[#007A5E]',
                  img: '/images/item_burger_smash.jpg',
                },
                {
                  role: 'server' as AppView,
                  title: 'Espace Serveur',
                  subtitle: 'Réception des commandes prêtes, gestion des tables et statut de service.',
                  icon: 'fa-solid fa-bell-concierge',
                  accent: 'bg-[#CE1126] text-white',
                  hoverBorder: 'hover:border-[#CE1126]',
                  img: '/images/item_poulet_braise.jpg',
                },
                {
                  role: 'kitchen' as AppView,
                  title: 'Écran Cuisine (KDS)',
                  subtitle: 'Tickets KOT / BOT par table, chronos et attribution auto au serveur libre.',
                  icon: 'fa-solid fa-fire-burner',
                  accent: 'bg-[#142019] text-[#FCD116]',
                  hoverBorder: 'hover:border-[#142019]',
                  img: '/images/item_wrap_suya.jpg',
                },
                {
                  role: 'admin' as AppView,
                  title: 'Tableau de bord',
                  subtitle: 'Chiffre d’affaires FCFA, top plats, alertes stock et édition du menu.',
                  icon: 'fa-solid fa-chart-pie',
                  accent: 'bg-[#FEF8DC] text-[#805F00]',
                  hoverBorder: 'hover:border-[#D4A017]',
                  img: '/images/item_brownie_cacao.jpg',
                },
              ].map((card) => (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => onSelectRole(card.role)}
                  className={`group text-left bg-white border border-[#E4E9E6] ${card.hoverBorder} rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col cursor-pointer`}
                >
                  <div className="h-36 w-full overflow-hidden bg-[#F7F8F7]">
                    <DishImage
                      src={card.img}
                      alt={card.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className={`w-10 h-10 rounded-lg ${card.accent} flex items-center justify-center mb-4`}>
                      <i className={`${card.icon} text-base`} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-black text-[#142019] mb-1.5">{card.title}</h3>
                    <p className="text-sm text-[#5A6860] leading-relaxed flex-1">{card.subtitle}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#007A5E] group-hover:gap-3 transition-all">
                      Ouvrir l’espace
                      <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* FONCTIONNALITÉS CLÉS — Asymmetric Bento Grid (Foodiv-style) */}
        <section id="fonctionnalites" className="py-16 lg:py-20 bg-[#F7F8F7] border-y border-[#E4E9E6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-bold text-[#007A5E] mb-2">Fonctionnalités complètes</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight [text-wrap:balance]">
                Tout ce qu’il faut pour gérer votre salle sans stress
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
              {/* Feature 01 — wide */}
              <div className="md:col-span-4 bg-white border border-[#E4E9E6] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div>
                  <span className="text-xs font-bold text-[#007A5E] tabular-nums">01. Commande directe</span>
                  <h3 className="text-2xl font-black text-[#142019] mt-2">
                    Tablettes par table & commandes multi-convives
                  </h3>
                  <p className="text-[#5A6860] mt-2 max-w-2xl leading-relaxed">
                    Vos clients indiquent leur table et le nombre de personnes, saisissent chaque choix individuellement
                    avec options (piment, extra plantain, fromage) puis valident avec un reçu clair avant l’envoi groupé.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { src: '/images/item_bissap_glace.jpg', name: 'Foléré Glacé', price: '1 200 FCFA' },
                    { src: '/images/item_gingembre_passion.jpg', name: 'Gingembre Passion', price: '1 500 FCFA' },
                    { src: '/images/item_alloco_dore.jpg', name: 'Alloco Doré', price: '1 500 FCFA' },
                  ].map((dish) => (
                    <div key={dish.name} className="rounded-xl overflow-hidden border border-[#E4E9E6] bg-[#F7F8F7]">
                      <div className="aspect-[4/3] overflow-hidden">
                        <DishImage src={dish.src} alt={dish.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-2.5 flex items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-[#142019] truncate">{dish.name}</span>
                        <span className="font-black text-[#CE1126] tabular-nums whitespace-nowrap hidden sm:inline">
                          {dish.price}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Feature 02 — compact dark highlight */}
              <div className="md:col-span-2 bg-[#142019] text-white rounded-2xl p-7 flex flex-col justify-between relative overflow-hidden">
                <div className="cameroon-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                <div>
                  <span className="text-xs font-bold text-[#FCD116] tabular-nums">02. Temps réel</span>
                  <h3 className="text-xl font-black mt-2 leading-snug">
                    Attribution intelligente aux serveurs libres
                  </h3>
                  <p className="text-sm text-white/75 mt-3 leading-relaxed">
                    Dès que la cuisine valide « Terminée », MboaEATS sélectionne automatiquement le serveur disponible
                    ayant le moins de commandes actives en salle.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between text-xs font-bold">
                  <span className="text-[#FCD116]">
                    <i className="fa-solid fa-people-arrows mr-2" aria-hidden="true" />
                    Équilibrage automatique
                  </span>
                  <i className="fa-solid fa-check text-[#00C497]" aria-hidden="true" />
                </div>
              </div>

              {/* Features 03, 04, 05 */}
              {[
                {
                  num: '03',
                  icon: 'fa-solid fa-chair',
                  title: 'Plan de tables par zones',
                  desc: 'Visualisez en un coup d’œil vos tables libres, occupées, réservées ou fusionnées entre Salle principale, Terrasse, Salon VIP et Bar.',
                },
                {
                  num: '04',
                  icon: 'fa-solid fa-receipt',
                  title: 'Séparation Cuisine (KOT) & Bar (BOT)',
                  desc: 'Les boissons et milkshakes partent instantanément vers le bar pendant que les grillades, burgers et wraps s’affichent en cuisine.',
                },
                {
                  num: '05',
                  icon: 'fa-solid fa-boxes-stacked',
                  title: 'Stocks & alertes automatiques',
                  desc: 'Chaque commande décrémente vos quantités disponibles et remonte immédiatement les plats sous le seuil critique dans le tableau de bord.',
                },
              ].map((feat) => (
                <div
                  key={feat.num}
                  className="md:col-span-2 bg-white border border-[#E4E9E6] rounded-2xl p-6 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-10 h-10 rounded-lg bg-[#EBF5F2] text-[#007A5E] inline-flex items-center justify-center">
                      <i className={feat.icon} aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-[#5A6860] tabular-nums">{feat.num}.</span>
                  </div>
                  <h3 className="text-lg font-black text-[#142019]">{feat.title}</h3>
                  <p className="text-sm text-[#5A6860] mt-2 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* APERÇU INTERACTIF DES INTERFACES */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-sm font-bold text-[#007A5E] mb-2">Conception pensée pour le terrain</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight">
                Une interface claire sur ordinateur, tablette et mobile
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-[#F2F4F2] rounded-xl max-w-fit mx-auto mb-10">
              {(Object.keys(previews) as Array<keyof typeof previews>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreviewTab(key)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
                    previewTab === key
                      ? 'bg-white text-[#007A5E] shadow-xs'
                      : 'text-[#5A6860] hover:text-[#142019]'
                  }`}
                >
                  <i className={previews[key].icon} aria-hidden="true" />
                  {previews[key].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#F7F8F7] border border-[#E4E9E6] rounded-2xl p-6 sm:p-10">
              <div className="lg:col-span-5 space-y-5">
                <h3 className="text-2xl sm:text-3xl font-black text-[#142019] leading-tight">
                  {currentPreview.title}
                </h3>
                <p className="text-[#4A5750] leading-relaxed">{currentPreview.desc}</p>
                <button
                  type="button"
                  onClick={() => onSelectRole(currentPreview.role)}
                  className="px-6 py-3 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  {currentPreview.cta}
                  <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
                </button>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl overflow-hidden border border-[#DCE3DE] bg-white shadow-md aspect-[16/10]">
                  <img
                    src={currentPreview.image}
                    alt={currentPreview.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SOLUTIONS PAR SECTEUR — Foodiv Segments */}
        <section id="solutions" className="py-16 lg:py-20 bg-[#F7F8F7] border-y border-[#E4E9E6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-bold text-[#CE1126] mb-2">Pour chaque type d’établissement</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight">
                Adapté à votre rythme de service
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { key: 'single', label: 'Restaurants & Cafés', icon: 'fa-solid fa-utensils' },
                { key: 'chain', label: 'Chaînes Multi-sites', icon: 'fa-solid fa-store' },
                { key: 'cloud', label: 'Dark Kitchens', icon: 'fa-solid fa-kitchen-set' },
                { key: 'hotel', label: 'Hôtels & Lounges', icon: 'fa-solid fa-hotel' },
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setActiveSegment(seg.key as typeof activeSegment)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer border ${
                    activeSegment === seg.key
                      ? 'bg-[#142019] text-white border-[#142019]'
                      : 'bg-white text-[#4A5750] border-[#E4E9E6] hover:border-[#007A5E]'
                  }`}
                >
                  <i className={seg.icon} aria-hidden="true" />
                  {seg.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white rounded-2xl border border-[#E4E9E6] overflow-hidden">
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#142019]">{currentSegment.title}</h3>
                  <p className="text-[#4A5750] mt-3 leading-relaxed">{currentSegment.description}</p>
                  <ul className="mt-6 space-y-3">
                    {currentSegment.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-3 text-sm font-bold text-[#142019]">
                        <i className="fa-solid fa-circle-check text-[#007A5E] mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8 pt-6 border-t border-[#E4E9E6] flex items-center gap-4">
                  <span className="text-3xl font-black text-[#CE1126] tabular-nums">{currentSegment.metric}</span>
                  <span className="text-sm text-[#5A6860] leading-snug max-w-xs">{currentSegment.metricLabel}</span>
                </div>
              </div>
              <div className="lg:col-span-6 min-h-[260px]">
                <DishImage
                  src={currentSegment.image}
                  alt={currentSegment.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* TÉMOIGNAGES */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-bold text-[#007A5E] mb-2">Ils nous font confiance</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight">
                Adopté par les équipes exigeantes en salle
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote:
                    'Avant MboaEATS, les bons papier se perdaient entre la terrasse et la braise. Aujourd’hui tout part en un clic et nos serveurs reçoivent la table exacte dès que le plat est prêt.',
                  name: 'Hervé Njoya',
                  role: 'Gérant · Le Grill de Bonapriso, Douala',
                  initials: 'HN',
                },
                {
                  quote:
                    'La saisie par convive sur la tablette a changé nos dîners de groupe. Plus de confusion sur qui a pris le poulet braisé ou le poisson sans piment.',
                  name: 'Chantal Mbia',
                  role: 'Fondatrice · Saveurs du Mfoundi, Yaoundé',
                  initials: 'CM',
                },
                {
                  quote:
                    'Zéro commission sur nos commandes directes et un tableau de bord clair en FCFA. J’identifie mes meilleurs plats et les stocks faibles en moins de dix secondes.',
                  name: 'Armand Tchuente',
                  role: 'Directeur · Kribi Bay Lounge',
                  initials: 'AT',
                },
              ].map((t) => (
                <figure
                  key={t.name}
                  className="bg-[#F7F8F7] border border-[#E4E9E6] rounded-2xl p-6 flex flex-col justify-between"
                >
                  <blockquote className="text-sm sm:text-base text-[#142019] leading-relaxed">
                    « {t.quote} »
                  </blockquote>
                  <figcaption className="mt-6 pt-4 border-t border-[#E4E9E6] flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#007A5E] text-white text-xs font-black inline-flex items-center justify-center shrink-0">
                      {t.initials}
                    </span>
                    <div>
                      <p className="text-sm font-black text-[#142019]">{t.name}</p>
                      <p className="text-xs text-[#5A6860]">{t.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* TARIFS — Foodiv 3-tier transparent pricing in FCFA */}
        <section id="tarifs" className="py-16 lg:py-20 bg-[#F7F8F7] border-y border-[#E4E9E6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-sm font-bold text-[#007A5E] mb-2">Tarifs transparents</p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight">
                Zéro commission, un forfait simple en FCFA
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {[
                {
                  name: 'Découverte',
                  audience: 'Pour démarrer et tester la commande sur tablette',
                  price: '0 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Démarrer gratuitement',
                  features: [
                    'Jusqu’à 5 tables actives',
                    'Menu digital avec photos et options',
                    'Envoi direct en cuisine (KDS)',
                    'Reçus numériques récapitulatifs',
                  ],
                },
                {
                  name: 'Essentiel',
                  audience: 'Pour les restaurants et grillades en croissance',
                  price: '19 000 FCFA',
                  period: '/ mois',
                  featured: true,
                  cta: 'Choisir Essentiel',
                  features: [
                    'Tables et zones illimitées',
                    'Attribution auto aux serveurs disponibles',
                    'Séparation Cuisine (KOT) & Bar (BOT)',
                    'Gestion du stock & alertes automatiques',
                    'Support prioritaire WhatsApp 7j/7',
                  ],
                },
                {
                  name: 'Croissance',
                  audience: 'Pour chaînes, hôtels et grands établissements',
                  price: '39 000 FCFA',
                  period: '/ mois',
                  featured: false,
                  cta: 'Demander une démo',
                  features: [
                    'Multi-établissements centralisé',
                    'Rapports avancés des ventes par serveur',
                    'Intégration Mobile Money & imprimantes',
                    'Formation des équipes sur site',
                  ],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl p-7 flex flex-col justify-between ${
                    plan.featured
                      ? 'bg-[#142019] text-white border border-[#142019] shadow-xl relative overflow-hidden'
                      : 'bg-white text-[#142019] border border-[#E4E9E6]'
                  }`}
                >
                  {plan.featured && (
                    <div className="cameroon-bar h-1 absolute top-0 inset-x-0" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-black">{plan.name}</h3>
                      {plan.featured && (
                        <span className="text-xs font-bold text-[#FCD116]">Le plus choisi</span>
                      )}
                    </div>
                    <p className={`text-sm mt-1.5 ${plan.featured ? 'text-white/75' : 'text-[#5A6860]'}`}>
                      {plan.audience}
                    </p>
                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="text-3xl font-black tabular-nums">{plan.price}</span>
                      <span className={`text-sm ${plan.featured ? 'text-white/65' : 'text-[#5A6860]'}`}>
                        {plan.period}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-3 pt-6 border-t border-current/10">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm">
                          <i
                            className={`fa-solid fa-check mt-1 shrink-0 ${
                              plan.featured ? 'text-[#FCD116]' : 'text-[#007A5E]'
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
                    onClick={() => (plan.name === 'Croissance' ? document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }) : onSelectRole('client'))}
                    className={`mt-8 w-full py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                      plan.featured
                        ? 'bg-[#007A5E] hover:bg-[#009472] text-white'
                        : 'bg-[#F2F4F2] hover:bg-[#007A5E] text-[#142019] hover:text-white'
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT / DÉMO PERSONNALISÉE */}
        <section id="contact" className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-sm font-bold text-[#CE1126]">Parlons de votre restaurant</p>
                <h2 className="text-3xl sm:text-4xl font-black text-[#142019] tracking-tight">
                  Planifiez une mise en place rapide avec notre équipe
                </h2>
                <p className="text-[#5A6860] leading-relaxed">
                  Basés à Douala et Yaoundé, nous accompagnons la création de votre carte digitale et la formation de
                  vos équipes en salle et en cuisine.
                </p>
                <div className="space-y-3 pt-2 text-sm font-bold text-[#142019]">
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-location-dot text-[#007A5E] w-5 text-center" aria-hidden="true" />
                    Bonapriso, Douala · Bastos, Yaoundé
                  </p>
                  <p className="flex items-center gap-3 tabular-nums">
                    <i className="fa-solid fa-phone text-[#007A5E] w-5 text-center" aria-hidden="true" />
                    +237 6 90 00 00 00
                  </p>
                  <p className="flex items-center gap-3">
                    <i className="fa-solid fa-envelope text-[#007A5E] w-5 text-center" aria-hidden="true" />
                    bonjour@mboaeats.cm
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#F7F8F7] border border-[#E4E9E6] rounded-2xl p-6 sm:p-8">
                {formSubmitted ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-[#EBF5F2] text-[#007A5E] inline-flex items-center justify-center text-2xl">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" />
                    </div>
                    <h3 className="text-2xl font-black text-[#142019]">Demande bien reçue</h3>
                    <p className="text-[#5A6860] max-w-md mx-auto">
                      Merci {contactForm.name}. Un conseiller MboaEATS vous recontactera très vite pour configurer{' '}
                      <span className="font-bold text-[#142019]">{contactForm.restaurant}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSubmitted(false);
                        setContactForm({ name: '', restaurant: '', phone: '', email: '' });
                      }}
                      className="text-sm font-bold text-[#007A5E] hover:underline cursor-pointer"
                    >
                      Envoyer une autre demande
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#142019] mb-1.5" htmlFor="lead-name">
                          Nom complet
                        </label>
                        <input
                          id="lead-name"
                          type="text"
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="Ex : Alain Mbarga"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#D4DCD7] focus:border-[#007A5E] focus:ring-2 focus:ring-[#007A5E]/15 outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#142019] mb-1.5" htmlFor="lead-rest">
                          Nom du restaurant
                        </label>
                        <input
                          id="lead-rest"
                          type="text"
                          value={contactForm.restaurant}
                          onChange={(e) => setContactForm({ ...contactForm, restaurant: e.target.value })}
                          placeholder="Ex : Le Mboa Grill"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#D4DCD7] focus:border-[#007A5E] focus:ring-2 focus:ring-[#007A5E]/15 outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#142019] mb-1.5" htmlFor="lead-phone">
                          Téléphone / WhatsApp
                        </label>
                        <input
                          id="lead-phone"
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="Ex : +237 6XX XX XX XX"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#D4DCD7] focus:border-[#007A5E] focus:ring-2 focus:ring-[#007A5E]/15 outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#142019] mb-1.5" htmlFor="lead-email">
                          Adresse e-mail
                        </label>
                        <input
                          id="lead-email"
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="contact@restaurant.cm"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-[#D4DCD7] focus:border-[#007A5E] focus:ring-2 focus:ring-[#007A5E]/15 outline-none text-sm"
                        />
                      </div>
                    </div>

                    {formError && (
                      <p className="text-sm font-bold text-[#CE1126] flex items-center gap-2">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl bg-[#007A5E] hover:bg-[#00614B] text-white font-bold text-sm transition-colors cursor-pointer"
                    >
                      Demander ma démonstration gratuite
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Clean Footer */}
      <footer className="bg-[#142019] text-white border-t border-white/10">
        <div className="cameroon-bar h-1 w-full" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
            <div className="space-y-3">
              <BrandLogo inverted />
              <p className="text-sm text-white/70 leading-relaxed max-w-xs">
                Plateforme camerounaise de commande directe et gestion restaurant tout-en-un, sans commission.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#FCD116] mb-3">Produit</h4>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <button type="button" onClick={() => onSelectRole('client')} className="hover:text-white cursor-pointer">
                    Tablette Client
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onSelectRole('server')} className="hover:text-white cursor-pointer">
                    Espace Serveur
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onSelectRole('kitchen')} className="hover:text-white cursor-pointer">
                    Écran Cuisine (KDS)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onSelectRole('admin')} className="hover:text-white cursor-pointer">
                    Tableau de bord Admin
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#FCD116] mb-3">Navigation</h4>
              <ul className="space-y-2 text-sm text-white/75">
                <li><a href="#fonctionnalites" className="hover:text-white">Fonctionnalités</a></li>
                <li><a href="#solutions" className="hover:text-white">Solutions</a></li>
                <li><a href="#tarifs" className="hover:text-white">Tarifs</a></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#FCD116] mb-3">Réseaux</h4>
              <div className="flex items-center gap-3 text-white/80">
                <a href="#contact" aria-label="Facebook" className="w-9 h-9 rounded-lg bg-white/10 hover:bg-[#007A5E] flex items-center justify-center transition-colors">
                  <i className="fa-brands fa-facebook-f text-sm" aria-hidden="true" />
                </a>
                <a href="#contact" aria-label="Instagram" className="w-9 h-9 rounded-lg bg-white/10 hover:bg-[#007A5E] flex items-center justify-center transition-colors">
                  <i className="fa-brands fa-instagram text-sm" aria-hidden="true" />
                </a>
                <a href="#contact" aria-label="WhatsApp" className="w-9 h-9 rounded-lg bg-white/10 hover:bg-[#007A5E] flex items-center justify-center transition-colors">
                  <i className="fa-brands fa-whatsapp text-sm" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} MboaEATS. Tous droits réservés.</p>
            <p>Douala & Yaoundé, Cameroun</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
