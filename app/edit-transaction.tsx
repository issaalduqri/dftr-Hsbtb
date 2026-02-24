import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { updateTransaction } from "@/lib/storage";

export default function EditTransactionScreen() {
  const {
    transactionId,
    contactName,
    initialType,
    initialAmount,
    initialDescription,
    initialDate,
  } = useLocalSearchParams<{
    transactionId: string;
    contactName: string;
    initialType: string;
    initialAmount: string;
    initialDescription: string;
    initialDate: string;
  }>();

  const [type, setType] = useState<"debit" | "credit">(
    (initialType as "debit" | "credit") || "debit"
  );
  const [amount, setAmount] = useState(initialAmount || "");
  const [description, setDescription] = useState(initialDescription || "");
  const [date, setDate] = useState(initialDate || new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const numAmount = parseFloat(amount);
    if (!transactionId || isNaN(numAmount) || numAmount <= 0) return;

    setSaving(true);
    try {
      await updateTransaction(transactionId, {
        type,
        amount: numAmount,
        description: description.trim(),
        date,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error) {
      console.error("Update error:", error);
    } finally {
      setSaving(false);
    }
  };

  const isValid = !isNaN(parseFloat(amount)) && parseFloat(amount) > 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.content}>
        <Text style={styles.title}>تعديل المعاملة</Text>
        <Text style={styles.subtitle}>{contactName}</Text>

        <View style={styles.typeRow}>
          <Pressable
            style={[
              styles.typeButton,
              type === "credit" && styles.typeButtonActiveCredit,
            ]}
            onPress={() => {
              setType("credit");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={type === "credit" ? Colors.white : Colors.danger}
            />
            <Text
              style={[
                styles.typeButtonText,
                type === "credit" && styles.typeButtonTextActive,
              ]}
            >
              دائن (عليه)
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.typeButton,
              type === "debit" && styles.typeButtonActiveDebit,
            ]}
            onPress={() => {
              setType("debit");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="arrow-down"
              size={20}
              color={type === "debit" ? Colors.white : Colors.success}
            />
            <Text
              style={[
                styles.typeButtonText,
                type === "debit" && styles.typeButtonTextActive,
              ]}
            >
              مدين (له)
            </Text>
          </Pressable>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>المبلغ *</Text>
          <TextInput
            style={[styles.input, styles.amountInput]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={Colors.textLight}
            keyboardType="decimal-pad"
            textAlign="center"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>الوصف</Text>
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholder="اختياري - مثال: ايجار، قرض..."
            placeholderTextColor={Colors.textLight}
            textAlign="right"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>التاريخ</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Colors.textLight}
            textAlign="center"
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            type === "debit"
              ? { backgroundColor: Colors.success }
              : { backgroundColor: Colors.danger },
            !isValid && styles.saveButtonDisabled,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleSave}
          disabled={!isValid || saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    color: Colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.primary,
    textAlign: "center",
    marginBottom: 20,
  },
  typeRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  typeButtonActiveDebit: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  typeButtonActiveCredit: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  typeButtonText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.text,
  },
  typeButtonTextActive: {
    color: Colors.white,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "right",
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  amountInput: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
    paddingVertical: 16,
  },
  saveButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonDisabled: {
    backgroundColor: Colors.textLight,
  },
  saveButtonText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: Colors.white,
  },
});
