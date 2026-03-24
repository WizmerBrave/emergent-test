import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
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
  const [selectedSubcategory, setSelectedSubcategory] = React.useState<string | null>(null);
  const [subcategories, setSubcategories] = React.useState<string[]>([]);
  const [showSortModal, setShowSortModal] = React.useState(false);
  const [showFilterModal, setShowFilterModal] = React.useState(false);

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
    loadSubcategories();
    setSelectedSubcategory(null);
  }, [selectedCategory]);

  React.useEffect(() => {
    loadItems();
  }, [sortBy, selectedSubcategory]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const category = categories.find(c => c.id === selectedCategory);
      if (!category) return;

      let url = `${EXPO_PUBLIC_BACKEND_URL}${category.endpoint}`;
      
      // Add sorting for consumables and infrastructure
      if (selectedCategory === 'consumables' || selectedCategory === 'infrastructure') {
        const params = new URLSearchParams();
        params.append('sort_by', sortBy);
        if (selectedSubcategory) {
          params.append('category', selectedSubcategory);
        }
        url += `?${params.toString()}`;
      }

      const response = await fetch(url);
      let data = await response.json();
      
      // Client-side filtering for other categories if subcategory is selected
      if (selectedSubcategory && selectedCategory !== 'consumables' && selectedCategory !== 'infrastructure') {
        data = data.filter((item: Item) => item.category === selectedSubcategory);
      }
      
      setItems(data);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSubcategories = async () => {
    try {
      const category = categories.find(c => c.id === selectedCategory);
      if (!category) return;

      if (selectedCategory === 'consumables') {
        const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/consumables/categories`);
        const data = await response.json();
        setSubcategories(data.categories || []);
      } else if (selectedCategory === 'infrastructure') {
        const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/infrastructure/categories`);
        const data = await response.json();
        setSubcategories(data.categories || []);
      } else {
        // For other categories, extract unique categories from items
        const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}${category.endpoint}`);
        const data = await response.json();
        const uniqueCategories = [...new Set(data.map((item: Item) => item.category))];
        setSubcategories(uniqueCategories);
      }
    } catch (error) {
      console.error('Erro ao carregar subcategorias:', error);
      setSubcategories([]);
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
    setShowSortModal(false);
  };

  const getSortLabel = (sort: string) => {
    const labels: { [key: string]: string } = {
      'name_asc': 'Nome A-Z',
      'name_desc': 'Nome Z-A',
      'price_asc': 'Menor Preço',
      'price_desc': 'Maior Preço',
    };
    return labels[sort] || 'Ordenar';
  };

  const getSubcategoryLabel = (sub: string) => {
    const labels: { [key: string]: string } = {
      // Consumables
      'fitas': 'Fitas',
      'fixacao': 'Fixação',
      'iluminacao': 'Iluminação',
      'producao': 'Produção',
      'higiene': 'Higiene',
      'limpeza': 'Limpeza',
      'cozinha': 'Cozinha',
      'cenografia': 'Cenografia',
      // Infrastructure
      'apoio': 'Apoio',
      'mobiliario': 'Mobiliário',
      'estrutura': 'Estrutura',
      'audio': 'Áudio',
      'climatizacao': 'Climatização',
      'seguranca': 'Segurança',
      'eletrica': 'Elétrica',
      'camarim': 'Camarim',
      'comunicacao': 'Comunicação',
      'internet': 'Internet',
      // Others
      'cameras': 'Câmeras',
      'lentes': 'Lentes',
      'suporte': 'Suporte',
      'aereo': 'Aéreo',
      'flash': 'Flash',
      'controle': 'Controle',
      'modificadores': 'Modificadores',
      'alimentacao': 'Alimentação',
      'logistica': 'Logística',
      'seguro': 'Seguro',
      'fotografia': 'Fotografia',
      'beleza': 'Beleza',
      'estudio': 'Estúdio',
    };
    return labels[sub] || sub;
  };

  const canShowSorting = selectedCategory === 'consumables' || selectedCategory === 'infrastructure';
  const canShowFilter = subcategories.length > 0;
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
                  size={16}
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

      {/* Filter and Sort Bar */}
      {(canShowFilter || canShowSorting) && (
        <View style={styles.filterSortBar}>
          {canShowFilter && (
            <TouchableOpacity
              style={[styles.filterSortButton, selectedSubcategory && styles.filterSortButtonActive]}
              onPress={() => setShowFilterModal(true)}
            >
              <Ionicons name="funnel-outline" size={16} color={selectedSubcategory ? "#fff" : "#64748b"} />
              <Text style={[styles.filterSortButtonText, selectedSubcategory && styles.filterSortButtonTextActive]}>
                {selectedSubcategory ? getSubcategoryLabel(selectedSubcategory) : 'Filtrar'}
              </Text>
            </TouchableOpacity>
          )}
          
          {canShowSorting && (
            <TouchableOpacity
              style={styles.filterSortButton}
              onPress={() => setShowSortModal(true)}
            >
              <Ionicons name="swap-vertical-outline" size={16} color="#64748b" />
              <Text style={styles.filterSortButtonText}>
                {getSortLabel(sortBy)}
              </Text>
            </TouchableOpacity>
          )}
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

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrar por Subcategoria</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList}>
              <TouchableOpacity
                style={[styles.modalOption, !selectedSubcategory && styles.modalOptionActive]}
                onPress={() => {
                  setSelectedSubcategory(null);
                  setShowFilterModal(false);
                }}
              >
                <Text style={[styles.modalOptionText, !selectedSubcategory && styles.modalOptionTextActive]}>
                  Todas
                </Text>
                {!selectedSubcategory && <Ionicons name="checkmark" size={20} color="#000" />}
              </TouchableOpacity>

              {subcategories.map((sub) => (
                <TouchableOpacity
                  key={sub}
                  style={[styles.modalOption, selectedSubcategory === sub && styles.modalOptionActive]}
                  onPress={() => {
                    setSelectedSubcategory(sub);
                    setShowFilterModal(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, selectedSubcategory === sub && styles.modalOptionTextActive]}>
                    {getSubcategoryLabel(sub)}
                  </Text>
                  {selectedSubcategory === sub && <Ionicons name="checkmark" size={20} color="#000" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Sort Modal */}
      <Modal
        visible={showSortModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSortModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ordenar</Text>
              <TouchableOpacity onPress={() => setShowSortModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalList}>
              {['name_asc', 'name_desc', 'price_asc', 'price_desc'].map((sort) => (
                <TouchableOpacity
                  key={sort}
                  style={[styles.modalOption, sortBy === sort && styles.modalOptionActive]}
                  onPress={() => handleSort(sort)}
                >
                  <Text style={[styles.modalOptionText, sortBy === sort && styles.modalOptionTextActive]}>
                    {getSortLabel(sort)}
                  </Text>
                  {sortBy === sort && <Ionicons name="checkmark" size={20} color="#000" />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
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
    maxHeight: 50,
  },
  categoriesContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  categoryTabText: {
    fontSize: 13,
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
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  summaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  filterSortBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 8,
  },
  filterSortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  filterSortButtonActive: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  filterSortButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  filterSortButtonTextActive: {
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  modalList: {
    padding: 12,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 4,
  },
  modalOptionActive: {
    backgroundColor: '#f8fafc',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#64748b',
  },
  modalOptionTextActive: {
    color: '#000',
    fontWeight: '600',
  },
});
