import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import API from "../services/api";
import { COLORS, CATEGORY_COLORS, CATEGORY_ICONS, SIZES } from "../constants/theme";

const filters = [
  { key: "all", label: "All" },
  { key: "debit", label: "Expenses" },
  { key: "credit", label: "Income" },
];

export default function TransactionsScreen({ route, navigation }) {
  const [expenses, setExpenses] = useState(route.params?.expenses || []);
  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const getExpenses = useCallback(async () => {
    try {
      const res = await API.get("/expenses");
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      // Silent fail
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      getExpenses();
    }, [getExpenses])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await getExpenses();
    setRefreshing(false);
  }, [getExpenses]);

  const filteredExpenses = useMemo(() => {
    if (filter === "all") return expenses;
    return expenses.filter((e) => e.type === filter);
  }, [expenses, filter]);

  const groupedExpenses = useMemo(() => {
    const groups = {};
    filteredExpenses.forEach((expense) => {
      const date = new Date(expense.createdAt);
      const key = date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      if (!groups[key]) groups[key] = [];
      groups[key].push(expense);
    });

    return Object.entries(groups).map(([date, items]) => ({
      date,
      items,
      total: items.reduce((sum, e) => {
        return e.type === "credit" ? sum + e.amount : sum - e.amount;
      }, 0),
    }));
  }, [filteredExpenses]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transactions</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("AddExpense")}
          data-testid="add-transaction-btn"
        >
          <Ionicons name="add" size={24} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {filters.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.filterTab, filter === item.key && styles.filterTabActive]}
            onPress={() => setFilter(item.key)}
            data-testid={`filter-${item.key}`}
          >
            <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Transactions List */}
      {filteredExpenses.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="receipt-outline" size={64} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Transactions</Text>
          <Text style={styles.emptySubtitle}>
            {filter === "all" 
              ? "Start by adding your first transaction" 
              : `No ${filter === "credit" ? "income" : "expense"} transactions yet`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedExpenses}
          keyExtractor={(item) => item.date}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.credit} />
          }
          renderItem={({ item: group }) => (
            <View style={styles.dateGroup}>
              <View style={styles.dateHeader}>
                <Text style={styles.dateText}>{group.date}</Text>
                <Text style={[
                  styles.dateTotalText,
                  { color: group.total >= 0 ? COLORS.credit : COLORS.debit }
                ]}>
                  {group.total >= 0 ? '+' : ''}₹{Math.abs(group.total).toLocaleString('en-IN')}
                </Text>
              </View>
              
              {group.items.map((item) => (
                <TransactionItem key={item._id} item={item} />
              ))}
            </View>
          )}
        />
      )}
    </View>
  );
}

const TransactionItem = ({ item }) => {
  const isCredit = item.type === "credit";
  const iconName = CATEGORY_ICONS[item.category] || CATEGORY_ICONS.Others;
  const iconColor = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Others;

  return (
    <View style={styles.transactionItem}>
      <View style={[styles.transactionIcon, { backgroundColor: iconColor + "20" }]}>
        <Ionicons name={iconName} size={20} color={iconColor} />
      </View>
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionCategory}>{item.category}</Text>
        <Text style={styles.transactionMerchant}>{item.merchant || "Manual entry"}</Text>
      </View>
      <View style={styles.transactionAmountContainer}>
        <Text style={[styles.transactionAmount, { color: isCredit ? COLORS.credit : COLORS.debit }]}>
          {isCredit ? "+" : "-"}₹{item.amount.toLocaleString("en-IN")}
        </Text>
        <Text style={styles.transactionTime}>
          {new Date(item.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusFull,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "700",
  },
  addBtn: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.credit,
    borderRadius: SIZES.radiusFull,
    justifyContent: "center",
    alignItems: "center",
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  filterTab: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterTabActive: {
    backgroundColor: COLORS.credit + "20",
    borderColor: COLORS.credit,
  },
  filterText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: "500",
  },
  filterTextActive: {
    color: COLORS.credit,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dateText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
  dateTotalText: {
    fontSize: 14,
    fontWeight: "700",
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: SIZES.radiusMd,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusMd,
    justifyContent: "center",
    alignItems: "center",
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 14,
  },
  transactionCategory: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "600",
  },
  transactionMerchant: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  transactionAmountContainer: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "700",
  },
  transactionTime: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 16,
  },
  emptySubtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
  },
});
