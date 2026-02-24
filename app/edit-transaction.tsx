import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { updateTransaction } from "@/lib/storage";
import { fs, scale, getHorizontalPadding } from "@/lib/responsive";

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

  const { width } = useWindowDimensions();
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
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            padding: scale(24),
            ...(isTablet ? { alignSelf: "center", maxWidth: 500, width: "100%" } : {}),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { fontSize: fs(22) }]}>تعديل المعاملة</Text>
        <Text style={[styles.subtitle, { fontSize: fs(15), marginBottom: scale(20) }]}>{contactName}</Text>

        <View style={[styles.typeRow, { gap: scale(12), marginBottom: scale(20) }]}>
          <Pressable
            style={[
              styles.typeButton,
              { paddingVertical: scale(14), borderRadius: scale(12) },
              type === "credit" && styles.typeButtonActiveCredit,
            ]}
            onPress={() => {
              setType("credit");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="arrow-up"
              size={scale(20)}
              color={type === "credit" ? Colors.white : Colors.danger}
            />
            <Text
              style={[
                styles.typeButtonText,
                { fontSize: fs(14) },
                type === "credit" && styles.typeButtonTextActive,
              ]}
            >
              دائن (عليه)
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.typeButton,
              { paddingVertical: scale(14), borderRadius: scale(12) },
              type === "debit" && styles.typeButtonActiveDebit,
            ]}
            onPress={() => {
              setType("debit");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="arrow-down"
              size={scale(20)}
              color={type === "debit" ? Colors.white : Colors.success}
            />
            <Text
              style={[
                styles.typeButtonText,
                { fontSize: fs(14) },
                type === "debit" && styles.typeButtonTextActive,
              ]}
            >
              مدين (له)
            </Text>
          </Pressable>
        </View>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>المبلغ *</Text>
          <TextInput
            style={[styles.input, styles.amountInput, { borderRadius: scale(12), padding: scale(14), fontSize: fs(28), paddingVertical: scale(16) }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={Colors.textLight}
            keyboardType="decimal-pad"
            textAlign="center"
          />
        </View>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>الوصف</Text>
          <TextInput
            style={[styles.input, { borderRadius: scale(12), padding: scale(14), fontSize: fs(15) }]}
            value={description}
            onChangeText={setDescription}
            placeholder="اختياري - مثال: ايجار، قرض..."
            placeholderTextColor={Colors.textLight}
            textAlign="right"
          />
        </View>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>التاريخ</Text>
          <TextInput
            style={[styles.input, { borderRadius: scale(12), padding: scale(14), fontSize: fs(15) }]}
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
            { borderRadius: scale(12), padding: scale(16) },
            type === "debit"
              ? { backgroundColor: Colors.success }
              : { backgroundColor: Colors.danger },
            !isValid && styles.saveButtonDisabled,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleSave}
          disabled={!isValid || saving}
        >
          <Text style={[styles.saveButtonText, { fontSize: fs(16) }]}>
            {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.primary,
    textAlign: "center",
  },
  typeRow: {
    flexDirection: "row",
  },
  typeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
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
    color: Colors.text,
  },
  typeButtonTextActive: {
    color: Colors.white,
  },
  inputGroup: {},
  label: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.textSecondary,
    textAlign: "right",
  },
  input: {
    backgroundColor: Colors.card,
    fontFamily: "Cairo_400Regular",
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  amountInput: {
    fontFamily: "Cairo_700Bold",
  },
  saveButton: {
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonDisabled: {
    backgroundColor: Colors.textLight,
  },
  saveButtonText: {
    fontFamily: "Cairo_700Bold",
    color: Colors.white,
  },
});
