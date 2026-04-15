'use client';

import { useStore } from '@/store/useStore';
import { Utensils, CheckCircle, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function ServerInterface() {
  const { orders, updateOrderStatus } = useStore();
  
  // Filter for finished orders that need to be served
  const finishedOrders = orders.filter(o => o.status === 'finished');

  const handleServe = (orderId: string) => {
    updateOrderStatus(orderId, 'served');
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen font-sans">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-black text-gray-900">Commandes à servir</h2>
        <span className="bg-blue-100 text-blue-800 font-bold px-4 py-2 rounded-full">
          {finishedOrders.length} commandes prêtes
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {finishedOrders.map(order => (
          <div key={order.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-2xl font-black text-gray-900">Table {order.tableId}</h3>
                <p className="text-sm text-gray-500 font-medium">Commande #{order.id.toUpperCase()}</p>
              </div>
              <div className="bg-green-100 text-green-700 p-2 rounded-lg">
                <Utensils className="w-6 h-6" />
              </div>
            </div>
            
            <div className="text-sm text-gray-400 flex items-center gap-1.5 mb-6 font-medium">
              <Clock className="w-4 h-4" />
              Prête depuis {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true, locale: fr })}
            </div>

            <button 
              onClick={() => handleServe(order.id)}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg transition flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              Marquer comme servi
            </button>
          </div>
        ))}
        
        {finishedOrders.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400">
            <Utensils className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-xl font-bold">Aucune commande à servir pour le moment</p>
          </div>
        )}
      </div>
    </div>
  );
}

