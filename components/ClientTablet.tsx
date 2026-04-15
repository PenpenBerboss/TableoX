'use client';

import { useState } from 'react';
import { useStore, OrderItem } from '@/store/useStore';
import { ShoppingBag, Plus, Minus, Users, ArrowLeft } from 'lucide-react';

export default function ClientTablet() {
  const { products, addToCart, decreaseQuantity, submitOrder, setTableId, tableId, cart, clearCart, setUserRole } = useStore();
  const [step, setStep] = useState<'table' | 'people' | 'order'>('table');
  const [numPeople, setNumPeople] = useState(1);
  const [currentPerson, setCurrentPerson] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('burger');

  const handleTableSubmit = (id: string) => {
    setTableId(id);
    setStep('people');
  };

  const handlePeopleSubmit = (num: number) => {
    setNumPeople(num);
    setCurrentPerson(1);
    setStep('order');
  };

  const handleNextPerson = () => {
    if (currentPerson < numPeople) {
      setCurrentPerson(currentPerson + 1);
    } else {
      submitOrder('card');
      setStep('table');
      setTableId('');
      clearCart();
    }
  };

  const handleBack = () => {
    if (step === 'order') {
      if (currentPerson > 1) {
        setCurrentPerson(currentPerson - 1);
      } else {
        setStep('people');
      }
    } else if (step === 'people') {
      setStep('table');
    }
  };

  if (step === 'table') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <button 
          onClick={() => setUserRole(null)} 
          className="absolute top-6 left-6 text-gray-500 hover:text-gray-800"
        >
          Retour au menu
        </button>
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm w-full text-center">
          <h2 className="text-2xl font-bold mb-4">Entrez le numéro de table</h2>
          <input 
            type="text" 
            placeholder="Ex: Table 1"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-4 text-center text-lg"
            onBlur={(e) => handleTableSubmit(e.target.value)}
          />
        </div>
      </div>
    );
  }

  if (step === 'people') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <div className="absolute top-6 left-6 flex items-center gap-4">
          <button onClick={handleBack} className="flex items-center gap-2 text-gray-600"><ArrowLeft /> Retour</button>
          <button onClick={() => { setTableId(''); setStep('table'); }} className="text-sm text-gray-500 hover:text-gray-800">Retour au menu</button>
        </div>
        <h2 className="text-2xl font-bold mb-8">Combien êtes-vous ?</h2>
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <button key={n} onClick={() => handlePeopleSubmit(n)} className="p-8 bg-white rounded-2xl shadow-md text-2xl font-bold hover:bg-blue-50">{n}</button>
          ))}
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(p => p.category === selectedCategory);

  return (
    <div className="h-screen flex flex-col bg-gray-50 font-sans">
      <header className="bg-white px-6 py-4 shadow-sm flex justify-between items-center border-b border-gray-100">
        <div className="flex items-center gap-6">
          <button onClick={handleBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition">
            <ArrowLeft className="w-5 h-5" /> Retour
          </button>
          <button onClick={() => { setTableId(''); setStep('table'); }} className="text-sm text-gray-400 hover:text-gray-800 transition">
            Retour au menu
          </button>
        </div>
        <h1 className="text-lg font-bold text-gray-800">Table {tableId} • Personne {currentPerson} / {numPeople}</h1>
        <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-full">
          <Users className="w-5 h-5 text-gray-600" />
          <span className="font-bold text-gray-800">{cart.length} articles</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <nav className="w-28 bg-white border-r border-gray-100 p-4 space-y-3">
          {['burger', 'wrap', 'side', 'drink', 'dessert'].map(cat => (
            <button 
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`w-full p-4 rounded-2xl capitalize font-bold transition ${selectedCategory === cat ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
            >
              {cat}
            </button>
          ))}
        </nav>

        <main className="flex-1 p-8 overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => (
              <button 
                key={product.id}
                onClick={() => addToCart(product)}
                className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all flex flex-col"
              >
                <img src={product.image} alt={product.name} className="w-full h-40 object-cover rounded-2xl mb-4" />
                <h3 className="font-bold text-gray-900 text-lg">{product.name}</h3>
                <p className="text-blue-600 font-black text-xl mt-auto">{product.price.toFixed(2)} €</p>
              </button>
            ))}
          </div>
        </main>

        <aside className="w-96 bg-white border-l border-gray-100 p-8 flex flex-col">
          <h2 className="text-2xl font-black text-gray-900 mb-6">Commande P{currentPerson}</h2>
          <div className="flex-1 overflow-y-auto space-y-5 pr-2">
            {cart.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                <span className="font-bold text-gray-800">{item.name} <span className="text-gray-400">x{item.quantity}</span></span>
                <div className="flex items-center gap-1">
                  <button onClick={() => decreaseQuantity(idx)} className="p-2 bg-white rounded-lg shadow-sm text-gray-600 hover:text-red-500"><Minus className="w-4 h-4"/></button>
                  <button onClick={() => addToCart(products.find(p => p.id === item.productId)!)} className="p-2 bg-white rounded-lg shadow-sm text-gray-600 hover:text-green-500"><Plus className="w-4 h-4"/></button>
                </div>
              </div>
            ))}
          </div>
          <button 
            onClick={handleNextPerson}
            className="w-full py-5 bg-gray-900 hover:bg-black text-white rounded-2xl font-black text-lg transition shadow-xl shadow-gray-200 mt-6"
          >
            {currentPerson < numPeople ? 'Personne suivante' : 'Envoyer la commande'}
          </button>
        </aside>
      </div>
    </div>
  );
}
