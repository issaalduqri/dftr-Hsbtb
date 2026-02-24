import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  Platform,
  useWindowDimensions,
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
import { fs, scale, getHorizontalPadding, getCardPadding } from "@/lib/responsive";

interface ContactReport {
  contact: Contact;
  balance: number;
  totalDebit: number;
  totalCredit: number;
  transactionCount: number;
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();
  const cPad = getCardPadding();
  const avatarSize = scale(40);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + scale(16) + webTopInset,
            paddingBottom: insets.bottom + scale(100),
            paddingHorizontal: hPad,
            ...(isTablet ? { alignSelf: "center", maxWidth: 600, width: "100%" } : {}),
          },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.headerTitle, { fontSize: fs(28), marginBottom: scale(20) }]}>التقارير</Text>

        <View style={[styles.statsRow, { gap: scale(12), marginBottom: scale(12) }]}>
          <View style={[styles.statCard, { backgroundColor: Colors.successLight, borderRadius: scale(16), padding: cPad }]}>
            <Ionicons name="trending-up" size={scale(24)} color={Colors.success} />
            <Text style={[styles.statAmount, { color: Colors.success, fontSize: fs(19) }]}>
              {formatAmount(totalDebit)}
            </Text>
            <Text style={[styles.statLabel, { fontSize: fs(13) }]}>اجمالي المدين</Text>
            <Text style={[styles.statCount, { fontSize: fs(11) }]}>{debtorsCount} شخص</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.dangerLight, borderRadius: scale(16), padding: cPad }]}>
            <Ionicons name="trending-down" size={scale(24)} color={Colors.danger} />
            <Text style={[styles.statAmount, { color: Colors.danger, fontSize: fs(19) }]}>
              {formatAmount(totalCredit)}
            </Text>
            <Text style={[styles.statLabel, { fontSize: fs(13) }]}>اجمالي الدائن</Text>
            <Text style={[styles.statCount, { fontSize: fs(11) }]}>{creditorsCount} شخص</Text>
          </View>
        </View>

        <View style={[styles.netCard, { borderRadius: scale(16), padding: scale(20), marginBottom: scale(20) }]}>
          <Text style={[styles.netLabel, { fontSize: fs(14) }]}>صافي الرصيد</Text>
          <Text
            style={[
              styles.netAmount,
              { color: netBalance >= 0 ? Colors.success : Colors.danger, fontSize: fs(26) },
            ]}
          >
            {netBalance >= 0 ? "+" : "-"} {formatAmount(netBalance)}
          </Text>
        </View>

        <View style={[styles.filterRow, { gap: scale(8), marginBottom: scale(16) }]}>
          {[
            { key: "all" as const, label: "الكل" },
            { key: "debtors" as const, label: "مدينون" },
            { key: "creditors" as const, label: "دائنون" },
          ].map((f) => (
            <Pressable
              key={f.key}
              style={[
                styles.filterChip,
                { paddingHorizontal: scale(16), paddingVertical: scale(8), borderRadius: scale(20) },
                filter === f.key && styles.filterChipActive,
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { fontSize: fs(13) },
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
                { padding: cPad, borderRadius: scale(16), marginBottom: scale(12) },
                pressed && { opacity: 0.7 },
              ]}
              onPress={() =>
                router.push({
                  pathname: "/contact/[id]",
                  params: { id: report.contact.id },
                })
              }
            >
              <View style={[styles.reportHeader, { marginBottom: scale(12) }]}>
                <View style={[styles.reportAvatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}>
                  <Text style={[styles.reportAvatarText, { fontSize: fs(16) }]}>
                    {report.contact.name.charAt(0)}
                  </Text>
                </View>
                <View style={[styles.reportInfo, { marginLeft: scale(12) }]}>
                  <Text style={[styles.reportName, { fontSize: fs(15) }]}>{report.contact.name}</Text>
                  <Text style={[styles.reportMeta, { fontSize: fs(12) }]}>
                    {report.transactionCount} معاملة
                  </Text>
                </View>
                <Text
                  style={[
                    styles.reportBalance,
                    {
                      color:
                        report.balance >= 0 ? Colors.success : Colors.danger,
                      fontSize: fs(16),
                    },
                  ]}
                >
                  {report.balance >= 0 ? "+" : "-"}{" "}
                  {formatAmount(report.balance)}
                </Text>
              </View>
              <View style={[styles.reportBar, { gap: scale(6) }]}>
                <View style={styles.reportBarRow}>
                  <Text style={[styles.reportBarLabel, { fontSize: fs(12) }]}>مدين</Text>
                  <Text style={[styles.reportBarValue, { color: Colors.success, fontSize: fs(12) }]}>
                    {formatAmount(report.totalDebit)}
                  </Text>
                </View>
                <View style={[styles.barTrack, { height: scale(6), borderRadius: scale(3) }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: Colors.success,
                        borderRadius: scale(3),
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
                  <Text style={[styles.reportBarLabel, { fontSize: fs(12) }]}>دائن</Text>
                  <Text style={[styles.reportBarValue, { color: Colors.danger, fontSize: fs(12) }]}>
                    {formatAmount(report.totalCredit)}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={[styles.emptyState, { paddingVertical: scale(60) }]}>
            <Ionicons
              name="analytics-outline"
              size={scale(64)}
              color={Colors.textLight}
            />
            <Text style={[styles.emptyTitle, { fontSize: fs(20) }]}>لا توجد بيانات</Text>
            <Text style={[styles.emptyText, { fontSize: fs(14) }]}>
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
  scrollContent: {},
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
    textAlign: "right",
  },
  statsRow: {
    flexDirection: "row",
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statAmount: {
    fontFamily: "Cairo_700Bold",
  },
  statLabel: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.textSecondary,
  },
  statCount: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textLight,
  },
  netCard: {
    backgroundColor: Colors.card,
    alignItems: "center",
  },
  netLabel: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.textSecondary,
  },
  netAmount: {
    fontFamily: "Cairo_700Bold",
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  filterChip: {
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
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  reportCard: {
    backgroundColor: Colors.card,
  },
  reportHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  reportAvatar: {
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  reportAvatarText: {
    fontFamily: "Cairo_700Bold",
    color: Colors.primary,
  },
  reportInfo: {
    flex: 1,
  },
  reportName: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.text,
  },
  reportMeta: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
  reportBalance: {
    fontFamily: "Cairo_700Bold",
  },
  reportBar: {},
  reportBarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  reportBarLabel: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
  reportBarValue: {
    fontFamily: "Cairo_600SemiBold",
  },
  barTrack: {
    backgroundColor: Colors.dangerLight,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
  },
  emptyText: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
