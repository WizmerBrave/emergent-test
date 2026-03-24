import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Item {
  _id: string;
  name: string;
  category: string;
  description?: string;
  daily_rate?: number;
  price?: number;
  unit_price?: number;
  image?: string;
}

export default function CategoryItems() {
  const router = useRouter();
  const { category, name } = useLocalSearchParams();
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedItems, setSelectedItems] = React.useState<{ [key: string]: number }>({});

  React.useEffect(() => {
    loadItems();
  }, [category]);

  const loadItems = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/${category}`);
      const data = await response.json();
      setItems(data);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
    } finally {
      setLoading(false);
    }
  };

  const isStudioOrService = category === 'studios' || category === 'services';
  const maxQuantity = isStudioOrService ? 1 : 99;

  const incrementQuantity = (itemId: string) => {
    setSelectedItems(prev => {
      const currentQty = prev[itemId] || 0;
      if (currentQty < maxQuantity) {
        return { ...prev, [itemId]: currentQty + 1 };
      }
      return prev;
    });
  };

  const decrementQuantity = (itemId: string) => {
    setSelectedItems(prev => {
      const currentQty = prev[itemId] || 0;
      if (currentQty > 0) {
        const newQty = currentQty - 1;
        if (newQty === 0) {
          const { [itemId]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [itemId]: newQty };
      }
      return prev;
    });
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

  const saveAndContinue = () => {
    // Save selected items to context/storage
    const selected = items
      .filter(item => selectedItems[item._id])
      .map(item => ({
        item_id: item._id,
        name: item.name,
        quantity: selectedItems[item._id],
        price: getPrice(item),
        category: item.category,
        item_type: category as string,
      }));

    // TODO: Save to context
    console.log('Selected items:', selected);
    router.back();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{name}</Text>
          <Text style={styles.headerSubtitle}>
            {Object.keys(selectedItems).length} {Object.keys(selectedItems).length === 1 ? 'item' : 'itens'} selecionado(s)
          </Text>
        </View>
      </View>

      {/* Items List */}
      <ScrollView 
        contentContainerStyle={styles.itemsList}
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => (
          <View key={item._id} style={styles.itemCard}>
            <View style={styles.itemImage}>
              <Ionicons name="image-outline" size={32} color="#cbd5e1" />
            </View>
            
            <View style={styles.itemContent}>
              <Text style={styles.itemName}>{item.name}</Text>
              {item.description && (
                <Text style={styles.itemDescription} numberOfLines={2}>
                  {item.description}
                </Text>
              )}
              <Text style={styles.itemPrice}>{formatCurrency(getPrice(item))}/dia</Text>
            </View>

            <View style={styles.quantityControls}>
              {selectedItems[item._id] ? (
                <>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={() => decrementQuantity(item._id)}
                  >
                    <Ionicons name="remove" size={20} color="#6366f1" />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>{selectedItems[item._id]}</Text>
                  <TouchableOpacity
                    style={[
                      styles.quantityButton,
                      selectedItems[item._id] >= maxQuantity && styles.quantityButtonDisabled
                    ]}
                    onPress={() => incrementQuantity(item._id)}
                    disabled={selectedItems[item._id] >= maxQuantity}
                  >
                    <Ionicons 
                      name="add" 
                      size={20} 
                      color={selectedItems[item._id] >= maxQuantity ? "#cbd5e1" : "#6366f1"} 
                    />
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => incrementQuantity(item._id)}
                >
                  <Ionicons name="add" size={20} color="#fff" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Bar */}
      {Object.keys(selectedItems).length > 0 && (
        <View style={styles.bottomBar}>
          <TouchableOpacity 
            style={styles.continueButton}
            onPress={saveAndContinue}
          >
            <Text style={styles.continueButtonText}>Adicionar ao Orçamento</Text>
            <Ionicons name="checkmark" size={20} color="#fff" />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    color: '#1e293b',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  itemsList: {
    padding: 20,
    paddingBottom: 120,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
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
    color: '#6366f1',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ede9fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDisabled: {
    backgroundColor: '#f1f5f9',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    minWidth: 24,
    textAlign: 'center',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
