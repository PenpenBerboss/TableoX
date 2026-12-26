# TableoX : plateforme multi-établissements de commande, cuisine et facturation

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Three.js](https://img.shields.io/badge/Three.js-0.188-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)

## Résumé

**TableoX** est une plateforme SaaS multi-établissements dédiée aux restaurants, bars d'hôtels, snacks, cafés et lounges. Chaque institution qui souscrit crée sa propre instance isolée (carte, tables, personnel, devises, logo, facturation et commandes) tout en conservant un suivi temps réel entre les clients, la salle, la cuisine, la caisse et le portail Super Administrateur.

L'application associe un frontend **Next.js 15 / React 19** animé (Three.js, Motion, Recharts, FontAwesome) à un serveur **Express 5** unifié avec **Socket.io** et persistance simulée par instance.

---

## Fonctionnalités

| Espace | Principales fonctionnalités |
| --- | --- |
| **Super Administrateur** | Gestion multi-institutions (restaurants, bars d'hôtels, snacks), plans tarifaires, devises, accès rapide à chaque espace et journal global des notifications SMS & WhatsApp |
| **Tablette Client** | Sélection de table sur grille ou plan 3D isométrique, accueil sur place / à emporter / livraison, table 3D adaptée au nombre de convives, carte 3D interactive avec glisser-déposer et cercles d'options, suivi livraison et paiement Mobile Money / Carte / Espèces |
| **Serveur & Salle** | Plan de salle 2D et 3D temps réel, prise en charge automatique des commandes prêtes, gestion des statuts de tables et suivi des encaissements |
| **Cuisine (KDS)** | Écran cuisine 2D et vue 3D interactive avec tickets KOT (cuisine) et BOT (bar), chronomètre en direct et validation par étape |
| **Caisse** | Encaissement Orange Money, MTN MoMo, carte bancaire ou espèces, validation des transactions, génération de factures QR et impression thermique (TPE) |
| **Administration** | Tableau de bord analytique, CRUD complet (menu, catégories, tables, équipe), configuration fiscale multi-devises africaines (FCFA CEMAC/UEMOA, Cedi, Naira, Rand, etc.), gestion du logo établissement et générateur de QR codes par table |

## Vue d'ensemble technique

```text
Navigateur
    │
    ├── Next.js 15 + React 19 + TypeScript + Tailwind CSS 4
    │   ├── Zustand : état temps réel et panier client isolé
    │   ├── Three.js : plan de salle 3D, table 3D, cuisine 3D, serveur 3D et facture 3D
    │   ├── Motion & FontAwesome : animations fluides et iconographie unifiée
    │   ├── Recharts : statistiques réseau et ventes par catégorie
    │   └── QRCode : génération et export PNG haute résolution
    │
    └── Serveur unifié Express 5 + Socket.io
            ├── Multi-tenant : instances isolées par établissement (/tmp/tableo-tenants.json)
            ├── WebSockets : synchronisation temps réel (commandes, tables, tickets, caisse)
            ├── Notifications : confirmation SMS et récapitulatif de facture WhatsApp (simulé)
            └── Upload API (/api/upload) : import d'images produits et logos vers /public/uploads
```

## Structure du projet

```text
.
├── app/                         # Point d'entrée Next.js App Router
│   ├── globals.css              # Thème global, police Inter et styles boutons
│   ├── icon.svg                 # Icône plateforme TableoX
│   ├── layout.tsx               # Métadonnées SEO, OpenGraph et chargement police Inter
│   └── page.tsx                 # Routeur principal multi-espaces
├── components/                  # Composants métier et visualisations 3D
│   ├── AdminSettings.tsx        # Paramètres établissement, logo, devises et QR codes
│   ├── Billing3DViewer.tsx      # Aperçu 3D de facture
│   ├── BrandLogo.tsx            # Variantes du logo TableoX
│   ├── CashierInterface.tsx     # Interface caisse et validation paiements
│   ├── ClientTablet.tsx         # Parcours complet tablette client et livraison
│   ├── Dashboard.tsx            # Espace administrateur complet (stats, CRUD)
│   ├── DeliveryTrackerModal.tsx # Suivi de livraison 2D temps réel
│   ├── InstitutionLogo.tsx      # Affichage du logo personnalisé de chaque établissement
│   ├── InstitutionOnboardingModal.tsx # Création et paiement d'un nouvel espace client
│   ├── Kitchen.tsx              # Écran cuisine KOT/BOT
│   ├── Kitchen3DViewer.tsx      # Scène cuisine 3D avec tickets interactifs
│   ├── LandingPage.tsx          # Page vitrine TableoX
│   ├── Menu3DShowcase.tsx       # Carte 3D avec cercles d'options et glisser-déposer
│   ├── PaymentModal.tsx         # Règlement Mobile Money, carte et espèces
│   ├── ReceiptModal.tsx         # Facture détaillée avec QR code et lien WhatsApp
│   ├── ReservationModal.tsx     # Prise de réservation et code d'accès table
│   ├── RestaurantFloor3D.tsx    # Plan isométrique 3D du restaurant
│   ├── ServerFloor3DViewer.tsx  # Scène salle 3D pour les serveurs
│   ├── ServerInterface.tsx      # Interface serveur et attribution de commandes
│   ├── SuperAdminInterface.tsx  # Portail créateur multi-institutions
│   └── Table3DViewer.tsx        # Prévisualisation 3D interactive de table (1 à 8 places)
├── lib/                         # Utilitaires métier (calcul TVA, formatage devises)
├── store/                       # Store global Zustand et client Socket.io
├── public/                      # Images produits, logos personnalisés, marque et uploads
├── server.ts                    # Serveur Express + Socket.io + moteur multi-tenant
├── .env.example                 # Variables d'environnement de référence
└── package.json                 # Dépendances et scripts Node.js
```

---

## Prérequis

* Node.js 22.6 ou plus récent (support natif de `--experimental-strip-types`, ou Node.js 20 avec exécuteur TypeScript)
* npm 10 ou plus récent

## Installation

```bash
git clone <URL_DU_DEPOT>
cd tableox
npm install
cp .env.example .env
```

Sous Windows (Invite de commandes), utilisez `copy .env.example .env`. Configurez les variables souhaitées dans `.env` sans jamais versionner ce fichier.

## Variables d'environnement

Ces variables sont configurées dans `.env` à partir de [`.env.example`](.env.example).

| Variable | Usage |
| --- | --- |
| `PORT` | Port HTTP du serveur unifié Express + Next.js (`3000` par défaut) |
| `NODE_ENV` | Environnement d'exécution (`development` ou `production`) |
| `APP_URL` | URL publique de l'application pour les liens partagés et QR codes |
| `SMS_API_URL`, `SMS_API_KEY` | Passerelle SMS optionnelle (laisser vide pour utiliser la simulation intégrée) |
| `WHATSAPP_API_URL`, `WHATSAPP_TOKEN` | Passerelle WhatsApp Business optionnelle (laisser vide pour utiliser la simulation intégrée) |

---

## Commandes

```bash
# Démarrer le serveur unifié (Express + Socket.io + Next.js en développement)
npm run dev

# Vérifier le typage TypeScript sans émettre de fichiers
npx tsc --noEmit

# Analyse ESLint du code
npm run lint

# Build de production Next.js
npm run build

# Lancer le serveur en production après build
npm start

# Nettoyer le cache de build Next.js
npm run clean
```

> Les données simulées multi-établissements sont persistées localement dans `/tmp/tableo-tenants.json`. Pour réinitialiser les établissements et commandes de démonstration, supprimez `/tmp/tableo-tenants.json` puis redémarrez le serveur.

## Sécurité et maintenance

* Ne versionnez jamais `.env` ni vos clés d'API SMS/WhatsApp.
* Les images et logos importés via `/api/upload` sont validés par type MIME (`png`, `jpg`, `webp`, `gif`) et limités à 4 Mo.
* Chaque établissement dispose d'un salon Socket.io dédié garantissant l'étanchéité de ses commandes, tables et paramètres de facturation.
* Après toute modification, lancez `npx tsc --noEmit`, `npm run lint` et `npm run build` avant la mise en ligne.

## Déploiement

Construisez d'abord l'application Next.js puis démarrez le serveur Node.js sur le port `3000` :

```bash
npm run build
npm start
```

---

## Support & Contact

* **Téléphone :** +237 692303995
* **E-mail :** contact@icigsarl.com

## Contribution

1. Créez une branche dédiée pour votre fonctionnalité ou correctif.
2. Utilisez exclusivement les icônes FontAwesome et la police Inter afin de préserver la cohérence visuelle.
3. Validez vos changements avec `npx tsc --noEmit`, `npm run lint` et `npm run build`.
4. Ouvrez une pull request décrivant les évolutions fonctionnelles et techniques.
