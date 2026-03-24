import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface CartItem {
  id: string;
  name: string;
  category: string;
  itemType: 'studios' | 'fotografia' | 'iluminacao' | 'services' | 'crew' | 'infrastructure' | 'consumables';
  price: number;
  quantity: number;
  days?: number; // Only for infrastructure
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateDays: (id: string, days: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  getItemsByCategory: () => { [key: string]: CartItem[] };
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (item: CartItem) => {
    setItems(prevItems => {
      const existingIndex = prevItems.findIndex(i => i.id === item.id);
      
      if (existingIndex !== -1) {
        // Update existing item
        const newItems = [...prevItems];
        newItems[existingIndex] = item;
        return newItems;
      }
      
      // Add new item
      return [...prevItems, item];
    });
  };

  const removeItem = (id: string) => {
    setItems(prevItems => prevItems.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  };

  const updateDays = (id: string, days: number) => {
    setItems(prevItems =>
      prevItems.map(item =>
        item.id === id ? { ...item, days } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalPrice = () => {
    return items.reduce((total, item) => {
      const itemPrice = item.price * item.quantity * (item.days || 1);
      return total + itemPrice;
    }, 0);
  };

  const getItemsByCategory = () => {
    return items.reduce((acc, item) => {
      const categoryName = getCategoryName(item.itemType);
      if (!acc[categoryName]) {
        acc[categoryName] = [];
      }
      acc[categoryName].push(item);
      return acc;
    }, {} as { [key: string]: CartItem[] });
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        updateDays,
        clearCart,
        getTotalItems,
        getTotalPrice,
        getItemsByCategory,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

function getCategoryName(itemType: string): string {
  const names: { [key: string]: string } = {
    'studios': 'Estúdios',
    'fotografia': 'Fotografia',
    'iluminacao': 'Iluminação',
    'services': 'Serviços',
    'crew': 'Equipe',
    'infrastructure': 'Infraestrutura',
    'consumables': 'Consumíveis',
  };
  return names[itemType] || itemType;
}
