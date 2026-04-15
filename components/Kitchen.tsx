'use client';

import { useStore } from '@/store/useStore';
import { Clock, CheckCircle, ChefHat, Play, UtensilsCrossed } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Kitchen() {
  const { orders, updateOrderStatus } = useStore();

  const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'preparing');
  const finishedOrders = orders.filter(o => o.status === 'finished');

  return (
    <div className="h-screen bg-gray-50 text-gray-900 p-6 flex flex-col font-sans overflow-hidden">
      <header className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-black text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 bg-orange-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-orange-200">
            <ChefHat className="w-7 h-7" />
          </div>
          En Cuisine
          <span className="bg-gray-200 text-gray-600 text-sm py-1.5 px-4 rounded-full ml-2">
            {activeOrders.length} en cours
          </span>
        </h2>
      </header>
      
      <div className="flex gap-6 h-full overflow-hidden">
        {/* Active Orders */}
        <div className="flex-1 overflow-y-auto pr-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {activeOrders.map(order => (
              <div 
                key={order.id} 
                className={`rounded-3xl p-6 border flex flex-col transition-all shadow-sm ${
                  order.status === 'pending' 
                    ? 'bg-white border-gray-100' 
                    : 'bg-orange-50 border-orange-200 shadow-orange-100'
                }`}
              >
                <div className="flex justify-between items-start mb-5">
                  <div>
                    <span className="text-4xl font-black text-gray-900">#{order.id.toUpperCase()}</span>
                    <div className="text-lg font-bold text-orange-600">Table {order.tableId}</div>
                    <div className="text-sm text-gray-400 flex items-center gap-1.5 mt-1 font-medium">
                      <Clock className="w-4 h-4" />
                      {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true, locale: fr })}
                    </div>
                  </div>
                  <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider ${
                    order.status === 'pending' 
                      ? 'bg-gray-100 text-gray-600' 
                      : 'bg-orange-500 text-white animate-pulse'
                  }`}>
                    {order.status === 'pending' ? 'En attente' : 'En prépa'}
                  </span>
                </div>

                <div className="flex-1 bg-gray-50 rounded-2xl p-5 mb-6 overflow-y-auto">
                  <ul className="space-y-4">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-4">
                        <span className="bg-gray-200 text-gray-900 min-w-[36px] h-9 rounded-xl flex items-center justify-center font-black text-lg">
                          {item.quantity}
                        </span>
                        <div>
                          <span className="font-bold text-lg text-gray-900 leading-tight block">{item.name}</span>
                          {item.selectedOptions && item.selectedOptions.length > 0 && (
                            <div className="text-sm text-orange-600 mt-1 font-medium">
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

                <button 
                  onClick={() => updateOrderStatus(order.id, order.status === 'pending' ? 'preparing' : 'finished')}
                  className={`w-full py-5 rounded-2xl font-black text-lg transition flex items-center justify-center gap-3 shadow-lg ${
                    order.status === 'pending' 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200' 
                      : 'bg-green-600 hover:bg-green-700 text-white shadow-green-200'
                  }`}
                >
                  {order.status === 'pending' ? <Play className="w-5 h-5 fill-current" /> : <CheckCircle className="w-6 h-6" />}
                  {order.status === 'pending' ? 'Commencer' : 'Terminer'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Finished Orders */}
        <div className="w-96 flex flex-col bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black flex items-center gap-3 text-green-600">
              <CheckCircle className="w-7 h-7" />
              Commandes Prêtes
            </h2>
            <span className="bg-green-100 text-green-700 font-black px-4 py-1.5 rounded-full">
              {finishedOrders.length}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-4">
            {finishedOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <UtensilsCrossed className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-bold">Aucune commande prête</p>
              </div>
            ) : (
              finishedOrders.map(order => (
                <div key={order.id} className="bg-gray-50 rounded-2xl p-5 border border-gray-100 hover:border-green-200 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-2xl font-black text-gray-900">#{order.id.toUpperCase()}</span>
                      <div className="text-lg font-bold text-green-600">Table {order.tableId}</div>
                    </div>
                    <span className="text-green-600 text-xs font-black bg-green-100 px-3 py-1 rounded-lg uppercase">Prête</span>
                  </div>
                  <p className="text-gray-500 text-sm font-bold">{order.items.reduce((acc, item) => acc + item.quantity, 0)} articles</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
