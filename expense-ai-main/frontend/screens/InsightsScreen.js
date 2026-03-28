import React, { useMemo } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  Dimensions, 
  ScrollView, 
  TouchableOpacity 
} from "react-native";
import { PieChart, BarChart } from "react-native-chart-kit";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, CATEGORY_COLORS, SIZES } from "../constants/theme";

const { width } = Dimensions.get("window");

export default function InsightsScreen({ route, navigation }) {
  const { expenses = [] } = route.params || {};

  // Calculate category breakdown
  const categoryData = useMemo(() => {
    const map = {};
    expenses
      .filter((e) => e.type !== "credit")
      .forEach((e) => {
        map[e.category] = (map[e.category] || 0) + e.amount;
      });

    return Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        color: CATEGORY_COLORS[name] || CATEGORY_COLORS.Others,
        legendFontColor: COLORS.textSecondary,
        legendFontSize: 11,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  // Calculate monthly trend
  const monthlyTrend = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentMonth = new Date().getMonth();
    const labels = [];
    const data = [];

    for (let i = 5; i >= 0; i--) {
      const monthIdx = (currentMonth - i + 12) % 12;
      labels.push(months[monthIdx]);

      const monthExpenses = expenses.filter((e) => {
        const expDate = new Date(e.createdAt);
        return expDate.getMonth() === monthIdx && e.type !== "credit";
      });
      data.push(monthExpenses.reduce((sum, e) => sum + e.amount, 0));
    }

    return { labels, data };
  }, [expenses]);

  // Calculate insights
  const insights = useMemo(() => {
    const debitExpenses = expenses.filter((e) => e.type !== "credit");
    const creditExpenses = expenses.filter((e) => e.type === "credit");

    const totalSpent = debitExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = creditExpenses.reduce((sum, e) => sum + e.amount, 0);
    const avgTransaction = debitExpenses.length > 0 ? totalSpent / debitExpenses.length : 0;

    const topCategory = categoryData.length > 0 ? categoryData[0] : null;
    const topCategoryPercent = topCategory && totalSpent > 0 
      ? Math.round((topCategory.amount / totalSpent) * 100) 
      : 0;

    return {
      totalSpent,
      totalIncome,
      avgTransaction,
      topCategory,
      topCategoryPercent,
      transactionCount: debitExpenses.length,
    };
  }, [expenses, categoryData]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Insights</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {expenses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="analytics-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Data Yet</Text>
            <Text style={styles.emptySubtitle}>Add some transactions to see insights</Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <Ionicons name="trending-up" size={24} color={COLORS.credit} />
                <Text style={styles.summaryLabel}>Total Income</Text>
                <Text style={[styles.summaryValue, { color: COLORS.credit }]}>
                  ₹{insights.totalIncome.toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.summaryCard}>
                <Ionicons name="trending-down" size={24} color={COLORS.debit} />
                <Text style={styles.summaryLabel}>Total Spent</Text>
                <Text style={[styles.summaryValue, { color: COLORS.debit }]}>
                  ₹{insights.totalSpent.toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.summaryCard}>
                <Ionicons name="calculator" size={24} color={COLORS.accent} />
                <Text style={styles.summaryLabel}>Avg Transaction</Text>
                <Text style={[styles.summaryValue, { color: COLORS.accent }]}>
                  ₹{Math.round(insights.avgTransaction).toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.summaryCard}>
                <Ionicons name="receipt" size={24} color={COLORS.warning} />
                <Text style={styles.summaryLabel}>Transactions</Text>
                <Text style={[styles.summaryValue, { color: COLORS.warning }]}>
                  {insights.transactionCount}
                </Text>
              </View>
            </View>

            {/* Top Spending Insight */}
            {insights.topCategory && (
              <View style={styles.insightCard}>
                <View style={styles.insightIcon}>
                  <Ionicons name="bulb" size={24} color={COLORS.warning} />
                </View>
                <View style={styles.insightContent}>
                  <Text style={styles.insightTitle}>Top Spending Category</Text>
                  <Text style={styles.insightText}>
                    You spend most on{" "}
                    <Text style={{ color: CATEGORY_COLORS[insights.topCategory.name], fontWeight: "700" }}>
                      {insights.topCategory.name}
                    </Text>
                    {" "}({insights.topCategoryPercent}% of total expenses)
                  </Text>
                </View>
              </View>
            )}

            {/* Expense Breakdown Pie Chart */}
            {categoryData.length > 0 && (
              <View style={styles.chartSection}>
                <Text style={styles.sectionTitle}>Expense Breakdown</Text>
                <View style={styles.chartCard}>
                  <PieChart
                    data={categoryData}
                    width={width - 56}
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

                {/* Category List */}
                <View style={styles.categoryList}>
                  {categoryData.map((item, index) => {
                    const percent = insights.totalSpent > 0 
                      ? Math.round((item.amount / insights.totalSpent) * 100) 
                      : 0;
                    
                    return (
                      <View key={item.name} style={styles.categoryItem}>
                        <View style={styles.categoryInfo}>
                          <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                          <Text style={styles.categoryName}>{item.name}</Text>
                        </View>
                        <View style={styles.categoryValues}>
                          <Text style={styles.categoryAmount}>
                            ₹{item.amount.toLocaleString('en-IN')}
                          </Text>
                          <Text style={styles.categoryPercent}>{percent}%</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Monthly Trend Bar Chart */}
            {monthlyTrend.data.some((v) => v > 0) && (
              <View style={styles.chartSection}>
                <Text style={styles.sectionTitle}>Monthly Spending</Text>
                <View style={styles.chartCard}>
                  <BarChart
                    data={{
                      labels: monthlyTrend.labels,
                      datasets: [{ data: monthlyTrend.data.map((d) => d || 0) }],
                    }}
                    width={width - 56}
                    height={180}
                    yAxisLabel="₹"
                    chartConfig={{
                      backgroundColor: "transparent",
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
              </View>
            )}

            {/* Spending Tips */}
            <View style={styles.tipsSection}>
              <Text style={styles.sectionTitle}>Smart Tips</Text>
              
              {insights.topCategory && insights.topCategoryPercent > 40 && (
                <View style={styles.tipCard}>
                  <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
                  <Text style={styles.tipText}>
                    {insights.topCategory.name} accounts for {insights.topCategoryPercent}% of your spending. Consider setting a budget limit.
                  </Text>
                </View>
              )}

              {insights.totalIncome > 0 && insights.totalSpent > insights.totalIncome && (
                <View style={[styles.tipCard, { borderColor: COLORS.debit + '40' }]}>
                  <Ionicons name="warning" size={20} color={COLORS.debit} />
                  <Text style={styles.tipText}>
                    You're spending more than your income. Review your expenses to stay on track.
                  </Text>
                </View>
              )}

              {insights.totalSpent > 0 && insights.avgTransaction > 500 && (
                <View style={styles.tipCard}>
                  <Ionicons name="information-circle" size={20} color={COLORS.accent} />
                  <Text style={styles.tipText}>
                    Your average transaction is ₹{Math.round(insights.avgTransaction)}. Small daily savings add up!
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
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
  content: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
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
    marginTop: 8,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 10,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  insightCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.warning + '15',
    padding: 16,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.warning + '30',
    marginBottom: 24,
  },
  insightIcon: {
    width: 44,
    height: 44,
    borderRadius: SIZES.radiusMd,
    backgroundColor: COLORS.warning + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    color: COLORS.warning,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  insightText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  chartSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  barChart: {
    borderRadius: SIZES.radiusLg,
  },
  categoryList: {
    marginTop: 16,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '500',
  },
  categoryValues: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  categoryPercent: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  tipsSection: {
    marginTop: 8,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.warning + '30',
    marginBottom: 12,
    gap: 12,
  },
  tipText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
