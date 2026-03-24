import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../contexts/CartContext';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function BudgetSummary() {
  const router = useRouter();
  const cart = useCart();
  const [projectName, setProjectName] = React.useState('');
  const [clientName, setClientName] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const itemsByCategory = cart.getItemsByCategory();
  const categoryOrder = ['Estúdios', 'Fotografia', 'Iluminação', 'Serviços', 'Equipe', 'Infraestrutura', 'Consumíveis'];
  const sortedCategories = Object.keys(itemsByCategory).sort((a, b) => {
    return categoryOrder.indexOf(a) - categoryOrder.indexOf(b);
  });

  const getCategoryTotal = (categoryItems: any[]) => {
    return categoryItems.reduce((total, item) => {
      return total + (item.price * item.quantity * (item.days || 1));
    }, 0);
  };

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity > 0) {
      cart.updateQuantity(itemId, newQuantity);
    } else {
      cart.removeItem(itemId);
    }
  };

  const handleDaysChange = (itemId: string, newDays: number) => {
    if (newDays > 0) {
      cart.updateDays(itemId, newDays);
    }
  };

  const handleSaveProject = async () => {
    if (!projectName.trim()) {
      Alert.alert('Atenção', 'Por favor, insira um nome para o projeto');
      return;
    }

    if (cart.items.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos um item ao orçamento');
      return;
    }

    setSaving(true);
    try {
      const projectData = {
        name: projectName,
        client_name: clientName || 'Cliente',
        selected_items: cart.items.map(item => ({
          item_id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          category: item.category,
          item_type: item.itemType,
        })),
        total_cost: cart.getTotalPrice(),
        status: 'Aguardando',
      };

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Orçamento salvo com sucesso!', [
          {
            text: 'OK',
            onPress: () => {
              cart.clearCart();
              router.replace('/(tabs)/dashboard');
            },
          },
        ]);
      } else {
        throw new Error('Erro ao salvar');
      }
    } catch (error) {
      console.error('Erro ao salvar projeto:', error);
      Alert.alert('Erro', 'Não foi possível salvar o orçamento. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Resumo do Orçamento</Text>
        </View>

        <View style={styles.emptyState}>
          <Ionicons name="cart-outline" size={80} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Carrinho vazio</Text>
          <Text style={styles.emptyText}>
            Adicione itens ao orçamento para vê-los aqui
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => router.back()}
          >
            <Text style={styles.emptyButtonText}>Adicionar Itens</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Resumo do Orçamento</Text>
          <Text style={styles.headerSubtitle}>
            {cart.getTotalItems()} {cart.getTotalItems() === 1 ? 'item' : 'itens'}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Project Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações do Projeto</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome do Projeto *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Campanha Verão 2024"
              value={projectName}
              onChangeText={setProjectName}
              placeholderTextColor="#94a3b8"
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome do Cliente</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Empresa XYZ"
              value={clientName}
              onChangeText={setClientName}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {/* Items by Category */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Itens Selecionados</Text>

          {sortedCategories.map((categoryName) => {
            const categoryItems = itemsByCategory[categoryName];
            const categoryTotal = getCategoryTotal(categoryItems);

            return (
              <View key={categoryName} style={styles.categorySection}>
                <View style={styles.categoryHeader}>
                  <Text style={styles.categoryName}>{categoryName}</Text>
                  <Text style={styles.categoryTotal}>{formatCurrency(categoryTotal)}</Text>
                </View>

                {categoryItems.map((item) => {
                  const itemTotal = item.price * item.quantity * (item.days || 1);
                  const canEditQuantity = item.itemType !== 'studios' && item.itemType !== 'services';
                  const needsDays = item.itemType === 'infrastructure';

                  return (
                    <View key={item.id} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.itemDetails}>
                          {formatCurrency(item.price)} × {item.quantity}
                          {needsDays && ` × ${item.days || 1} dia(s)`}
                        </Text>
                      </View>

                      <View style={styles.itemActions}>
                        {canEditQuantity && (
                          <View style={styles.miniQuantityControls}>
                            <TouchableOpacity
                              style={styles.miniButton}
                              onPress={() => handleQuantityChange(item.id, item.quantity - 1)}
                            >
                              <Ionicons name="remove" size={14} color="#000" />
                            </TouchableOpacity>
                            <Text style={styles.miniQuantityText}>{item.quantity}</Text>
                            <TouchableOpacity
                              style={styles.miniButton}
                              onPress={() => handleQuantityChange(item.id, item.quantity + 1)}
                            >
                              <Ionicons name="add" size={14} color="#000" />
                            </TouchableOpacity>
                          </View>
                        )}

                        {needsDays && (
                          <View style={styles.miniQuantityControls}>
                            <TouchableOpacity
                              style={styles.miniButton}
                              onPress={() => handleDaysChange(item.id, (item.days || 1) - 1)}
                            >
                              <Ionicons name="remove" size={14} color="#6366f1" />
                            </TouchableOpacity>
                            <Text style={styles.miniQuantityText}>{item.days || 1}d</Text>
                            <TouchableOpacity
                              style={styles.miniButton}
                              onPress={() => handleDaysChange(item.id, (item.days || 1) + 1)}
                            >
                              <Ionicons name="add" size={14} color="#6366f1" />
                            </TouchableOpacity>
                          </View>
                        )}

                        <Text style={styles.itemTotal}>{formatCurrency(itemTotal)}</Text>

                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => cart.removeItem(item.id)}
                        >
                          <Ionicons name="trash-outline" size={16} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>

        {/* Total Section */}
        <View style={styles.totalSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Geral</Text>
            <Text style={styles.totalValue}>{formatCurrency(cart.getTotalPrice())}</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => router.back()}
        >
          <Text style={styles.continueButtonText}>Adicionar Mais Itens</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveProject}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Salvando...' : 'Solicitar Orçamento'}
          </Text>
        </TouchableOpacity>
      </View>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0f172a',
  },
  categorySection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#f1f5f9',
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  categoryTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6366f1',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  itemDetails: {
    fontSize: 13,
    color: '#64748b',
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniQuantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 4,
    gap: 4,
  },
  miniButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniQuantityText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    minWidth: 24,
    textAlign: 'center',
  },
  itemTotal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000',
    minWidth: 80,
    textAlign: 'right',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalSection: {
    backgroundColor: '#000',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  totalValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  bottomActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  continueButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000',
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#000',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 8,
  },
  emptyButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 12,
    backgroundColor: '#000',
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
