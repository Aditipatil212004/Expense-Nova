import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import API from "../services/api";
import { COLORS, CATEGORY_COLORS, SIZES } from "../constants/theme";

const categories = ["Food", "Travel", "Shopping", "Bills", "Entertainment", "Others"];

export default function BudgetScreen({ navigation }) {
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCategory, setNewCategory] = useState("Food");
  const [newLimit, setNewLimit] = useState("");
  const [loading, setLoading] = useState(false);

  const getExpenses = useCallback(async () => {
    try {
      const res = await API.get("/expenses");
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setExpenses([]);
    }
  }, []);

  const getBudgets = useCallback(async () => {
    try {
      const res = await API.get("/budgets");
      setBudgets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setBudgets([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      getExpenses();
      getBudgets();
    }, [getExpenses, getBudgets])
  );

  const getSpent = (category) => {
    return expenses
      .filter((e) => e.category === category && e.type !== "credit")
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const totalSpent = expenses
    .filter(e => e.type !== "credit")
    .reduce((sum, e) => sum + e.amount, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalRemaining = totalBudget - totalSpent;

  const addBudget = async () => {
    if (!newLimit || Number(newLimit) <= 0) {
      Alert.alert("Invalid", "Please enter a valid budget limit");
      return;
    }

    // Check if category already has budget
    if (budgets.some(b => b.category === newCategory)) {
      Alert.alert("Exists", "Budget for this category already exists");
      return;
    }

    setLoading(true);
    try {
      const res = await API.post("/budgets", {
        category: newCategory,
        limit: Number(newLimit),
      });
      setBudgets([...budgets, res.data]);
      setModalVisible(false);
      setNewCategory("Food");
      setNewLimit("");
    } catch (err) {
      Alert.alert("Error", "Failed to add budget");
    } finally {
      setLoading(false);
    }
  };

  const deleteBudget = async (id) => {
    Alert.alert(
      "Delete Budget",
      "Are you sure you want to delete this budget?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await API.delete(`/budgets/${id}`);
              setBudgets(budgets.filter((b) => b._id !== id));
            } catch (err) {
              Alert.alert("Error", "Failed to delete budget");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Budget</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
          data-testid="add-budget-btn"
        >
          <Ionicons name="add" size={24} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <LinearGradient
        colors={[COLORS.card, COLORS.cardLight]}
        style={styles.summaryCard}
      >
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>TOTAL BUDGET</Text>
            <Text style={styles.summaryValue}>₹{totalBudget.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>SPENT</Text>
            <Text style={[styles.summaryValue, { color: COLORS.debit }]}>
              ₹{totalSpent.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>LEFT</Text>
            <Text style={[styles.summaryValue, { color: totalRemaining >= 0 ? COLORS.credit : COLORS.debit }]}>
              ₹{Math.abs(totalRemaining).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Overall Progress */}
        <View style={styles.overallProgress}>
          <View style={styles.progressBg}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min((totalSpent / totalBudget) * 100 || 0, 100)}%`,
                  backgroundColor: totalSpent > totalBudget ? COLORS.debit : COLORS.credit,
                },
              ]}
            />
          </View>
          <Text style={styles.progressPercent}>
            {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}% used
          </Text>
        </View>
      </LinearGradient>

      {/* Budget List */}
      {budgets.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="pie-chart-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Budgets Set</Text>
          <Text style={styles.emptySubtitle}>Create a budget to track your spending</Text>
          <TouchableOpacity 
            style={styles.emptyButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add-circle" size={20} color={COLORS.credit} />
            <Text style={styles.emptyButtonText}>Add Budget</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={budgets}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const spent = getSpent(item.category);
            const percent = item.limit ? (spent / item.limit) * 100 : 0;
            const exceeded = spent > item.limit;
            const categoryColor = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Others;

            return (
              <View style={styles.budgetCard}>
                <View style={styles.budgetHeader}>
                  <View style={styles.budgetInfo}>
                    <View style={[styles.categoryDot, { backgroundColor: categoryColor }]} />
                    <Text style={styles.categoryName}>{item.category}</Text>
                  </View>
                  <TouchableOpacity 
                    onPress={() => deleteBudget(item._id)}
                    data-testid={`delete-budget-${item.category.toLowerCase()}`}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.debit} />
                  </TouchableOpacity>
                </View>

                <View style={styles.budgetAmounts}>
                  <Text style={styles.spentAmount}>
                    ₹{spent.toLocaleString('en-IN')}
                  </Text>
                  <Text style={styles.limitAmount}>
                    / ₹{item.limit.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.progressContainer}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${Math.min(percent, 100)}%`,
                          backgroundColor: exceeded ? COLORS.debit : categoryColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.percentText, { color: exceeded ? COLORS.debit : COLORS.textSecondary }]}>
                    {Math.round(percent)}%
                  </Text>
                </View>

                {exceeded && (
                  <View style={styles.warningBanner}>
                    <Ionicons name="warning" size={16} color={COLORS.debit} />
                    <Text style={styles.warningText}>Budget exceeded by ₹{(spent - item.limit).toLocaleString('en-IN')}</Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Add Budget Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Budget</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Category</Text>
            <View style={styles.categoryGrid}>
              {categories.map((cat) => {
                const isSelected = newCategory === cat;
                const color = CATEGORY_COLORS[cat] || CATEGORY_COLORS.Others;
                
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      isSelected && { backgroundColor: color + '20', borderColor: color },
                    ]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text style={[styles.categoryChipText, isSelected && { color }]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.modalLabel}>Budget Limit</Text>
            <TextInput
              placeholder="Enter amount"
              placeholderTextColor={COLORS.textMuted}
              style={styles.modalInput}
              keyboardType="numeric"
              value={newLimit}
              onChangeText={setNewLimit}
              data-testid="budget-limit-input"
            />

            <TouchableOpacity onPress={addBudget} disabled={loading}>
              <LinearGradient
                colors={[COLORS.credit, '#00B377']}
                style={styles.modalButton}
              >
                <Text style={styles.modalButtonText}>
                  {loading ? "Adding..." : "Add Budget"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusFull,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  addBtn: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.credit,
    borderRadius: SIZES.radiusFull,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: SIZES.radiusXl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 6,
  },
  summaryValue: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  overallProgress: {
    marginTop: 20,
  },
  progressBg: {
    height: 8,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressPercent: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 6,
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  budgetCard: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: SIZES.radiusLg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  categoryName: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  budgetAmounts: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 12,
  },
  spentAmount: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '700',
  },
  limitAmount: {
    color: COLORS.textMuted,
    fontSize: 16,
    marginLeft: 4,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  percentText: {
    fontSize: 12,
    fontWeight: '600',
    width: 40,
    textAlign: 'right',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: COLORS.debit + '15',
    borderRadius: SIZES.radiusSm,
    gap: 8,
  },
  warningText: {
    color: COLORS.debit,
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
  },
  emptySubtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: COLORS.credit + '20',
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.credit,
  },
  emptyButtonText: {
    color: COLORS.credit,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: SIZES.radiusXl,
    borderTopRightRadius: SIZES.radiusXl,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  modalLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  modalInput: {
    backgroundColor: COLORS.backgroundLight,
    color: COLORS.white,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  modalButton: {
    padding: 16,
    borderRadius: SIZES.radiusMd,
    alignItems: 'center',
  },
  modalButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
