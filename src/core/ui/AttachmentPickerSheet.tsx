import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';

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
      <View style={{ paddingBottom: theme.spacing.lg }}>
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Receipt or photo
          </Text>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={onClose}
            style={[styles.closeBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Close
            </Text>
          </Pressable>
        </View>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
