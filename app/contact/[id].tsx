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

export default function ContactDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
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

  if (!contact) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={styles.emptyTitle}>جاري التحميل...</Text>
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
    <View style={styles.transactionCard}>
      <View style={styles.transactionMain}>
        <View
          style={[
            styles.transactionIcon,
            {
              backgroundColor:
                item.type === "debit" ? Colors.successLight : Colors.dangerLight,
            },
          ]}
        >
          <Ionicons
            name={item.type === "debit" ? "arrow-down" : "arrow-up"}
            size={18}
            color={item.type === "debit" ? Colors.success : Colors.danger}
          />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionType}>
            {item.type === "debit" ? "مدين (له)" : "دائن (عليه)"}
          </Text>
          {!!item.description && (
            <Text style={styles.transactionDesc}>{item.description}</Text>
          )}
        </View>
        <View style={styles.transactionRight}>
          <Text
            style={[
              styles.transactionAmount,
              {
                color: item.type === "debit" ? Colors.success : Colors.danger,
              },
            ]}
          >
            {item.type === "debit" ? "+" : "-"} {formatAmount(item.amount)}
          </Text>
          <Text style={styles.transactionDate}>
            {new Date(item.date).toLocaleDateString("ar-SA")}
          </Text>
        </View>
      </View>
      <View style={styles.transactionActions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.editBtn,
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => handleEditTransaction(item)}
        >
          <Ionicons name="create-outline" size={16} color={Colors.primary} />
          <Text style={[styles.actionBtnText, { color: Colors.primary }]}>
            تعديل
          </Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.deleteBtn,
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => handleDeleteTransaction(item)}
        >
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
          <Text style={[styles.actionBtnText, { color: Colors.danger }]}>
            حذف
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 + webTopInset }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/edit-contact",
                params: { id: contact.id, name: contact.name, phone: contact.phone || "", notes: contact.notes || "" },
              })
            }
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="create-outline" size={24} color={Colors.primary} />
          </Pressable>
          <Pressable
            onPress={handleDeleteContact}
            style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="trash-outline" size={24} color={Colors.danger} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        scrollEnabled={!!transactions.length}
        ListHeaderComponent={
          <View>
            <View style={styles.profileSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {contact.name.charAt(0)}
                </Text>
              </View>
              <Text style={styles.contactName}>{contact.name}</Text>
              {!!contact.phone && (
                <Text style={styles.contactPhone}>{contact.phone}</Text>
              )}
              {!!contact.notes && (
                <Text style={styles.contactNotes}>{contact.notes}</Text>
              )}
            </View>

            <View style={styles.balanceCard}>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceLabel}>مدين</Text>
                <Text style={[styles.balanceValue, { color: Colors.success }]}>
                  {formatAmount(totalDebit)}
                </Text>
              </View>
              <View style={styles.balanceDivider} />
              <View style={styles.balanceItem}>
                <Text style={styles.balanceLabel}>دائن</Text>
                <Text style={[styles.balanceValue, { color: Colors.danger }]}>
                  {formatAmount(totalCredit)}
                </Text>
              </View>
              <View style={styles.balanceDivider} />
              <View style={styles.balanceItem}>
                <Text style={styles.balanceLabel}>الرصيد</Text>
                <Text
                  style={[
                    styles.balanceValue,
                    { color: balance >= 0 ? Colors.success : Colors.danger },
                  ]}
                >
                  {balance >= 0 ? "+" : "-"} {formatAmount(balance)}
                </Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Pressable
                style={({ pressed }) => [
                  styles.addTransBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/add-transaction",
                    params: { contactId: id, contactName: contact.name },
                  })
                }
              >
                <Ionicons name="add" size={18} color={Colors.white} />
                <Text style={styles.addTransText}>اضافة</Text>
              </Pressable>
              <Text style={styles.sectionTitle}>المعاملات</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="receipt-outline"
              size={48}
              color={Colors.textLight}
            />
            <Text style={styles.emptyTitle}>لا توجد معاملات</Text>
            <Text style={styles.emptyText}>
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
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: Colors.background,
  },
  headerActions: {
    flexDirection: "row",
    gap: 16,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  profileSection: {
    alignItems: "center",
    paddingVertical: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
    color: Colors.white,
  },
  contactName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    color: Colors.text,
  },
  contactPhone: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  contactNotes: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textLight,
    marginTop: 4,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  balanceCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  balanceItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  balanceLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  balanceValue: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
  },
  balanceDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: Colors.text,
  },
  addTransBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 4,
  },
  addTransText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.white,
  },
  transactionCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
  },
  transactionMain: {
    flexDirection: "row",
    alignItems: "center",
  },
  transactionActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtn: {
    backgroundColor: Colors.primaryLight,
  },
  deleteBtn: {
    backgroundColor: Colors.dangerLight,
  },
  actionBtnText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 12,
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
  transactionType: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.text,
  },
  transactionDesc: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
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
    fontSize: 18,
    color: Colors.text,
  },
  emptyText: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
