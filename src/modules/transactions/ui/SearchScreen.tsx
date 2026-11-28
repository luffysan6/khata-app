import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ImageViewerModal,
  PickerSheet,
  ScreenHeader,
  formatDayHeader,
  formatMoney,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import { DATE_PRESET_LABELS, useSearchController } from '../hooks/useSearchController';
import { TransactionListRow } from './components/TransactionListRow';
import { SearchFacetsSheet } from './sheets/SearchFacetsSheet';

export function SearchScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
  const ctrl = useSearchController();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader
        title="Search"
        onBack={() => ctrl.router.back()}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => ctrl.setFacetsOpen(true)}
            style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Filters
            </Text>
          </Pressable>
        }
      />

      <View
        style={[
          styles.searchBarWrap,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <View
          style={[
            styles.inputBox,
            {
              minHeight: theme.touch.minTarget,
              paddingLeft: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.subtle,
            },
          ]}
        >
          <MaterialIcons name="search" size={20} color={theme.colors.ink.muted} />
          <TextInput
            value={ctrl.query}
            onChangeText={ctrl.setQuery}
            autoFocus
            placeholder="Notes, categories, accounts"
            placeholderTextColor={theme.colors.ink.muted}
            returnKeyType="search"
            style={[
              theme.typography.body,
              styles.input,
              { color: theme.colors.ink.primary, marginLeft: theme.spacing.sm },
            ]}
          />
          {ctrl.query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => ctrl.setQuery('')}
              style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
            >
              <MaterialIcons name="close" size={18} color={theme.colors.ink.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.chipStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            gap: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        {[
          {
            key: 'date' as const,
            label: DATE_PRESET_LABELS[ctrl.datePreset],
            active: ctrl.datePreset !== 'all',
          },
          {
            key: 'tag' as const,
            label: ctrl.selectedTagName ? `#${ctrl.selectedTagName}` : 'All tags',
            active: Boolean(ctrl.tagId),
          },
        ].map((chip) => (
          <Pressable
            key={chip.key}
            accessibilityRole="button"
            hitSlop={{ top: 4, bottom: 4 }}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => ctrl.setPickerMode(chip.key)}
            style={[
              styles.chip,
              {
                minHeight: 40,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.compact,
                borderWidth: chip.active ? 1.5 : theme.touch.hairline,
                borderColor: chip.active
                  ? theme.colors.border.strong
                  : theme.colors.border.hairline,
                backgroundColor: chip.active ? theme.colors.bg.surface : theme.colors.bg.subtle,
              },
            ]}
          >
            <Text
              style={[
                chip.active ? theme.typography.metaMedium : theme.typography.meta,
                { color: chip.active ? theme.colors.ink.primary : theme.colors.ink.secondary },
              ]}
            >
              {chip.label}
            </Text>
          </Pressable>
        ))}

        {ctrl.hasFilters ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={{ top: 4, bottom: 4 }}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={ctrl.clearFilters}
            style={[styles.barBtn, { minHeight: 40, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.metaMedium, { color: theme.colors.accentInk }]}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View
        style={[
          styles.summaryRow,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {ctrl.result.totalCount === 1 ? '1 match' : `${ctrl.result.totalCount} matches`}
        </Text>
        <Text
          style={[
            theme.typography.meta,
            theme.typography.amountTabular,
            { color: theme.colors.ink.secondary },
          ]}
        >
          {`In ${formatMoney(ctrl.result.incomeMinor)} · Out ${formatMoney(ctrl.result.expenseMinor)}`}
        </Text>
      </View>

      {ctrl.errorMessage ? (
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.money.danger, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
          ]}
        >
          {ctrl.errorMessage}
        </Text>
      ) : null}

      <View style={styles.listWrap}>
        <FlashList
          data={ctrl.result.items}
          keyExtractor={(item) => item.id}
          onEndReached={ctrl.handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <TransactionListRow
              item={item}
              tagNames={ctrl.tagNamesByTx.get(item.id)}
              splitSummary={ctrl.splitSummariesByTx.get(item.id)}
              showDate
              dateLabel={formatDayHeader(item.occurredAt)}
              onPress={(id) => ctrl.router.push(`/transaction/${id}`)}
              onPreviewImage={ctrl.setPreviewUri}
            />
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={{ padding: theme.spacing.xxl, alignItems: 'center' }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No matching entries
              </Text>
            </View>
          }
        />
      </View>

      <SearchFacetsSheet
        visible={ctrl.facetsOpen}
        typeFilter={ctrl.typeFilter}
        minRupees={ctrl.minRupees}
        maxRupees={ctrl.maxRupees}
        selectedAccountName={ctrl.selectedAccountName}
        selectedCategoryName={ctrl.selectedCategoryName}
        source={ctrl.source}
        excludeReimbursable={ctrl.excludeReimbursable}
        hasAttachmentOnly={ctrl.hasAttachmentOnly}
        needsReviewOnly={ctrl.needsReviewOnly}
        onChangeType={ctrl.setTypeFilter}
        onChangeMin={ctrl.setMinRupees}
        onChangeMax={ctrl.setMaxRupees}
        onPickFacet={ctrl.setPickerMode}
        onToggleReimbursable={ctrl.setExcludeReimbursable}
        onToggleAttachment={ctrl.setHasAttachmentOnly}
        onToggleNeedsReview={ctrl.setNeedsReviewOnly}
        onClose={() => ctrl.setFacetsOpen(false)}
      />

      <PickerSheet
        visible={ctrl.pickerMode !== null}
        title={
          ctrl.pickerMode === 'date'
            ? 'Date range'
            : ctrl.pickerMode === 'account'
              ? 'Account'
              : ctrl.pickerMode === 'category'
                ? 'Category'
                : ctrl.pickerMode === 'tag'
                  ? 'Tag'
                  : 'Source'
        }
        options={ctrl.pickerOptions}
        selectedId={
          ctrl.pickerMode === 'date'
            ? ctrl.datePreset
            : ctrl.pickerMode === 'account'
              ? (ctrl.accountId ?? '__all__')
              : ctrl.pickerMode === 'category'
                ? (ctrl.categoryId ?? '__all__')
                : ctrl.pickerMode === 'tag'
                  ? (ctrl.tagId ?? '__all__')
                  : (ctrl.source ?? '__all__')
        }
        onSelect={ctrl.handleSelectPicker}
        onClose={() => ctrl.setPickerMode(null)}
      />

      <ImageViewerModal uri={ctrl.previewUri} onClose={() => ctrl.setPreviewUri(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  barBtn: { alignItems: 'center', justifyContent: 'center' },
  searchBarWrap: { width: '100%' },
  inputBox: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1 },
  chipStrip: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  chip: { justifyContent: 'center' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  listWrap: { flex: 1 },
});
