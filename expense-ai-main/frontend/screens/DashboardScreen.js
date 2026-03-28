import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  RefreshControl,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import API from "../services/api";
import { PieChart, BarChart } from "react-native-chart-kit";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, CATEGORY_COLORS, CATEGORY_ICONS, SIZES } from "../constants/theme";

const { width } = Dimensions.get("window");
const POLLING_INTERVAL_MS = 5000;

export default function DashboardScreen({ navigation }) {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ totalCredited: 0, totalDebited: 0 });
  const [liveNotification, setLiveNotification] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState("User");
  const latestExpenseIdRef = useRef(null);
  const notificationAnim = useRef(new Animated.Value(0)).current;

  // Show notification animation
  const showNotification = useCallback((message) => {
    setLiveNotification(message);
    Animated.sequence([
      Animated.timing(notificationAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(2500),
      Animated.timing(notificationAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setLiveNotification(""));
  }, [notificationAnim]);

  // Fetch expenses
  const getExpenses = useCallback(async (notifyOnNew = false) => {
    try {
      const res = await API.get("/expenses");
      const fetched = Array.isArray(res.data) ? res.data : [];

      if (fetched.length > 0 && notifyOnNew) {
        const newest = fetched[0];
        if (latestExpenseIdRef.current && newest._id !== latestExpenseIdRef.current) {
          const typeText = newest.type === "credit" ? "Received" : "Spent";
          showNotification(`${typeText} ₹${newest.amount} - ${newest.category}`);
        }
        latestExpenseIdRef.current = newest._id;
      } else if (fetched.length > 0) {
        latestExpenseIdRef.current = fetched[0]._id;
      }

      setExpenses(fetched);
    } catch (err) {
      // Silent fail
    }
  }, [showNotification]);

  // Fetch summary
  const getSummary = useCallback(async () => {
    try {
      const res = await API.get("/expenses/notifications/summary");
      setSummary({
        totalCredited: res.data?.totalCredited || 0,
        totalDebited: res.data?.totalDebited || 0,
      });
    } catch (err) {
      // Silent fail
    }
  }, []);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([getExpenses(false), getSummary()]);
    setRefreshing(false);
  }, [getExpenses, getSummary]);

  // Initial load
  useFocusEffect(
    useCallback(() => {
      getExpenses(false);
      getSummary();
    }, [getExpenses, getSummary])
  );

  // Real-time polling
  useEffect(() => {
    const interval = setInterval(() => {
      getExpenses(true);
      getSummary();
    }, POLLING_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [getExpenses, getSummary]);

  // Calculate totals
  const totalBalance = summary.totalCredited - summary.totalDebited;

  // Category chart data with fixed colors
  const chartData = useMemo(() => {
    const categoryMap = {};
    expenses.filter(e => e.type !== "credit").forEach((e) => {
      categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
    });

    return Object.entries(categoryMap).map(([name, amount]) => ({
      name,
      amount,
      color: CATEGORY_COLORS[name] || CATEGORY_COLORS.Others,
      legendFontColor: COLORS.textSecondary,
      legendFontSize: 11,
    }));
  }, [expenses]);

  // Monthly trend data
  const monthlyData = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const currentMonth = new Date().getMonth();
    const labels = [];
    const data = [];

    for (let i = 5; i >= 0; i--) {
      const monthIdx = (currentMonth - i + 12) % 12;
      labels.push(months[monthIdx]);
      
      const monthExpenses = expenses.filter(e => {
        const expDate = new Date(e.createdAt);
        return expDate.getMonth() === monthIdx && e.type !== "credit";
      });
      data.push(monthExpenses.reduce((sum, e) => sum + e.amount, 0));
    }

    return { labels, data };
  }, [expenses]);

  // Logout handler
  const handleLogout = async () => {
    await AsyncStorage.removeItem("token");
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  return (
    <View style={styles.container}>
      {/* Notification Banner */}
      {liveNotification ? (
        <Animated.View 
          style={[
            styles.notificationBanner, 
            { opacity: notificationAnim, transform: [{ translateY: notificationAnim.interpolate({
              inputRange: [0, 1], outputRange: [-20, 0]
            })}] }
          ]}
        >
          <Ionicons name="notifications" size={18} color={COLORS.credit} />
          <Text style={styles.notificationText}>{liveNotification}</Text>
        </Animated.View>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.credit} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good {getGreeting()}</Text>
            <Text style={styles.userName}>Welcome back</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn} data-testid="logout-btn">
            <Ionicons name="log-out-outline" size={22} color={COLORS.debit} />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <LinearGradient
          colors={[COLORS.card, COLORS.cardLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <Text style={styles.balanceLabel}>NET BALANCE</Text>
          <Text style={[styles.balanceAmount, { color: totalBalance >= 0 ? COLORS.credit : COLORS.debit }]}>
            ₹{Math.abs(totalBalance).toLocaleString('en-IN')}
          </Text>
          
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <View style={[styles.indicator, { backgroundColor: COLORS.credit }]} />
              <View>
                <Text style={styles.balanceItemLabel}>CREDITED</Text>
                <Text style={[styles.balanceItemValue, { color: COLORS.credit }]}>
                  +₹{summary.totalCredited.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.balanceItem}>
              <View style={[styles.indicator, { backgroundColor: COLORS.debit }]} />
              <View>
                <Text style={styles.balanceItemLabel}>DEBITED</Text>
                <Text style={[styles.balanceItemValue, { color: COLORS.debit }]}>
                  -₹{summary.totalDebited.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <QuickAction 
            icon="add-circle" 
            label="Add" 
            color={COLORS.credit}
            onPress={() => navigation.navigate("AddExpense")}
          />
          <QuickAction 
            icon="wallet" 
            label="Budget" 
            color={COLORS.accent}
            onPress={() => navigation.navigate("Budget")}
          />
          <QuickAction 
            icon="analytics" 
            label="Insights" 
            color={COLORS.warning}
            onPress={() => navigation.navigate("Insights", { expenses })}
          />
          <QuickAction 
            icon="list" 
            label="All" 
            color={COLORS.purple}
            onPress={() => navigation.navigate("Transactions", { expenses })}
          />
        </View>

        {/* Expense Breakdown Pie Chart */}
        {chartData.length > 0 && (
          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Expense Breakdown</Text>
            <View style={styles.chartContainer}>
              <PieChart
                data={chartData}
                width={width - 40}
                height={200}
                chartConfig={{
                  color: () => COLORS.white,
                }}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="15"
                hasLegend={true}
              />
            </View>
          </View>
        )}

        {/* Monthly Trend Bar Chart */}
        {monthlyData.data.some(v => v > 0) && (
          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Monthly Spending</Text>
            <BarChart
              data={{
                labels: monthlyData.labels,
                datasets: [{ data: monthlyData.data.map(d => d || 0) }],
              }}
              width={width - 40}
              height={180}
              yAxisLabel="₹"
              chartConfig={{
                backgroundColor: COLORS.card,
                backgroundGradientFrom: COLORS.card,
                backgroundGradientTo: COLORS.card,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(0, 229, 153, ${opacity})`,
                labelColor: () => COLORS.textSecondary,
                barPercentage: 0.6,
                propsForBackgroundLines: {
                  strokeDasharray: "",
                  stroke: COLORS.border,
                },
              }}
              style={styles.barChart}
            />
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.transactionsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Transactions", { expenses })}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {expenses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No transactions yet</Text>
              <Text style={styles.emptySubtext}>Add your first expense or income</Text>
            </View>
          ) : (
            expenses.slice(0, 5).map((item, index) => (
              <TransactionItem key={item._id || index} item={item} />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// Helper components
const QuickAction = ({ icon, label, color, onPress }) => (
  <TouchableOpacity style={styles.actionItem} onPress={onPress} data-testid={`action-${label.toLowerCase()}`}>
    <View style={[styles.actionIcon, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.actionLabel}>{label}</Text>
  </TouchableOpacity>
);

const TransactionItem = ({ item }) => {
  const isCredit = item.type === "credit";
  const iconName = CATEGORY_ICONS[item.category] || CATEGORY_ICONS.Others;
  const iconColor = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Others;
  
  return (
    <View style={styles.transactionItem}>
      <View style={[styles.transactionIcon, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={iconName} size={20} color={iconColor} />
      </View>
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionCategory}>{item.category}</Text>
        <Text style={styles.transactionMerchant}>{item.merchant || 'Manual entry'}</Text>
      </View>
      <View style={styles.transactionAmountContainer}>
        <Text style={[styles.transactionAmount, { color: isCredit ? COLORS.credit : COLORS.debit }]}>
          {isCredit ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.transactionDate}>
          {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
        </Text>
      </View>
    </View>
  );
};

// Helper function
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  notificationBanner: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: SIZES.radiusMd,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 100,
    borderWidth: 1,
    borderColor: COLORS.credit + '40',
  },
  notificationText: {
    color: COLORS.white,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  greeting: {
    color: COLORS.textSecondary,
    fontSize: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  userName: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  logoutBtn: {
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: SIZES.radiusFull,
  },
  balanceCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: SIZES.radiusXl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  balanceLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    letterSpacing: 2,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
  },
  balanceRow: {
    flexDirection: 'row',
    marginTop: 24,
    alignItems: 'center',
  },
  balanceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicator: {
    width: 4,
    height: 32,
    borderRadius: 2,
    marginRight: 12,
  },
  balanceItemLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  balanceItemValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
    marginHorizontal: 16,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 24,
  },
  actionItem: {
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: SIZES.radiusLg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500',
  },
  chartSection: {
    marginTop: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  chartContainer: {
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  barChart: {
    borderRadius: SIZES.radiusLg,
  },
  transactionsSection: {
    marginTop: 32,
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  seeAll: {
    color: COLORS.credit,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySubtext: {
    color: COLORS.textMuted,
    fontSize: 14,
    marginTop: 4,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 14,
  },
  transactionCategory: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  transactionMerchant: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  transactionAmountContainer: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  transactionDate: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
