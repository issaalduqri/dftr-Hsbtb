import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Pressable,
  Alert,
  Platform,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import {
  getContacts,
  getContactTransactions,
  getContactBalance,
  deleteTransaction,
  deleteContact,
  Contact,
  Transaction,
} from "@/lib/storage";
import { fs, scale, getHorizontalPadding, getCardPadding } from "@/lib/responsive";

export default function ContactDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [contact, setContact] = useState<Contact | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    const contacts = await getContacts();
    const found = contacts.find((c) => c.id === id);
    setContact(found || null);
    const trans = await getContactTransactions(id);
    setTransactions(trans);
  }, [id]);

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

  const handleDeleteTransaction = (t: Transaction) => {
    const doDelete = async () => {
      await deleteTransaction(t.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadData();
    };

    if (Platform.OS === "web") {
      if (confirm("هل تريد حذف هذه المعاملة؟")) doDelete();
    } else {
      Alert.alert("حذف المعاملة", "هل تريد حذف هذه المعاملة؟", [
        { text: "الغاء", style: "cancel" },
        { text: "حذف", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const handleDeleteContact = () => {
    const doDelete = async () => {
      await deleteContact(id!);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      router.back();
    };

    if (Platform.OS === "web") {
      if (confirm("هل تريد حذف هذا الحساب وجميع معاملاته؟")) doDelete();
    } else {
      Alert.alert("حذف الحساب", "هل تريد حذف هذا الحساب وجميع معاملاته؟", [
        { text: "الغاء", style: "cancel" },
        { text: "حذف", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const formatAmount = (amount: number) => {
    return Math.abs(amount).toLocaleString("ar-SA", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

  const balance = getContactBalance(transactions);
  const totalDebit = transactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalCredit = transactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + t.amount, 0);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();
  const cPad = getCardPadding();
  const avatarSize = scale(72);
  const iconSize = scale(40);

  if (!contact) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={[styles.emptyTitle, { fontSize: fs(18) }]}>جاري التحميل...</Text>
      </View>
    );
  }

  const handleEditTransaction = (item: Transaction) => {
    router.push({
      pathname: "/edit-transaction",
      params: {
        transactionId: item.id,
        contactName: contact?.name || "",
        initialType: item.type,
        initialAmount: String(item.amount),
        initialDescription: item.description || "",
        initialDate: item.date,
      },
    });
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={[styles.transactionCard, { padding: cPad, borderRadius: scale(14), marginBottom: scale(8) }]}>
      <View style={styles.transactionMain}>
        <View
          style={[
            styles.transactionIcon,
            {
              backgroundColor:
                item.type === "debit" ? Colors.successLight : Colors.dangerLight,
              width: iconSize,
              height: iconSize,
              borderRadius: scale(12),
            },
          ]}
        >
          <Ionicons
            name={item.type === "debit" ? "arrow-down" : "arrow-up"}
            size={scale(18)}
            color={item.type === "debit" ? Colors.success : Colors.danger}
          />
        </View>
        <View style={[styles.transactionInfo, { marginLeft: scale(12) }]}>
          <Text style={[styles.transactionType, { fontSize: fs(14) }]}>
            {item.type === "debit" ? "مدين (له)" : "دائن (عليه)"}
          </Text>
          {!!item.description && (
            <Text style={[styles.transactionDesc, { fontSize: fs(12) }]}>{item.description}</Text>
          )}
        </View>
        <View style={styles.transactionRight}>
          <Text
            style={[
              styles.transactionAmount,
              {
                color: item.type === "debit" ? Colors.success : Colors.danger,
                fontSize: fs(15),
              },
            ]}
          >
            {item.type === "debit" ? "+" : "-"} {formatAmount(item.amount)}
          </Text>
          <Text style={[styles.transactionDate, { fontSize: fs(11) }]}>
            {new Date(item.date).toLocaleDateString("ar-SA")}
          </Text>
        </View>
      </View>
      <View style={[styles.transactionActions, { marginTop: scale(10), paddingTop: scale(10) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.editBtn,
            { paddingHorizontal: scale(12), paddingVertical: scale(6), borderRadius: scale(8) },
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => handleEditTransaction(item)}
        >
          <Ionicons name="create-outline" size={scale(16)} color={Colors.primary} />
          <Text style={[styles.actionBtnText, { color: Colors.primary, fontSize: fs(12) }]}>
            تعديل
          </Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.deleteBtn,
            { paddingHorizontal: scale(12), paddingVertical: scale(6), borderRadius: scale(8) },
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => handleDeleteTransaction(item)}
        >
          <Ionicons name="trash-outline" size={scale(16)} color={Colors.danger} />
          <Text style={[styles.actionBtnText, { color: Colors.danger, fontSize: fs(12) }]}>
            حذف
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, {
        paddingTop: insets.top + scale(12) + webTopInset,
        paddingHorizontal: hPad,
        paddingBottom: scale(12),
        ...(isTablet ? { maxWidth: 600, alignSelf: "center", width: "100%" } : {}),
      }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="arrow-back" size={scale(24)} color={Colors.text} />
        </Pressable>
        <View style={[styles.headerActions, { gap: scale(16) }]}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/edit-contact",
                params: { id: contact.id, name: contact.name, phone: contact.phone || "", notes: contact.notes || "" },
              })
            }
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="create-outline" size={scale(24)} color={Colors.primary} />
          </Pressable>
          <Pressable
            onPress={handleDeleteContact}
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="trash-outline" size={scale(24)} color={Colors.danger} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom: insets.bottom + scale(100),
            paddingHorizontal: hPad,
            ...(isTablet ? { maxWidth: 600, alignSelf: "center", width: "100%" } : {}),
          },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        scrollEnabled={!!transactions.length}
        ListHeaderComponent={
          <View>
            <View style={[styles.profileSection, { paddingVertical: scale(16) }]}>
              <View style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, marginBottom: scale(12) }]}>
                <Text style={[styles.avatarText, { fontSize: fs(28) }]}>
                  {contact.name.charAt(0)}
                </Text>
              </View>
              <Text style={[styles.contactName, { fontSize: fs(22) }]}>{contact.name}</Text>
              {!!contact.phone && (
                <Text style={[styles.contactPhone, { fontSize: fs(14) }]}>{contact.phone}</Text>
              )}
              {!!contact.notes && (
                <Text style={[styles.contactNotes, { fontSize: fs(13), paddingHorizontal: scale(40) }]}>{contact.notes}</Text>
              )}
            </View>

            <View style={[styles.balanceCard, { borderRadius: scale(16), padding: cPad, marginBottom: scale(20) }]}>
              <View style={styles.balanceItem}>
                <Text style={[styles.balanceLabel, { fontSize: fs(12) }]}>مدين</Text>
                <Text style={[styles.balanceValue, { color: Colors.success, fontSize: fs(16) }]}>
                  {formatAmount(totalDebit)}
                </Text>
              </View>
              <View style={styles.balanceDivider} />
              <View style={styles.balanceItem}>
                <Text style={[styles.balanceLabel, { fontSize: fs(12) }]}>دائن</Text>
                <Text style={[styles.balanceValue, { color: Colors.danger, fontSize: fs(16) }]}>
                  {formatAmount(totalCredit)}
                </Text>
              </View>
              <View style={styles.balanceDivider} />
              <View style={styles.balanceItem}>
                <Text style={[styles.balanceLabel, { fontSize: fs(12) }]}>الرصيد</Text>
                <Text
                  style={[
                    styles.balanceValue,
                    { color: balance >= 0 ? Colors.success : Colors.danger, fontSize: fs(16) },
                  ]}
                >
                  {balance >= 0 ? "+" : "-"} {formatAmount(balance)}
                </Text>
              </View>
            </View>

            <View style={[styles.sectionHeader, { marginBottom: scale(12) }]}>
              <Pressable
                style={({ pressed }) => [
                  styles.addTransBtn,
                  { borderRadius: scale(10), paddingHorizontal: scale(14), paddingVertical: scale(8) },
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/add-transaction",
                    params: { contactId: id, contactName: contact.name },
                  })
                }
              >
                <Ionicons name="add" size={scale(18)} color={Colors.white} />
                <Text style={[styles.addTransText, { fontSize: fs(13) }]}>اضافة</Text>
              </Pressable>
              <Text style={[styles.sectionTitle, { fontSize: fs(18) }]}>المعاملات</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyState, { paddingVertical: scale(60) }]}>
            <Ionicons
              name="receipt-outline"
              size={scale(48)}
              color={Colors.textLight}
            />
            <Text style={[styles.emptyTitle, { fontSize: fs(18) }]}>لا توجد معاملات</Text>
            <Text style={[styles.emptyText, { fontSize: fs(14) }]}>
              اضف معاملة جديدة لهذا الحساب
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  headerActions: {
    flexDirection: "row",
  },
  listContent: {},
  profileSection: {
    alignItems: "center",
  },
  avatar: {
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontFamily: "Cairo_700Bold",
    color: Colors.white,
  },
  contactName: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
  },
  contactPhone: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
    marginTop: 4,
  },
  contactNotes: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textLight,
    marginTop: 4,
    textAlign: "center",
  },
  balanceCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
  },
  balanceItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  balanceLabel: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
  balanceValue: {
    fontFamily: "Cairo_700Bold",
  },
  balanceDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
  },
  addTransBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    gap: 4,
  },
  addTransText: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.white,
  },
  transactionCard: {
    backgroundColor: Colors.card,
  },
  transactionMain: {
    flexDirection: "row",
    alignItems: "center",
  },
  transactionActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  editBtn: {
    backgroundColor: Colors.primaryLight,
  },
  deleteBtn: {
    backgroundColor: Colors.dangerLight,
  },
  actionBtnText: {
    fontFamily: "Cairo_600SemiBold",
  },
  transactionIcon: {
    justifyContent: "center",
    alignItems: "center",
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.text,
  },
  transactionDesc: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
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
});
