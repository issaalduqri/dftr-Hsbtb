import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, router } from "expo-router";
import { Colors } from "@/constants/colors";
import {
  getContacts,
  getTransactions,
  getContactBalance,
  Contact,
  Transaction,
} from "@/lib/storage";

interface ContactReport {
  contact: Contact;
  balance: number;
  totalDebit: number;
  totalCredit: number;
  transactionCount: number;
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [reports, setReports] = useState<ContactReport[]>([]);
  const [totalDebit, setTotalDebit] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);
  const [filter, setFilter] = useState<"all" | "debtors" | "creditors">("all");

  const loadData = useCallback(async () => {
    const contacts = await getContacts();
    const transactions = await getTransactions();

    let debit = 0;
    let credit = 0;
    transactions.forEach((t) => {
      if (t.type === "debit") debit += t.amount;
      else credit += t.amount;
    });
    setTotalDebit(debit);
    setTotalCredit(credit);

    const contactReports: ContactReport[] = contacts.map((c) => {
      const trans = transactions.filter((t) => t.contactId === c.id);
      const cDebit = trans
        .filter((t) => t.type === "debit")
        .reduce((sum, t) => sum + t.amount, 0);
      const cCredit = trans
        .filter((t) => t.type === "credit")
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        contact: c,
        balance: getContactBalance(trans),
        totalDebit: cDebit,
        totalCredit: cCredit,
        transactionCount: trans.length,
      };
    });

    contactReports.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    setReports(contactReports);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatAmount = (amount: number) => {
    return Math.abs(amount).toLocaleString("ar-SA", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

  const filteredReports = reports.filter((r) => {
    if (filter === "debtors") return r.balance > 0;
    if (filter === "creditors") return r.balance < 0;
    return true;
  });

  const debtorsCount = reports.filter((r) => r.balance > 0).length;
  const creditorsCount = reports.filter((r) => r.balance < 0).length;
  const netBalance = totalDebit - totalCredit;

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16 + webTopInset,
            paddingBottom: insets.bottom + 100,
          },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>التقارير</Text>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: Colors.successLight }]}>
            <Ionicons name="trending-up" size={24} color={Colors.success} />
            <Text style={[styles.statAmount, { color: Colors.success }]}>
              {formatAmount(totalDebit)}
            </Text>
            <Text style={styles.statLabel}>اجمالي المدين</Text>
            <Text style={styles.statCount}>{debtorsCount} شخص</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.dangerLight }]}>
            <Ionicons name="trending-down" size={24} color={Colors.danger} />
            <Text style={[styles.statAmount, { color: Colors.danger }]}>
              {formatAmount(totalCredit)}
            </Text>
            <Text style={styles.statLabel}>اجمالي الدائن</Text>
            <Text style={styles.statCount}>{creditorsCount} شخص</Text>
          </View>
        </View>

        <View style={styles.netCard}>
          <Text style={styles.netLabel}>صافي الرصيد</Text>
          <Text
            style={[
              styles.netAmount,
              { color: netBalance >= 0 ? Colors.success : Colors.danger },
            ]}
          >
            {netBalance >= 0 ? "+" : "-"} {formatAmount(netBalance)}
          </Text>
        </View>

        <View style={styles.filterRow}>
          {[
            { key: "all" as const, label: "الكل" },
            { key: "debtors" as const, label: "مدينون" },
            { key: "creditors" as const, label: "دائنون" },
          ].map((f) => (
            <Pressable
              key={f.key}
              style={[
                styles.filterChip,
                filter === f.key && styles.filterChipActive,
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filter === f.key && styles.filterChipTextActive,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {filteredReports.length > 0 ? (
          filteredReports.map((report) => (
            <Pressable
              key={report.contact.id}
              style={({ pressed }) => [
                styles.reportCard,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() =>
                router.push({
                  pathname: "/contact/[id]",
                  params: { id: report.contact.id },
                })
              }
            >
              <View style={styles.reportHeader}>
                <View style={styles.reportAvatar}>
                  <Text style={styles.reportAvatarText}>
                    {report.contact.name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.reportInfo}>
                  <Text style={styles.reportName}>{report.contact.name}</Text>
                  <Text style={styles.reportMeta}>
                    {report.transactionCount} معاملة
                  </Text>
                </View>
                <Text
                  style={[
                    styles.reportBalance,
                    {
                      color:
                        report.balance >= 0 ? Colors.success : Colors.danger,
                    },
                  ]}
                >
                  {report.balance >= 0 ? "+" : "-"}{" "}
                  {formatAmount(report.balance)}
                </Text>
              </View>
              <View style={styles.reportBar}>
                <View style={styles.reportBarRow}>
                  <Text style={styles.reportBarLabel}>مدين</Text>
                  <Text style={[styles.reportBarValue, { color: Colors.success }]}>
                    {formatAmount(report.totalDebit)}
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: Colors.success,
                        width: `${
                          report.totalDebit + report.totalCredit > 0
                            ? (report.totalDebit /
                                (report.totalDebit + report.totalCredit)) *
                              100
                            : 0
                        }%`,
                      },
                    ]}
                  />
                </View>
                <View style={styles.reportBarRow}>
                  <Text style={styles.reportBarLabel}>دائن</Text>
                  <Text style={[styles.reportBarValue, { color: Colors.danger }]}>
                    {formatAmount(report.totalCredit)}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons
              name="analytics-outline"
              size={64}
              color={Colors.textLight}
            />
            <Text style={styles.emptyTitle}>لا توجد بيانات</Text>
            <Text style={styles.emptyText}>
              اضف معاملات لعرض التقارير
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
    color: Colors.text,
    textAlign: "right",
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 4,
  },
  statAmount: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
  },
  statLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  statCount: {
    fontFamily: "Cairo_400Regular",
    fontSize: 11,
    color: Colors.textLight,
  },
  netCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  netLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  netAmount: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    justifyContent: "flex-end",
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  reportCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  reportHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  reportAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  reportAvatarText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: Colors.primary,
  },
  reportInfo: {
    flex: 1,
    marginLeft: 12,
  },
  reportName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.text,
  },
  reportMeta: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  reportBalance: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
  },
  reportBar: {
    gap: 6,
  },
  reportBarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  reportBarLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  reportBarValue: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 12,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.dangerLight,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
    color: Colors.text,
  },
  emptyText: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
