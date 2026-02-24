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
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { updateContact } from "@/lib/storage";
import { fs, scale, getHorizontalPadding } from "@/lib/responsive";

export default function EditContactScreen() {
  const { id, name: initialName, phone: initialPhone, notes: initialNotes } =
    useLocalSearchParams<{
      id: string;
      name: string;
      phone: string;
      notes: string;
    }>();

  const { width } = useWindowDimensions();
  const [name, setName] = useState(initialName || "");
  const [phone, setPhone] = useState(initialPhone || "");
  const [notes, setNotes] = useState(initialNotes || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !id) return;
    setSaving(true);
    try {
      await updateContact(id, {
        name: name.trim(),
        phone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error) {
      console.error("Save error:", error);
    } finally {
      setSaving(false);
    }
  };

  const isTablet = width >= 768;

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
        <Text style={[styles.title, { fontSize: fs(22), marginBottom: scale(24) }]}>تعديل جهة الاتصال</Text>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>الاسم *</Text>
          <TextInput
            style={[styles.input, { borderRadius: scale(12), padding: scale(14), fontSize: fs(15) }]}
            value={name}
            onChangeText={setName}
            placeholder="ادخل اسم الشخص"
            placeholderTextColor={Colors.textLight}
            textAlign="right"
          />
        </View>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>رقم الهاتف</Text>
          <TextInput
            style={[styles.input, { borderRadius: scale(12), padding: scale(14), fontSize: fs(15) }]}
            value={phone}
            onChangeText={setPhone}
            placeholder="اختياري"
            placeholderTextColor={Colors.textLight}
            keyboardType="phone-pad"
            textAlign="right"
          />
        </View>

        <View style={[styles.inputGroup, { marginBottom: scale(16) }]}>
          <Text style={[styles.label, { fontSize: fs(14), marginBottom: scale(6) }]}>ملاحظات</Text>
          <TextInput
            style={[styles.input, styles.textArea, { borderRadius: scale(12), padding: scale(14), fontSize: fs(15) }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="اختياري"
            placeholderTextColor={Colors.textLight}
            multiline
            numberOfLines={3}
            textAlign="right"
            textAlignVertical="top"
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            { borderRadius: scale(12), padding: scale(16) },
            !name.trim() && styles.saveButtonDisabled,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleSave}
          disabled={!name.trim() || saving}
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
  textArea: {
    minHeight: 80,
  },
  saveButton: {
    backgroundColor: Colors.primary,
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
