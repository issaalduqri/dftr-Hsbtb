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
  useWindowDimensions,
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
import { fs, scale, getHorizontalPadding, getCardPadding } from "@/lib/responsive";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
  const isTablet = width >= 768;
  const hPad = getHorizontalPadding();
  const cPad = getCardPadding();
  const iconBoxSize = scale(44);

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
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.headerTitle, { fontSize: fs(28), marginBottom: scale(24) }]}>الاعدادات</Text>

        <Text style={[styles.sectionTitle, { fontSize: fs(16), marginBottom: scale(12) }]}>النسخ الاحتياطي</Text>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            { padding: cPad, borderRadius: scale(14), marginBottom: scale(10) },
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleExport}
          disabled={exporting}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.primaryLight, width: iconBoxSize, height: iconBoxSize, borderRadius: scale(12) }]}
          >
            {exporting ? (
              <ActivityIndicator color={Colors.primary} size="small" />
            ) : (
              <Ionicons name="cloud-upload" size={scale(22)} color={Colors.primary} />
            )}
          </View>
          <View style={[styles.settingInfo, { marginLeft: scale(14) }]}>
            <Text style={[styles.settingTitle, { fontSize: fs(15) }]}>تصدير النسخة الاحتياطية</Text>
            <Text style={[styles.settingDesc, { fontSize: fs(12) }]}>
              حفظ البيانات كملف JSON لمشاركتها او الاحتفاظ بها
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={scale(20)} color={Colors.textLight} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            { padding: cPad, borderRadius: scale(14), marginBottom: scale(10) },
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleImport}
          disabled={importing}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.accentLight, width: iconBoxSize, height: iconBoxSize, borderRadius: scale(12) }]}
          >
            {importing ? (
              <ActivityIndicator color={Colors.accent} size="small" />
            ) : (
              <Ionicons name="cloud-download" size={scale(22)} color={Colors.accent} />
            )}
          </View>
          <View style={[styles.settingInfo, { marginLeft: scale(14) }]}>
            <Text style={[styles.settingTitle, { fontSize: fs(15) }]}>استيراد نسخة احتياطية</Text>
            <Text style={[styles.settingDesc, { fontSize: fs(12) }]}>
              استعادة البيانات من ملف JSON محفوظ مسبقا
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={scale(20)} color={Colors.textLight} />
        </Pressable>

        <Text style={[styles.sectionTitle, { fontSize: fs(16), marginBottom: scale(12), marginTop: scale(24) }]}>البيانات</Text>

        <Pressable
          style={({ pressed }) => [
            styles.settingCard,
            { padding: cPad, borderRadius: scale(14), marginBottom: scale(10) },
            pressed && { opacity: 0.7 },
          ]}
          onPress={handleClearData}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: Colors.dangerLight, width: iconBoxSize, height: iconBoxSize, borderRadius: scale(12) }]}
          >
            <Ionicons name="trash" size={scale(22)} color={Colors.danger} />
          </View>
          <View style={[styles.settingInfo, { marginLeft: scale(14) }]}>
            <Text style={[styles.settingTitle, { color: Colors.danger, fontSize: fs(15) }]}>
              حذف جميع البيانات
            </Text>
            <Text style={[styles.settingDesc, { fontSize: fs(12) }]}>
              مسح جميع الحسابات والمعاملات نهائيا
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={scale(20)} color={Colors.textLight} />
        </Pressable>

        <View style={[styles.aboutSection, { paddingVertical: scale(40) }]}>
          <View style={[styles.aboutIcon, { width: scale(64), height: scale(64), borderRadius: scale(16), marginBottom: scale(8) }]}>
            <Ionicons name="book" size={scale(32)} color={Colors.primary} />
          </View>
          <Text style={[styles.aboutTitle, { fontSize: fs(20) }]}>دفتر الحسابات</Text>
          <Text style={[styles.aboutVersion, { fontSize: fs(13) }]}>الاصدار 1.0.0</Text>
          <Text style={[styles.aboutDesc, { fontSize: fs(14) }]}>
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
  scrollContent: {},
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
    textAlign: "right",
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.textSecondary,
    textAlign: "right",
  },
  settingCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
  },
  settingIcon: {
    justifyContent: "center",
    alignItems: "center",
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontFamily: "Cairo_600SemiBold",
    color: Colors.text,
  },
  settingDesc: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  aboutSection: {
    alignItems: "center",
    gap: 6,
  },
  aboutIcon: {
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  aboutTitle: {
    fontFamily: "Cairo_700Bold",
    color: Colors.text,
  },
  aboutVersion: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textLight,
  },
  aboutDesc: {
    fontFamily: "Cairo_400Regular",
    color: Colors.textSecondary,
  },
});
