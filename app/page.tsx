'use client';

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import ServerInterface from '@/components/ServerInterface';
import Kitchen from '@/components/Kitchen';
import Dashboard from '@/components/Dashboard';
import ClientTablet from '@/components/ClientTablet';
import { MonitorSmartphone, ChefHat, LayoutDashboard, ArrowRight, TabletSmartphone } from 'lucide-react';

export default function Home() {
  const { userRole, setUserRole, connectSocket } = useStore();

  useEffect(() => {
    connectSocket();
  }, [connectSocket]);

  if (!userRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-10 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] max-w-4xl w-full grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-600/30">
              <MonitorSmartphone className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">FastFood OS</h1>
            <p className="text-lg text-gray-500 mb-8 leading-relaxed">
              Le système de gestion complet pour votre restaurant. Choisissez votre rôle pour accéder à votre espace de travail.
            </p>
          </div>
          
          <div className="space-y-4">
            <button 
              onClick={() => setUserRole('server')}
              className="w-full p-6 bg-white border-2 border-gray-100 rounded-2xl hover:border-blue-600 hover:shadow-lg hover:shadow-blue-600/10 transition-all group flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <MonitorSmartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Serveur</h3>
                  <p className="text-sm text-gray-500">Service et suivi des commandes</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-blue-600 transition-colors" />
            </button>

            <button 
              onClick={() => setUserRole('kitchen')}
              className="w-full p-6 bg-white border-2 border-gray-100 rounded-2xl hover:border-orange-500 hover:shadow-lg hover:shadow-orange-500/10 transition-all group flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <ChefHat className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Cuisine (KDS)</h3>
                  <p className="text-sm text-gray-500">Suivi et préparation des commandes</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-orange-500 transition-colors" />
            </button>

            <button 
              onClick={() => setUserRole('client')}
              className="w-full p-6 bg-white border-2 border-gray-100 rounded-2xl hover:border-green-500 hover:shadow-lg hover:shadow-green-500/10 transition-all group flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center group-hover:bg-green-600 group-hover:text-white transition-colors">
                  <TabletSmartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Client (Tablette)</h3>
                  <p className="text-sm text-gray-500">Passer une commande</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-green-600 transition-colors" />
            </button>

            <button 
              onClick={() => setUserRole('admin')}
              className="w-full p-6 bg-white border-2 border-gray-100 rounded-2xl hover:border-gray-900 hover:shadow-lg transition-all group flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-100 text-gray-700 rounded-xl flex items-center justify-center group-hover:bg-gray-900 group-hover:text-white transition-colors">
                  <LayoutDashboard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Dashboard Admin</h3>
                  <p className="text-sm text-gray-500">Statistiques et gestion du menu</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-gray-900 transition-colors" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {userRole !== 'client' && (
        <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">
            {userRole === 'server' && 'Espace Serveur'}
            {userRole === 'kitchen' && 'Écran Cuisine'}
            {userRole === 'admin' && 'Tableau de Bord'}
          </h1>
          <button 
            onClick={() => setUserRole(null)}
            className="text-sm text-gray-500 hover:text-gray-800"
          >
            Retour au menu
          </button>
        </header>
      )}

      <main className="flex-1 overflow-hidden">
        {userRole === 'server' && <ServerInterface />}
        {userRole === 'kitchen' && <Kitchen />}
        {userRole === 'admin' && <Dashboard />}
        {userRole === 'client' && <ClientTablet />}
      </main>
    </div>
  );
}
