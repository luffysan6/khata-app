import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloatingAddButton, ScreenHeader, UndoBanner, useAppTheme } from '@/core';
import { useRecurringController } from '../hooks/useRecurringController';
import { DueRemindersSection } from './components/DueRemindersSection';
import { RecurringRuleRow } from './components/RecurringRuleRow';
import { RecurringRuleFormSheet } from './sheets/RecurringRuleFormSheet';

export function RecurringScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const ctrl = useRecurringController();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader title="Recurring" onBack={() => router.back()} />

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
          backgroundColor: theme.colors.bg.subtle,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
          Auto-post logs when Ledger opens. Remind-only items wait here until recorded or skipped.
        </Text>
      </View>

      {ctrl.errorMessage ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.money.danger,
          }}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {ctrl.errorMessage}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={ctrl.rules}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecurringRuleRow item={item} onPress={ctrl.openEdit} />
        )}
        ListHeaderComponent={
          <DueRemindersSection
            dueReminders={ctrl.dueReminders}
            onRecord={ctrl.handleRecordDue}
            onSkip={ctrl.handleSkipDue}
          />
        }
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No recurring rules yet
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              Add rent, salary, SIPs, or subscriptions to log them automatically or with a reminder.
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={ctrl.openCreate} accessibilityLabel="Add recurring rule" />

      <RecurringRuleFormSheet
        visible={ctrl.sheetVisible}
        form={ctrl.form}
        accounts={ctrl.accounts}
        categories={ctrl.categories}
        pickerKind={ctrl.pickerKind}
        datePickerVisible={ctrl.datePickerVisible}
        saving={ctrl.saving}
        formError={ctrl.formError}
        onChangeForm={ctrl.setForm}
        onChangeType={ctrl.setFormType}
        onChangePickerKind={ctrl.setPickerKind}
        onChangeDatePickerVisible={ctrl.setDatePickerVisible}
        onSave={ctrl.handleSave}
        onDelete={ctrl.handleDelete}
        onClose={() => ctrl.setSheetVisible(false)}
      />

      <UndoBanner bottomOffset={88} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
});
