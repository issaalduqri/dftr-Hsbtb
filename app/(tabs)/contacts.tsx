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
  useWindowDimensions,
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
import { fs, scale, getHorizontalPadding, getCardPadding } from "@/lib/responsive";

interface ContactWithBalance extends Contact {
  balance: number;
  transactionCount: number;
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();
  const cPad = getCardPadding();
  const avatarSize = scale(48);

  const renderContact = ({ item }: { item: ContactWithBalance }) => (
    <Pressable
      style={({ pressed }) => [
        styles.contactCard,
        { padding: cPad, borderRadius: scale(14), marginBottom: scale(10) },
        pressed && { opacity: 0.7 },
      ]}
      onPress={() =>
        router.push({
          pathname: "/contact/[id]",
          params: { id: item.id },
        })
      }
      onLongPress={() => handleDelete(item)}
    >
      <View style={[styles.contactAvatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}>
        <Text style={[styles.contactAvatarText, { fontSize: fs(20) }]}>{item.name.charAt(0)}</Text>
      </View>
      <View style={[styles.contactInfo, { marginLeft: scale(14) }]}>
        <Text style={[styles.contactName, { fontSize: fs(16) }]}>{item.name}</Text>
        <Text style={[styles.contactMeta, { fontSize: fs(12) }]}>
          {item.transactionCount} معاملة
          {item.phone ? ` - ${item.phone}` : ""}
        </Text>
      </View>
      <View style={styles.contactRight}>
        <Text
          style={[
            styles.contactBalance,
            { color: item.balance >= 0 ? Colors.success : Colors.danger, fontSize: fs(16) },
          ]}
        >
          {item.balance >= 0 ? "+" : "-"} {formatAmount(item.balance)}
        </Text>
        <Text style={[styles.contactStatus, { fontSize: fs(11) }]}>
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
          {
            paddingTop: insets.top + scale(16) + webTopInset,
            paddingHorizontal: hPad,
            paddingBottom: scale(12),
            ...(isTablet ? { maxWidth: 600, alignSelf: "center", width: "100%" } : {}),
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}
          onPress={() => router.push("/add-contact")}
        >
          <Ionicons name="add-circle" size={scale(28)} color={Colors.primary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontSize: fs(24) }]}>الحسابات</Text>
      </View>

      <FlatList
        data={contacts}
        renderItem={renderContact}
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
        scrollEnabled={!!contacts.length}
        ListEmptyComponent={
          <View style={[styles.emptyState, { paddingVertical: scale(80) }]}>
            <Ionicons name="people-outline" size={scale(64)} color={Colors.textLight} />
            <Text style={[styles.emptyTitle, { fontSize: fs(20) }]}>لا توجد حسابات</Text>
            <Text style={[styles.emptyText, { fontSize: fs(14), paddingHorizontal: scale(40) }]}>
              اضف جهات اتصال لتتبع حساباتك المالية
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                { borderRadius: scale(12), paddingHorizontal: scale(20), paddingVertical: scale(12) },
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => router.push("/add-contact")}
            >
              <Ionicons name="add" size={scale(20)} color={Colors.white} />
              <Text style={[styles.addButtonText, { fontSize: fs(15) }]}>اضافة جهة اتصال</Text>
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
    backgroundColor: Colors.background,
  },
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
  },
  listContent: {},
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
    marginTop: 2,
  },
  contactRight: {
    alignItems: "flex-end",
  },
  contactBalance: {
    fontFamily: "Cairo_700Bold",
  },
  contactStatus: {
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
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    gap: 8,
    marginTop: 8,
  },
  addButtonText: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.white,
  },
});
