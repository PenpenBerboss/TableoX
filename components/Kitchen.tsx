'use client';

import { useStore } from '@/store/useStore';
import { Clock, CheckCircle, ChefHat, Play, UtensilsCrossed } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Kitchen() {
  const { orders, updateOrderStatus } = useStore();

  const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'preparing');
  const readyOrders = orders.filter(o => o.status === 'ready');

  return (
    <div className="h-full bg-[#1a1c23] text-gray-100 p-6 overflow-hidden flex flex-col font-sans">
      <div className="flex gap-6 h-full">
        {/* Active Orders */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black flex items-center gap-3 text-white">
              <div className="w-10 h-10 bg-orange-500/20 text-orange-500 rounded-xl flex items-center justify-center">
                <ChefHat className="w-6 h-6" />
              </div>
              En Cuisine
              <span className="bg-gray-800 text-gray-400 text-sm py-1 px-3 rounded-full ml-2">
                {activeOrders.length} commandes
              </span>
            </h2>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {activeOrders.map(order => (
                <div 
                  key={order.id} 
                  className={`rounded-2xl p-5 border-2 flex flex-col transition-all ${
                    order.status === 'pending' 
                      ? 'bg-[#252830] border-gray-700/50 hover:border-gray-600' 
                      : 'bg-orange-900/20 border-orange-500/50 shadow-[0_0_30px_rgba(249,115,22,0.1)]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <span className="text-3xl font-black text-white">#{order.id.toUpperCase()}</span>
                      <div className="text-sm text-gray-400 flex items-center gap-1.5 mt-2 font-medium">
                        <Clock className="w-4 h-4" />
                        {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true, locale: fr })}
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
                      order.status === 'pending' 
                        ? 'bg-gray-800 text-gray-300' 
                        : 'bg-orange-500 text-white animate-pulse'
                    }`}>
                      {order.status === 'pending' ? 'En attente' : 'En préparation'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-4">
                    <span className={`text-xs font-bold px-2 py-1 rounded-md ${
                      order.orderType === 'dine_in' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'
                    }`} >
                      {order.orderType === 'dine_in' ? 'Sur place' : 'À emporter'}
                    </span>
                  </div>

                  <div className="flex-1 bg-[#1a1c23] rounded-xl p-4 mb-6 overflow-y-auto">
                    <ul className="space-y-4">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="bg-gray-800 text-white min-w-[32px] h-8 rounded-lg flex items-center justify-center font-bold text-lg">
                            {item.quantity}
                          </span>
                          <div>
                            <span className="font-bold text-lg text-gray-200 leading-tight block">{item.name}</span>
                            {item.selectedOptions && item.selectedOptions.length > 0 && (
                              <div className="text-sm text-orange-400 mt-1 font-medium">
                                {item.selectedOptions.map((opt, i) => (
                                  <span key={i} className="block">+ {opt.name}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto">
                    {order.status === 'pending' ? (
                      <button 
                        onClick={() => updateOrderStatus(order.id, 'preparing')}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-lg transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                      >
                        <Play className="w-5 h-5 fill-current" />
                        Commencer
                      </button>
                    ) : (
                      <button 
                        onClick={() => updateOrderStatus(order.id, 'ready')}
                        className="w-full py-4 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold text-lg transition flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
                      >
                        <CheckCircle className="w-6 h-6" />
                        Prête à servir
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Ready Orders (To be delivered) */}
        <div className="w-96 flex flex-col bg-[#252830] rounded-3xl p-6 border border-gray-800">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-green-400">
              <CheckCircle className="w-6 h-6" />
              Commandes Prêtes
            </h2>
            <span className="bg-green-500/20 text-green-400 font-bold px-3 py-1 rounded-full">
              {readyOrders.length}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-4">
            {readyOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-600">
                <UtensilsCrossed className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-medium">Aucune commande en attente</p>
              </div>
            ) : (
              readyOrders.map(order => (
                <div key={order.id} className="bg-[#1a1c23] rounded-2xl p-5 border border-green-900/30 hover:border-green-500/50 transition-colors group">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-2xl font-black text-white">#{order.id.toUpperCase()}</span>
                      <span className={`block text-xs font-bold mt-1 ${
                        order.orderType === 'dine_in' ? 'text-blue-400' : 'text-purple-400'
                      }`}>
                        {order.orderType === 'dine_in' ? 'Sur place' : 'À emporter'}
                      </span>
                    </div>
                    <span className="text-green-400 text-sm font-bold bg-green-500/10 px-2 py-1 rounded-md">Prête</span>
                  </div>
                  <p className="text-gray-400 text-sm mb-5 font-medium">{order.items.reduce((acc, item) => acc + item.quantity, 0)} articles au total</p>
                  <button 
                    onClick={() => updateOrderStatus(order.id, 'delivered')}
                    className="w-full py-3 bg-gray-800 group-hover:bg-green-600 text-gray-300 group-hover:text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Marquer comme livrée
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
