import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, router } from "expo-router";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import {
  getContacts,
  getTransactions,
  getContactBalance,
  deleteContact,
  Contact,
} from "@/lib/storage";

interface ContactWithBalance extends Contact {
  balance: number;
  transactionCount: number;
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const [contacts, setContacts] = useState<ContactWithBalance[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const allContacts = await getContacts();
    const allTransactions = await getTransactions();

    const withBalance = allContacts.map((c) => {
      const trans = allTransactions.filter((t) => t.contactId === c.id);
      return {
        ...c,
        balance: getContactBalance(trans),
        transactionCount: trans.length,
      };
    });
    withBalance.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setContacts(withBalance);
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

  const handleDelete = (contact: ContactWithBalance) => {
    if (Platform.OS === "web") {
      if (confirm(`هل تريد حذف "${contact.name}" وجميع معاملاته؟`)) {
        deleteContact(contact.id).then(loadData);
      }
      return;
    }
    Alert.alert("حذف جهة اتصال", `هل تريد حذف "${contact.name}" وجميع معاملاته؟`, [
      { text: "الغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          await deleteContact(contact.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          loadData();
        },
      },
    ]);
  };

  const formatAmount = (amount: number) => {
    return Math.abs(amount).toLocaleString("ar-SA", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const renderContact = ({ item }: { item: ContactWithBalance }) => (
    <Pressable
      style={({ pressed }) => [styles.contactCard, pressed && { opacity: 0.7 }]}
      onPress={() =>
        router.push({
          pathname: "/contact/[id]",
          params: { id: item.id },
        })
      }
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.contactAvatar}>
        <Text style={styles.contactAvatarText}>{item.name.charAt(0)}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactMeta}>
          {item.transactionCount} معاملة
          {item.phone ? ` - ${item.phone}` : ""}
        </Text>
      </View>
      <View style={styles.contactRight}>
        <Text
          style={[
            styles.contactBalance,
            { color: item.balance >= 0 ? Colors.success : Colors.danger },
          ]}
        >
          {item.balance >= 0 ? "+" : "-"} {formatAmount(item.balance)}
        </Text>
        <Text style={styles.contactStatus}>
          {item.balance > 0 ? "له عليك" : item.balance < 0 ? "لك عنده" : "متساوي"}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 16 + webTopInset },
        ]}
      >
        <Pressable
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          onPress={() => router.push("/add-contact")}
        >
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>الحسابات</Text>
      </View>

      <FlatList
        data={contacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        scrollEnabled={!!contacts.length}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>لا توجد حسابات</Text>
            <Text style={styles.emptyText}>
              اضف جهات اتصال لتتبع حساباتك المالية
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => router.push("/add-contact")}
            >
              <Ionicons name="add" size={20} color={Colors.white} />
              <Text style={styles.addButtonText}>اضافة جهة اتصال</Text>
            </Pressable>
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
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 24,
    color: Colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  contactAvatarText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
    color: Colors.primary,
  },
  contactInfo: {
    flex: 1,
    marginLeft: 14,
  },
  contactName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    color: Colors.text,
  },
  contactMeta: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  contactRight: {
    alignItems: "flex-end",
  },
  contactBalance: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
  },
  contactStatus: {
    fontFamily: "Cairo_400Regular",
    fontSize: 11,
    color: Colors.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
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
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    marginTop: 8,
  },
  addButtonText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.white,
  },
});
