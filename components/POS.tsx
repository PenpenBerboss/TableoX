'use client';

import { useState } from 'react';
import { useStore, Product, ProductOption } from '@/store/useStore';
import { ShoppingCart, Trash2, CreditCard, Banknote, Smartphone, Utensils, ShoppingBag, Plus, Minus, Coffee, IceCream, Pizza, X, Check } from 'lucide-react';

export default function POS() {
  const { products, cart, addToCart, decreaseQuantity, removeFromCart, clearCart, submitOrder, orderType, setOrderType, receiptOrder, closeReceipt } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Options Modal State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<ProductOption[]>([]);

  const categories = ['all', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'burger': return <Pizza className="w-6 h-6" />;
      case 'wrap': return <Utensils className="w-6 h-6" />;
      case 'side': return <Utensils className="w-6 h-6" />;
      case 'drink': return <Coffee className="w-6 h-6" />;
      case 'dessert': return <IceCream className="w-6 h-6" />;
      default: return <Utensils className="w-6 h-6" />;
    }
  };

  const handleProductClick = (product: Product) => {
    if (product.stock <= 0) return;
    if (product.options && product.options.length > 0) {
      setSelectedProduct(product);
      setSelectedOptions([]);
    } else {
      addToCart(product);
    }
  };

  const toggleOption = (option: ProductOption) => {
    setSelectedOptions(prev => 
      prev.some(o => o.name === option.name)
        ? prev.filter(o => o.name !== option.name)
        : [...prev, option]
    );
  };

  const confirmOptions = () => {
    if (selectedProduct) {
      addToCart(selectedProduct, selectedOptions);
      setSelectedProduct(null);
      setSelectedOptions([]);
    }
  };

  return (
    <div className="flex h-full bg-gray-100 overflow-hidden relative">
      {/* Categories Sidebar */}
      <div className="w-28 bg-white shadow-md z-10 flex flex-col items-center py-4 gap-4 overflow-y-auto">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`w-20 h-24 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all ${
              selectedCategory === cat 
                ? 'bg-blue-600 text-white shadow-lg scale-105' 
                : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
            }`}
          >
            {cat === 'all' ? <Utensils className="w-6 h-6" /> : getCategoryIcon(cat)}
            <span className="text-xs font-bold uppercase tracking-wider">{cat}</span>
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredProducts.map(product => (
            <button
              key={product.id}
              onClick={() => handleProductClick(product)}
              disabled={product.stock <= 0}
              className={`bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-200 flex flex-col text-left group ${
                product.stock <= 0 ? 'opacity-50 cursor-not-allowed grayscale' : 'active:scale-95'
              }`}
            >
              <div className="h-40 w-full relative overflow-hidden bg-gray-200">
                <img 
                  src={product.image} 
                  alt={product.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                {product.stock <= 5 && product.stock > 0 && (
                  <div className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow">
                    Il n'en reste que {product.stock}
                  </div>
                )}
                {product.stock <= 0 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="bg-red-600 text-white font-bold px-4 py-2 rounded-full transform -rotate-12">RUPTURE</span>
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <h3 className="font-bold text-gray-800 text-lg leading-tight mb-2">{product.name}</h3>
                <div className="flex justify-between items-end">
                  <p className="text-blue-600 font-black text-xl">{product.price.toFixed(2)} €</p>
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cart Sidebar */}
      <div className="w-[400px] bg-white shadow-2xl flex flex-col z-20">
        {/* Order Type Toggle */}
        <div className="p-4 border-b border-gray-100">
          <div className="bg-gray-100 p-1 rounded-xl flex">
            <button
              onClick={() => setOrderType('dine_in')}
              className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
                orderType === 'dine_in' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Utensils className="w-5 h-5" />
              Sur place
            </button>
            <button
              onClick={() => setOrderType('takeaway')}
              className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
                orderType === 'takeaway' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              À emporter
            </button>
          </div>
        </div>

        {/* Cart Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
          <h2 className="text-xl font-black text-gray-800 flex items-center gap-2">
            Commande
            <span className="bg-blue-100 text-blue-600 text-sm py-0.5 px-2 rounded-full">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </h2>
          {cart.length > 0 && (
            <button 
              onClick={clearCart}
              className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition"
              title="Vider la commande"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
              <p className="text-lg font-medium">Touchez un produit pour l'ajouter</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item, index) => (
                <div key={`${item.productId}-${index}`} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-gray-800 text-lg">{item.name}</h4>
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="text-sm text-gray-500 mt-1">
                          {item.selectedOptions.map((opt, i) => (
                            <span key={i} className="block">+ {opt.name} ({opt.price.toFixed(2)} €)</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="font-black text-lg">{(item.price * item.quantity).toFixed(2)} €</span>
                  </div>
                  
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-gray-500 font-medium">{item.price.toFixed(2)} € / u</p>
                    
                    <div className="flex items-center gap-3 bg-gray-100 rounded-full p-1">
                      <button 
                        onClick={() => decreaseQuantity(index)}
                        className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-red-500 transition"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-bold w-4 text-center">{item.quantity}</span>
                      <button 
                        onClick={() => addToCart(products.find(p => p.id === item.productId)!, item.selectedOptions)}
                        className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-blue-600 transition"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Checkout Section */}
        <div className="p-6 bg-white border-t border-gray-100 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-end mb-6">
            <span className="text-gray-500 font-bold text-lg">Total à payer</span>
            <span className="text-4xl font-black text-gray-900">{total.toFixed(2)} €</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button 
              onClick={() => submitOrder('cash')}
              disabled={cart.length === 0}
              className="flex flex-col items-center justify-center py-4 bg-green-50 text-green-700 rounded-2xl hover:bg-green-100 transition disabled:opacity-50 disabled:cursor-not-allowed border border-green-200"
            >
              <Banknote className="w-8 h-8 mb-2" />
              <span className="font-bold">Espèces</span>
            </button>
            <button 
              onClick={() => submitOrder('card')}
              disabled={cart.length === 0}
              className="flex flex-col items-center justify-center py-4 bg-blue-50 text-blue-700 rounded-2xl hover:bg-blue-100 transition disabled:opacity-50 disabled:cursor-not-allowed border border-blue-200"
            >
              <CreditCard className="w-8 h-8 mb-2" />
              <span className="font-bold">Carte</span>
            </button>
            <button 
              onClick={() => submitOrder('mobile')}
              disabled={cart.length === 0}
              className="flex flex-col items-center justify-center py-4 bg-purple-50 text-purple-700 rounded-2xl hover:bg-purple-100 transition disabled:opacity-50 disabled:cursor-not-allowed border border-purple-200"
            >
              <Smartphone className="w-8 h-8 mb-2" />
              <span className="font-bold">Mobile</span>
            </button>
          </div>
        </div>
      </div>

      {/* Options Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="relative h-48">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-6">
                <h3 className="text-3xl font-black text-white">{selectedProduct.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-white/40 transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <h4 className="text-lg font-bold text-gray-800 mb-4">Personnalisez votre produit</h4>
              <div className="space-y-3 mb-8">
                {selectedProduct.options?.map((option, idx) => {
                  const isSelected = selectedOptions.some(o => o.name === option.name);
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleOption(option)}
                      className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                        isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center border ${
                          isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300'
                        }`}>
                          {isSelected && <Check className="w-4 h-4" />}
                        </div>
                        <span className="font-medium text-gray-800">{option.name}</span>
                      </div>
                      <span className="font-bold text-gray-600">+{option.price.toFixed(2)} €</span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={confirmOptions}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 transition shadow-lg shadow-blue-600/30"
              >
                Ajouter au panier ({(selectedProduct.price + selectedOptions.reduce((s, o) => s + o.price, 0)).toFixed(2)} €)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
            <div className="p-6 text-center border-b border-gray-100 border-dashed">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-1">Paiement Réussi</h2>
              <p className="text-gray-500">Commande #{receiptOrder.id.toUpperCase()}</p>
            </div>
            
            <div className="p-6 bg-gray-50 flex-1 overflow-y-auto">
              <div className="flex justify-between text-sm text-gray-500 mb-6">
                <span>{new Date(receiptOrder.createdAt).toLocaleString('fr-FR')}</span>
                <span className="capitalize">{receiptOrder.orderType === 'dine_in' ? 'Sur place' : 'À emporter'}</span>
              </div>
              
              <div className="space-y-4 mb-6">
                {receiptOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <div>
                      <span className="font-bold">{item.quantity}x</span> {item.name}
                      {item.selectedOptions && item.selectedOptions.map((opt, i) => (
                        <div key={i} className="text-xs text-gray-500 ml-5">+ {opt.name}</div>
                      ))}
                    </div>
                    <span className="font-medium">{(item.price * item.quantity).toFixed(2)} €</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
                <span className="font-bold text-gray-600">Total payé</span>
                <span className="text-2xl font-black text-gray-900">{receiptOrder.total.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500 mt-2">
                <span>Méthode</span>
                <span className="capitalize">{receiptOrder.paymentMethod}</span>
              </div>
            </div>

            <div className="p-4 bg-white">
              <button
                onClick={closeReceipt}
                className="w-full py-3 bg-gray-900 text-white rounded-lg font-bold hover:bg-gray-800 transition"
              >
                Nouvelle commande
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

