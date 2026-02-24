import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  Platform,
  Pressable,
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

interface ContactSummary {
  contact: Contact;
  balance: number;
  transactionCount: number;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();
  const cPad = getCardPadding();
  const avatarSize = scale(44);
  const iconSize = scale(40);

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
        <Text style={[styles.headerTitle, { fontSize: fs(28) }]}>دفتر الحسابات</Text>
        <Text style={[styles.headerSubtitle, { fontSize: fs(14), marginBottom: scale(20) }]}>ملخص الحسابات</Text>

        <View style={[styles.balanceCard, { borderRadius: scale(20), padding: scale(24), marginBottom: scale(24) }]}>
          <Text style={[styles.balanceLabel, { fontSize: fs(14) }]}>الرصيد الصافي</Text>
          <Text
            style={[
              styles.balanceAmount,
              { color: netBalance >= 0 ? Colors.success : Colors.danger, fontSize: fs(34) },
            ]}
          >
            {netBalance >= 0 ? "+" : "-"} {formatAmount(netBalance)}
          </Text>
          <View style={[styles.balanceRow, { marginTop: scale(16), paddingTop: scale(16) }]}>
            <View style={styles.balanceItem}>
              <View
                style={[styles.balanceDot, { backgroundColor: Colors.success, width: scale(8), height: scale(8), borderRadius: scale(4) }]}
              />
              <Text style={[styles.balanceItemLabel, { fontSize: fs(12) }]}>لك (مدين)</Text>
              <Text style={[styles.balanceItemAmount, { color: Colors.success, fontSize: fs(17) }]}>
                {formatAmount(totalDebit)}
              </Text>
            </View>
            <View style={styles.balanceDivider} />
            <View style={styles.balanceItem}>
              <View
                style={[styles.balanceDot, { backgroundColor: Colors.danger, width: scale(8), height: scale(8), borderRadius: scale(4) }]}
              />
              <Text style={[styles.balanceItemLabel, { fontSize: fs(12) }]}>عليك (دائن)</Text>
              <Text style={[styles.balanceItemAmount, { color: Colors.danger, fontSize: fs(17) }]}>
                {formatAmount(totalCredit)}
              </Text>
            </View>
          </View>
        </View>

        {topContacts.length > 0 && (
          <View style={[styles.section, { marginBottom: scale(24) }]}>
            <Text style={[styles.sectionTitle, { fontSize: fs(18), marginBottom: scale(12) }]}>اعلى الحسابات</Text>
            {topContacts.map((item) => (
              <Pressable
                key={item.contact.id}
                style={({ pressed }) => [
                  styles.contactCard,
                  { padding: cPad, borderRadius: scale(14), marginBottom: scale(8) },
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/contact/[id]",
                    params: { id: item.contact.id },
                  })
                }
              >
                <View style={[styles.contactAvatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}>
                  <Text style={[styles.contactAvatarText, { fontSize: fs(18) }]}>
                    {item.contact.name.charAt(0)}
                  </Text>
                </View>
                <View style={[styles.contactInfo, { marginLeft: scale(12) }]}>
                  <Text style={[styles.contactName, { fontSize: fs(15) }]}>{item.contact.name}</Text>
                  <Text style={[styles.contactMeta, { fontSize: fs(12) }]}>
                    {item.transactionCount} معاملة
                  </Text>
                </View>
                <Text
                  style={[
                    styles.contactBalance,
                    {
                      color:
                        item.balance >= 0 ? Colors.success : Colors.danger,
                      fontSize: fs(16),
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
          <View style={[styles.section, { marginBottom: scale(24) }]}>
            <Text style={[styles.sectionTitle, { fontSize: fs(18), marginBottom: scale(12) }]}>اخر المعاملات</Text>
            {recentTransactions.map((t) => (
              <View key={t.id} style={[styles.transactionCard, { padding: cPad, borderRadius: scale(14), marginBottom: scale(8) }]}>
                <View
                  style={[
                    styles.transactionIcon,
                    {
                      backgroundColor:
                        t.type === "debit"
                          ? Colors.successLight
                          : Colors.dangerLight,
                      width: iconSize,
                      height: iconSize,
                      borderRadius: scale(12),
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      t.type === "debit" ? "arrow-down" : "arrow-up"
                    }
                    size={scale(18)}
                    color={
                      t.type === "debit" ? Colors.success : Colors.danger
                    }
                  />
                </View>
                <View style={[styles.transactionInfo, { marginLeft: scale(12) }]}>
                  <Text style={[styles.transactionName, { fontSize: fs(14) }]}>{t.contactName}</Text>
                  <Text style={[styles.transactionDesc, { fontSize: fs(12) }]}>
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
                        fontSize: fs(15),
                      },
                    ]}
                  >
                    {t.type === "debit" ? "+" : "-"} {formatAmount(t.amount)}
                  </Text>
                  <Text style={[styles.transactionDate, { fontSize: fs(11) }]}>
                    {new Date(t.date).toLocaleDateString("ar-SA")}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {topContacts.length === 0 && recentTransactions.length === 0 && (
          <View style={[styles.emptyState, { paddingVertical: scale(60) }]}>
            <Ionicons name="book-outline" size={scale(64)} color={Colors.textLight} />
            <Text style={[styles.emptyTitle, { fontSize: fs(20) }]}>لا توجد بيانات</Text>
            <Text style={[styles.emptyText, { fontSize: fs(14), paddingHorizontal: scale(40) }]}>
              ابدا بإضافة جهات اتصال ومعاملات لتتبع حساباتك
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.emptyButton,
                { borderRadius: scale(12), paddingHorizontal: scale(20), paddingVertical: scale(12) },
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => router.push("/add-contact")}
            >
              <Ionicons name="add" size={scale(20)} color={Colors.white} />
              <Text style={[styles.emptyButtonText, { fontSize: fs(15) }]}>اضافة جهة اتصال</Text>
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
  scrollContent: {},
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
    textAlign: "right",
  },
  headerSubtitle: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
    textAlign: "right",
  },
  balanceCard: {
    backgroundColor: Colors.primary,
  },
  balanceLabel: {
    fontFamily: "Cairo_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
  },
  balanceAmount: {
    fontFamily: "Cairo_700Bold",
    color: Colors.white,
    textAlign: "center",
    marginVertical: 8,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  balanceItem: {
    alignItems: "center",
    gap: 4,
  },
  balanceDot: {},
  balanceItemLabel: {
    fontFamily: "Cairo_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  balanceItemAmount: {
    fontFamily: "Cairo_700Bold",
    color: Colors.white,
  },
  balanceDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  section: {},
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
    textAlign: "right",
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
  },
  contactAvatar: {
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  contactAvatarText: {
    fontFamily: "Cairo_700Bold",
    color: Colors.primary,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.text,
  },
  contactMeta: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
  contactBalance: {
    fontFamily: "Cairo_700Bold",
  },
  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
  },
  transactionIcon: {
    justifyContent: "center",
    alignItems: "center",
  },
  transactionInfo: {
    flex: 1,
  },
  transactionName: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.text,
  },
  transactionDesc: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
  transactionRight: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontFamily: "Cairo_700Bold",
  },
  transactionDate: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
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
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    gap: 8,
    marginTop: 8,
  },
  emptyButtonText: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.white,
  },
});
