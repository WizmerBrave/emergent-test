import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../contexts/CartContext';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Category {
  id: string;
  name: string;
  icon: any;
  color: string;
  endpoint: string;
}

interface Item {
  _id: string;
  name: string;
  category: string;
  daily_rate?: number;
  price?: number;
  unit_price?: number;
  description?: string;
}

export default function NewBudget() {
  const router = useRouter();
  const cart = useCart();
  const [selectedCategory, setSelectedCategory] = React.useState<string>('studios');
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<string>('name_asc');

  const categories: Category[] = [
    { id: 'studios', name: 'Estúdios', icon: 'home', color: '#8b5cf6', endpoint: '/api/studios' },
    { id: 'fotografia', name: 'Fotografia', icon: 'camera', color: '#ec4899', endpoint: '/api/fotografia' },
    { id: 'iluminacao', name: 'Iluminação', icon: 'bulb', color: '#f59e0b', endpoint: '/api/iluminacao' },
    { id: 'services', name: 'Serviços', icon: 'briefcase', color: '#10b981', endpoint: '/api/services' },
    { id: 'crew', name: 'Equipe', icon: 'people', color: '#3b82f6', endpoint: '/api/crew' },
    { id: 'infrastructure', name: 'Infraestrutura', icon: 'construct', color: '#6366f1', endpoint: '/api/infrastructure' },
    { id: 'consumables', name: 'Consumíveis', icon: 'cube', color: '#14b8a6', endpoint: '/api/consumables' },
  ];

  React.useEffect(() => {
    loadItems();
  }, [selectedCategory, sortBy]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const category = categories.find(c => c.id === selectedCategory);
      if (!category) return;

      let url = `${EXPO_PUBLIC_BACKEND_URL}${category.endpoint}`;
      
      // Add sorting for consumables and infrastructure
      if (selectedCategory === 'consumables' || selectedCategory === 'infrastructure') {
        url += `?sort_by=${sortBy}`;
      }

      const response = await fetch(url);
      const data = await response.json();
      setItems(data);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPrice = (item: Item) => {
    return item.daily_rate || item.price || item.unit_price || 0;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const isItemInCart = (itemId: string) => {
    return cart.items.some(item => item.id === itemId);
  };

  const getCartItem = (itemId: string) => {
    return cart.items.find(item => item.id === itemId);
  };

  const handleAddToCart = (item: Item) => {
    const isStudioOrService = selectedCategory === 'studios' || selectedCategory === 'services';
    const maxQty = isStudioOrService ? 1 : 1;

    cart.addItem({
      id: item._id,
      name: item.name,
      category: item.category,
      itemType: selectedCategory as any,
      price: getPrice(item),
      quantity: maxQty,
      days: selectedCategory === 'infrastructure' ? 1 : undefined,
    });
  };

  const handleRemoveFromCart = (itemId: string) => {
    cart.removeItem(itemId);
  };

  const handleQuantityChange = (itemId: string, change: number) => {
    const cartItem = getCartItem(itemId);
    if (!cartItem) return;

    const isStudioOrService = selectedCategory === 'studios' || selectedCategory === 'services';
    if (isStudioOrService) return; // Can't change quantity for studios/services

    const newQuantity = cartItem.quantity + change;
    if (newQuantity > 0) {
      cart.updateQuantity(itemId, newQuantity);
    } else {
      cart.removeItem(itemId);
    }
  };

  const handleSort = (sort: string) => {
    setSortBy(sort);
  };

  const canShowSorting = selectedCategory === 'consumables' || selectedCategory === 'infrastructure';
  const canChangeQuantity = selectedCategory !== 'studios' && selectedCategory !== 'services';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Novo Orçamento</Text>
          <Text style={styles.headerSubtitle}>
            {cart.getTotalItems()} {cart.getTotalItems() === 1 ? 'item' : 'itens'} selecionado(s)
          </Text>
        </View>
      </View>

      {/* Horizontal Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
        contentContainerStyle={styles.categoriesContent}
      >
        {categories.map((category) => {
          const isActive = selectedCategory === category.id;
          return (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryTab,
                isActive && { ...styles.categoryTabActive, borderBottomColor: category.color }
              ]}
              onPress={() => setSelectedCategory(category.id)}
            >
              <View style={[
                styles.categoryIcon,
                isActive && { backgroundColor: category.color + '20' }
              ]}>
                <Ionicons
                  name={category.icon as any}
                  size={20}
                  color={isActive ? category.color : '#94a3b8'}
                />
              </View>
              <Text style={[
                styles.categoryTabText,
                isActive && { ...styles.categoryTabTextActive, color: category.color }
              ]}>
                {category.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sorting Options */}
      {canShowSorting && (
        <View style={styles.sortingBar}>
          <Text style={styles.sortingLabel}>Ordenar:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortingOptions}>
            <TouchableOpacity
              style={[styles.sortButton, sortBy === 'name_asc' && styles.sortButtonActive]}
              onPress={() => handleSort('name_asc')}
            >
              <Text style={[styles.sortButtonText, sortBy === 'name_asc' && styles.sortButtonTextActive]}>
                Nome A-Z
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sortButton, sortBy === 'name_desc' && styles.sortButtonActive]}
              onPress={() => handleSort('name_desc')}
            >
              <Text style={[styles.sortButtonText, sortBy === 'name_desc' && styles.sortButtonTextActive]}>
                Nome Z-A
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sortButton, sortBy === 'price_asc' && styles.sortButtonActive]}
              onPress={() => handleSort('price_asc')}
            >
              <Text style={[styles.sortButtonText, sortBy === 'price_asc' && styles.sortButtonTextActive]}>
                Menor Preço
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sortButton, sortBy === 'price_desc' && styles.sortButtonActive]}
              onPress={() => handleSort('price_desc')}
            >
              <Text style={[styles.sortButtonText, sortBy === 'price_desc' && styles.sortButtonTextActive]}>
                Maior Preço
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Items List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : (
        <ScrollView
          style={styles.itemsScroll}
          contentContainerStyle={styles.itemsContent}
          showsVerticalScrollIndicator={false}
        >
          {items.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cube-outline" size={64} color="#cbd5e1" />
              <Text style={styles.emptyText}>Nenhum item disponível</Text>
            </View>
          ) : (
            items.map((item) => {
              const inCart = isItemInCart(item._id);
              const cartItem = getCartItem(item._id);

              return (
                <View key={item._id} style={styles.itemCard}>
                  <View style={styles.itemLeft}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {item.description && (
                      <Text style={styles.itemDescription} numberOfLines={1}>
                        {item.description}
                      </Text>
                    )}
                    <Text style={styles.itemPrice}>{formatCurrency(getPrice(item))}/dia</Text>
                  </View>

                  <View style={styles.itemRight}>
                    {!inCart ? (
                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => handleAddToCart(item)}
                      >
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.quantityControls}>
                        {canChangeQuantity ? (
                          <>
                            <TouchableOpacity
                              style={styles.quantityButton}
                              onPress={() => handleQuantityChange(item._id, -1)}
                            >
                              <Ionicons name="remove" size={16} color="#000" />
                            </TouchableOpacity>
                            <Text style={styles.quantityText}>{cartItem?.quantity || 0}</Text>
                            <TouchableOpacity
                              style={styles.quantityButton}
                              onPress={() => handleQuantityChange(item._id, 1)}
                            >
                              <Ionicons name="add" size={16} color="#000" />
                            </TouchableOpacity>
                          </>
                        ) : (
                          <View style={styles.selectedBadge}>
                            <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                            <Text style={styles.selectedText}>Selecionado</Text>
                          </View>
                        )}
                        <TouchableOpacity
                          style={styles.removeButton}
                          onPress={() => handleRemoveFromCart(item._id)}
                        >
                          <Ionicons name="trash-outline" size={18} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Bottom Bar with Total and Summary Button */}
      {cart.items.length > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.totalSection}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(cart.getTotalPrice())}</Text>
          </View>
          <TouchableOpacity
            style={styles.summaryButton}
            onPress={() => router.push('/budget-summary')}
          >
            <Ionicons name="list" size={20} color="#fff" />
            <Text style={styles.summaryButtonText}>Ver Resumo</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  categoriesScroll: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  categoriesContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  categoryTabActive: {
    backgroundColor: '#fff',
    borderBottomWidth: 3,
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
  categoryTabTextActive: {
    fontWeight: '700',
  },
  sortingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  sortingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginRight: 12,
  },
  sortingOptions: {
    flex: 1,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
  },
  sortButtonActive: {
    backgroundColor: '#000',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  sortButtonTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemsScroll: {
    flex: 1,
  },
  itemsContent: {
    padding: 16,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 16,
  },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#f1f5f9',
  },
  itemLeft: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 6,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    minWidth: 24,
    textAlign: 'center',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  selectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
  },
  totalSection: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 2,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  summaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366f1',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  summaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
