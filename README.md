# 🍔 FastFood OS - Système de Gestion de Restaurant

FastFood OS est une plateforme complète et moderne de gestion pour la restauration rapide. Conçue pour être exécutée localement, elle intègre un système de Point de Vente (POS) tactile, un écran de suivi pour la cuisine (KDS), et un tableau de bord analytique pour l'administration. 

L'application fonctionne en **temps réel** grâce à des WebSockets, garantissant une synchronisation instantanée entre la caisse, la cuisine et le bureau du gérant.

---

## 🚀 Fonctionnalités Principales

L'application est divisée en trois espaces de travail distincts, accessibles depuis un écran de connexion moderne :

### 📱 1. Point de Vente (Caisse / POS)
Interface tactile ultra-rapide optimisée pour la prise de commande.
* **Types de commande :** Sélection facile entre "Sur place" et "À emporter".
* **Catalogue interactif :** Navigation par catégories (Burgers, Wraps, Accompagnements, Boissons, Desserts) avec images haute qualité.
* **Gestion des options :** Ajout de suppléments personnalisés (ex: *+ Extra Fromage*, *+ Bacon*) avec mise à jour dynamique du prix.
* **Panier intelligent :** Ajustement des quantités, calcul automatique du total, et suppression des articles à 0.
* **Alertes de stock :** Affichage visuel des stocks faibles et blocage automatique des produits en rupture de stock.
* **Encaissement :** Gestion des paiements (Espèces, Carte Bancaire, Mobile Money).
* **Reçu de commande :** Génération automatique d'un ticket de caisse détaillé après le paiement.

### 👨‍🍳 2. Écran Cuisine (KDS - Kitchen Display System)
Interface sombre (Dark Mode) conçue pour la lisibilité et l'efficacité en environnement de cuisine.
* **Suivi en temps réel :** Apparition instantanée des nouvelles commandes payées.
* **Détails clairs :** Affichage du numéro de commande, du type (Sur place/À emporter), du temps écoulé, des quantités et des options/suppléments demandés.
* **Gestion des statuts :** Les cuisiniers peuvent faire avancer la commande d'un simple clic : *En attente* ➔ *En préparation* ➔ *Prête à servir*.
* **File d'attente des livraisons :** Colonne dédiée aux commandes prêtes en attente de remise au client.

### 📊 3. Tableau de Bord (Admin Dashboard)
Espace de gestion et d'analyse pour le gérant du restaurant.
* **Statistiques en direct :** Chiffre d'affaires du jour, nombre de commandes, et total des articles vendus.
* **Top Produits :** Classement des 5 produits les plus vendus.
* **Graphiques :** Visualisation des ventes par catégorie.
* **Gestion des stocks :** Alertes visuelles pour les produits dont le stock est inférieur ou égal à 10.
* **Gestion du Menu (CRUD) :** Interface complète pour Ajouter, Modifier (prix, catégorie, stock initial, image) ou Supprimer des produits du catalogue en temps réel.

---

## 🛠️ Stack Technique

L'application utilise une architecture moderne orientée performance et temps réel :

* **Frontend :** React 19, Next.js 15 (App Router)
* **Styling :** Tailwind CSS 4, Lucide React (Icônes)
* **State Management :** Zustand (Gestion d'état global)
* **Backend :** Node.js, Express
* **Temps Réel :** Socket.io (Client & Serveur)
* **Graphiques :** Recharts
* **Base de données :** Mock Data en mémoire (JSON/Objets JS) pour une exécution locale sans configuration complexe.

---

## ⚙️ Installation et Lancement

L'application est configurée pour lancer simultanément le serveur Express (Backend + WebSockets) et Next.js (Frontend).

1. **Installer les dépendances :**
   ```bash
   npm install
   ```

2. **Lancer l'application en mode développement :**
   ```bash
   npm run dev
   ```

3. **Accéder à l'application :**
   Ouvrez votre navigateur à l'adresse `http://localhost:3000`.

---

## 🏗️ Architecture des Données (Mock)

L'application simule une base de données complète en mémoire :
* **Produits :** Gèrent leur prix, catégorie, image, stock et options disponibles.
* **Commandes :** Stockent les articles, les options choisies, le type de commande, le statut de préparation et le statut de paiement.
* **Décrémentation des stocks :** À chaque commande validée, le stock des produits concernés est automatiquement déduit côté serveur.
