import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import {
  exportData,
  importData,
  clearAllData,
  getContacts,
  getTransactions,
} from "@/lib/storage";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportData();
      const jsonString = JSON.stringify(data, null, 2);

      if (Platform.OS === "web") {
        const blob = new Blob([jsonString], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `daftar-backup-${new Date().toISOString().split("T")[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }

      const fileName = `daftar-backup-${new Date().toISOString().split("T")[0]}.json`;
      const filePath = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, jsonString);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(filePath, {
          mimeType: "application/json",
          dialogTitle: "تصدير النسخة الاحتياطية",
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Export error:", error);
      if (Platform.OS !== "web") {
        Alert.alert("خطا", "حدث خطا اثناء التصدير");
      }
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setImporting(false);
        return;
      }

      const file = result.assets[0];
      let jsonString: string;

      if (Platform.OS === "web") {
        const response = await fetch(file.uri);
        jsonString = await response.text();
      } else {
        jsonString = await FileSystem.readAsStringAsync(file.uri);
      }

      const data = JSON.parse(jsonString);

      if (!data.contacts || !data.transactions) {
        if (Platform.OS === "web") {
          alert("ملف غير صالح. يرجى اختيار ملف نسخة احتياطية صحيح.");
        } else {
          Alert.alert("خطا", "ملف غير صالح. يرجى اختيار ملف نسخة احتياطية صحيح.");
        }
        setImporting(false);
        return;
      }

      const doImport = async () => {
        await importData(data);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (Platform.OS === "web") {
          alert(
            `تم الاستيراد بنجاح!\n${data.contacts.length} جهة اتصال\n${data.transactions.length} معاملة`
          );
        } else {
          Alert.alert(
            "تم الاستيراد",
            `تم استيراد ${data.contacts.length} جهة اتصال و ${data.transactions.length} معاملة بنجاح`
          );
        }
      };

      if (Platform.OS === "web") {
        if (
          confirm(
            `سيتم استبدال جميع البيانات الحالية بالنسخة الاحتياطية.\n\nهل تريد المتابعة؟`
          )
        ) {
          await doImport();
        }
      } else {
        Alert.alert(
          "تاكيد الاستيراد",
          "سيتم استبدال جميع البيانات الحالية بالنسخة الاحتياطية. هل تريد المتابعة؟",
          [
            { text: "الغاء", style: "cancel" },
            { text: "استيراد", onPress: doImport },
          ]
        );
      }
    } catch (error) {
      console.error("Import error:", error);
      if (Platform.OS === "web") {
        alert("حدث خطا اثناء الاستيراد");
      } else {
        Alert.alert("خطا", "حدث خطا اثناء الاستيراد. تاكد من صحة الملف.");
      }
    } finally {
      setImporting(false);
    }
  };

  const handleClearData = () => {
    const doClear = async () => {
      await clearAllData();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      if (Platform.OS === "web") {
        alert("تم حذف جميع البيانات");
      } else {
        Alert.alert("تم", "تم حذف جميع البيانات");
      }
    };

    if (Platform.OS === "web") {
      if (confirm("هل انت متاكد من حذف جميع البيانات؟ لا يمكن التراجع.")) {
        doClear();
      }
    } else {
      Alert.alert(
        "حذف جميع البيانات",
        "هل انت متاكد؟ لا يمكن التراجع عن هذا الاجراء.",
        [
          { text: "الغاء", style: "cancel" },
          { text: "حذف الكل", style: "destructive", onPress: doClear },
        ]
      );
    }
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
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>الاعدادات</Text>

        <Text style={styles.sectionTitle}>النسخ الاحتياطي</Text>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleExport}
          disabled={exporting}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.primaryLight }]}
          >
            {exporting ? (
              <ActivityIndicator color={Colors.primary} size="small" />
            ) : (
              <Ionicons name="cloud-upload" size={22} color={Colors.primary} />
            )}
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>تصدير النسخة الاحتياطية</Text>
            <Text style={styles.settingDesc}>
              حفظ البيانات كملف JSON لمشاركتها او الاحتفاظ بها
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleImport}
          disabled={importing}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.accentLight }]}
          >
            {importing ? (
              <ActivityIndicator color={Colors.accent} size="small" />
            ) : (
              <Ionicons name="cloud-download" size={22} color={Colors.accent} />
            )}
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>استيراد نسخة احتياطية</Text>
            <Text style={styles.settingDesc}>
              استعادة البيانات من ملف JSON محفوظ مسبقا
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </Pressable>

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>البيانات</Text>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleClearData}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.dangerLight }]}
          >
            <Ionicons name="trash" size={22} color={Colors.danger} />
          </View>
          <View style={styles.settingInfo}>
            <Text style={[styles.settingTitle, { color: Colors.danger }]}>
              حذف جميع البيانات
            </Text>
            <Text style={styles.settingDesc}>
              مسح جميع الحسابات والمعاملات نهائيا
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </Pressable>

        <View style={styles.aboutSection}>
          <View style={styles.aboutIcon}>
            <Ionicons name="book" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.aboutTitle}>دفتر الحسابات</Text>
          <Text style={styles.aboutVersion}>الاصدار 1.0.0</Text>
          <Text style={styles.aboutDesc}>
            تطبيق لادارة حسابات الديون والمديونيات
          </Text>
        </View>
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
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "right",
    marginBottom: 12,
  },
  settingCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  settingIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  settingInfo: {
    flex: 1,
    marginLeft: 14,
  },
  settingTitle: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.text,
  },
  settingDesc: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  aboutSection: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 6,
  },
  aboutIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  aboutTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
    color: Colors.text,
  },
  aboutVersion: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textLight,
  },
  aboutDesc: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
  },
});
