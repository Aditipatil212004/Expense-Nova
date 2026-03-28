import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import API from "../services/api";
import { COLORS, CATEGORY_COLORS, SIZES } from "../constants/theme";

const categories = [
  { name: "Food", icon: "fast-food-outline" },
  { name: "Travel", icon: "car-outline" },
  { name: "Shopping", icon: "bag-outline" },
  { name: "Bills", icon: "receipt-outline" },
  { name: "Entertainment", icon: "game-controller-outline" },
  { name: "Others", icon: "ellipse-outline" },
];

const paymentMethods = ["UPI", "Credit Card", "Debit Card", "Cash", "Net Banking"];
const transactionTypes = [
  { type: "debit", label: "Expense", icon: "arrow-up-circle", color: COLORS.debit },
  { type: "credit", label: "Income", icon: "arrow-down-circle", color: COLORS.credit },
];

export default function AddExpenseScreen({ navigation }) {
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("Food");
  const [method, setMethod] = useState("UPI");
  const [transactionType, setTransactionType] = useState("debit");
  const [loading, setLoading] = useState(false);

  const addExpense = async () => {
    if (!amount || Number(amount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }

    setLoading(true);
    try {
      await API.post("/expenses", {
        amount: Number(amount),
        category: transactionType === "credit" ? "Income" : category,
        merchant: merchant || "Manual",
        type: transactionType,
      });
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", "Failed to add transaction. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.title}>Add Transaction</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Transaction Type Toggle */}
          <View style={styles.typeContainer}>
            {transactionTypes.map((item) => (
              <TouchableOpacity
                key={item.type}
                style={[
                  styles.typeButton,
                  transactionType === item.type && { 
                    backgroundColor: item.color + '20',
                    borderColor: item.color,
                  },
                ]}
                onPress={() => setTransactionType(item.type)}
                data-testid={`type-${item.type}`}
              >
                <Ionicons 
                  name={item.icon} 
                  size={24} 
                  color={transactionType === item.type ? item.color : COLORS.textMuted} 
                />
                <Text style={[
                  styles.typeText,
                  transactionType === item.type && { color: item.color }
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Amount Input */}
          <View style={styles.amountContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              data-testid="amount-input"
            />
          </View>

          {/* Merchant Input */}
          <View style={styles.section}>
            <Text style={styles.label}>Merchant / Note</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Swiggy, Amazon, Salary..."
              placeholderTextColor={COLORS.textMuted}
              value={merchant}
              onChangeText={setMerchant}
              data-testid="merchant-input"
            />
          </View>

          {/* Category Selection (only for expenses) */}
          {transactionType === "debit" && (
            <View style={styles.section}>
              <Text style={styles.label}>Category</Text>
              <View style={styles.chipContainer}>
                {categories.map((item) => {
                  const isSelected = category === item.name;
                  const chipColor = CATEGORY_COLORS[item.name] || COLORS.textMuted;
                  
                  return (
                    <TouchableOpacity
                      key={item.name}
                      style={[
                        styles.chip,
                        isSelected && { backgroundColor: chipColor + '20', borderColor: chipColor },
                      ]}
                      onPress={() => setCategory(item.name)}
                      data-testid={`category-${item.name.toLowerCase()}`}
                    >
                      <Ionicons 
                        name={item.icon} 
                        size={18} 
                        color={isSelected ? chipColor : COLORS.textMuted} 
                      />
                      <Text style={[
                        styles.chipText,
                        isSelected && { color: chipColor }
                      ]}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Payment Method */}
          <View style={styles.section}>
            <Text style={styles.label}>Payment Method</Text>
            <View style={styles.chipContainer}>
              {paymentMethods.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.methodChip,
                    method === item && styles.methodChipActive,
                  ]}
                  onPress={() => setMethod(item)}
                  data-testid={`method-${item.toLowerCase().replace(' ', '-')}`}
                >
                  <Text style={[
                    styles.methodText,
                    method === item && styles.methodTextActive
                  ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity 
            onPress={addExpense} 
            disabled={loading}
            style={styles.submitContainer}
            data-testid="submit-transaction"
          >
            <LinearGradient
              colors={transactionType === "credit" 
                ? [COLORS.credit, '#00B377'] 
                : [COLORS.debit, '#CC2F26']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitButton}
            >
              <Ionicons 
                name={transactionType === "credit" ? "add-circle" : "remove-circle"} 
                size={22} 
                color={COLORS.white} 
              />
              <Text style={styles.submitText}>
                {loading ? "Adding..." : `Add ${transactionType === "credit" ? "Income" : "Expense"}`}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  title: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  typeContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeText: {
    color: COLORS.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 32,
    paddingHorizontal: 20,
  },
  currencySymbol: {
    color: COLORS.white,
    fontSize: 48,
    fontWeight: '300',
    marginRight: 8,
  },
  amountInput: {
    color: COLORS.white,
    fontSize: 64,
    fontWeight: '700',
    minWidth: 100,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: COLORS.card,
    color: COLORS.white,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  methodChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  methodChipActive: {
    backgroundColor: COLORS.accent + '20',
    borderColor: COLORS.accent,
  },
  methodText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  methodTextActive: {
    color: COLORS.accent,
  },
  submitContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 40,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: SIZES.radiusLg,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
});
