import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Platform,
  Pressable,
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

interface ContactSummary {
  contact: Contact;
  balance: number;
  transactionCount: number;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [totalDebit, setTotalDebit] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState<
    (Transaction & { contactName: string })[]
  >([]);
  const [topContacts, setTopContacts] = useState<ContactSummary[]>([]);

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

    const contactMap = new Map(contacts.map((c) => [c.id, c]));
    const recent = transactions
      .sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      )
      .slice(0, 5)
      .map((t) => ({
        ...t,
        contactName: contactMap.get(t.contactId)?.name || "",
      }));
    setRecentTransactions(recent);

    const summaries: ContactSummary[] = contacts.map((contact) => {
      const contactTrans = transactions.filter(
        (t) => t.contactId === contact.id
      );
      return {
        contact,
        balance: getContactBalance(contactTrans),
        transactionCount: contactTrans.length,
      };
    });
    summaries.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    setTopContacts(summaries.slice(0, 5));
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

  const netBalance = totalDebit - totalCredit;

  const formatAmount = (amount: number) => {
    return Math.abs(amount).toLocaleString("ar-SA", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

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
        <Text style={styles.headerTitle}>دفتر الحسابات</Text>
        <Text style={styles.headerSubtitle}>ملخص الحسابات</Text>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>الرصيد الصافي</Text>
          <Text
            style={[
              styles.balanceAmount,
              { color: netBalance >= 0 ? Colors.success : Colors.danger },
            ]}
          >
            {netBalance >= 0 ? "+" : "-"} {formatAmount(netBalance)}
          </Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <View
                style={[styles.balanceDot, { backgroundColor: Colors.success }]}
              />
              <Text style={styles.balanceItemLabel}>لك (مدين)</Text>
              <Text style={[styles.balanceItemAmount, { color: Colors.success }]}>
                {formatAmount(totalDebit)}
              </Text>
            </View>
            <View style={styles.balanceDivider} />
            <View style={styles.balanceItem}>
              <View
                style={[styles.balanceDot, { backgroundColor: Colors.danger }]}
              />
              <Text style={styles.balanceItemLabel}>عليك (دائن)</Text>
              <Text style={[styles.balanceItemAmount, { color: Colors.danger }]}>
                {formatAmount(totalCredit)}
              </Text>
            </View>
          </View>
        </View>

        {topContacts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>اعلى الحسابات</Text>
            {topContacts.map((item) => (
              <Pressable
                key={item.contact.id}
                style={({ pressed }) => [
                  styles.contactCard,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/contact/[id]",
                    params: { id: item.contact.id },
                  })
                }
              >
                <View style={styles.contactAvatar}>
                  <Text style={styles.contactAvatarText}>
                    {item.contact.name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{item.contact.name}</Text>
                  <Text style={styles.contactMeta}>
                    {item.transactionCount} معاملة
                  </Text>
                </View>
                <Text
                  style={[
                    styles.contactBalance,
                    {
                      color:
                        item.balance >= 0 ? Colors.success : Colors.danger,
                    },
                  ]}
                >
                  {item.balance >= 0 ? "+" : "-"} {formatAmount(item.balance)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {recentTransactions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>اخر المعاملات</Text>
            {recentTransactions.map((t) => (
              <View key={t.id} style={styles.transactionCard}>
                <View
                  style={[
                    styles.transactionIcon,
                    {
                      backgroundColor:
                        t.type === "debit"
                          ? Colors.successLight
                          : Colors.dangerLight,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      t.type === "debit" ? "arrow-down" : "arrow-up"
                    }
                    size={18}
                    color={
                      t.type === "debit" ? Colors.success : Colors.danger
                    }
                  />
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionName}>{t.contactName}</Text>
                  <Text style={styles.transactionDesc}>
                    {t.description || (t.type === "debit" ? "مدين" : "دائن")}
                  </Text>
                </View>
                <View style={styles.transactionRight}>
                  <Text
                    style={[
                      styles.transactionAmount,
                      {
                        color:
                          t.type === "debit" ? Colors.success : Colors.danger,
                      },
                    ]}
                  >
                    {t.type === "debit" ? "+" : "-"} {formatAmount(t.amount)}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {new Date(t.date).toLocaleDateString("ar-SA")}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {topContacts.length === 0 && recentTransactions.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>لا توجد بيانات</Text>
            <Text style={styles.emptyText}>
              ابدا بإضافة جهات اتصال ومعاملات لتتبع حساباتك
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.emptyButton,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => router.push("/add-contact")}
            >
              <Ionicons name="add" size={20} color={Colors.white} />
              <Text style={styles.emptyButtonText}>اضافة جهة اتصال</Text>
            </Pressable>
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
  },
  headerSubtitle: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "right",
    marginBottom: 20,
  },
  balanceCard: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  balanceLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
  },
  balanceAmount: {
    fontFamily: "Cairo_700Bold",
    fontSize: 36,
    color: Colors.white,
    textAlign: "center",
    marginVertical: 8,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  balanceItem: {
    alignItems: "center",
    gap: 4,
  },
  balanceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  balanceItemLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
  },
  balanceItemAmount: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: Colors.white,
  },
  balanceDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: Colors.text,
    textAlign: "right",
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  contactAvatarText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: Colors.primary,
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
  },
  contactName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.text,
  },
  contactMeta: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  contactBalance: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
  },
  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.text,
  },
  transactionDesc: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  transactionRight: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
  },
  transactionDate: {
    fontFamily: "Cairo_400Regular",
    fontSize: 11,
    color: Colors.textSecondary,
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
    paddingHorizontal: 40,
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    marginTop: 8,
  },
  emptyButtonText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.white,
  },
});
