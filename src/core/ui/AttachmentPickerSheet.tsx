import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetHeader } from './SheetHeader';

interface AttachmentPickerSheetProps {
  visible: boolean;
  hasExisting: boolean;
  onTakePhoto: () => void;
  onChooseGallery: () => void;
  onRemove?: () => void;
  onClose: () => void;
}

export function AttachmentPickerSheet({
  visible,
  hasExisting,
  onTakePhoto,
  onChooseGallery,
  onRemove,
  onClose,
}: AttachmentPickerSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <SheetHeader title="Receipt or photo" onClose={onClose} closeLabel="Close" />

      <View style={{ paddingBottom: theme.spacing.lg }}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => {
            onClose();
            onTakePhoto();
          }}
          style={[
            styles.row,
            {
              minHeight: 56,
              paddingHorizontal: theme.spacing.lg,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
              gap: theme.spacing.md,
            },
          ]}
        >
          <MaterialIcons name="photo-camera" size={20} color={theme.colors.ink.secondary} />
          <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
            Take photo
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => {
            onClose();
            onChooseGallery();
          }}
          style={[
            styles.row,
            {
              minHeight: 56,
              paddingHorizontal: theme.spacing.lg,
              borderBottomWidth: hasExisting && onRemove ? theme.touch.hairline : 0,
              borderBottomColor: theme.colors.border.hairline,
              gap: theme.spacing.md,
            },
          ]}
        >
          <MaterialIcons name="photo-library" size={20} color={theme.colors.ink.secondary} />
          <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
            Choose from photos
          </Text>
        </Pressable>

        {hasExisting && onRemove ? (
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              onClose();
              onRemove();
            }}
            style={[
              styles.row,
              {
                minHeight: 56,
                paddingHorizontal: theme.spacing.lg,
                gap: theme.spacing.md,
              },
            ]}
          >
            <MaterialIcons name="delete-outline" size={20} color={theme.colors.money.danger} />
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
              Remove photo
            </Text>
          </Pressable>
        ) : null}
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
