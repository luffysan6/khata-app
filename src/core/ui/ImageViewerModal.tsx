import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { resolveAttachmentUri } from '../attachments';
import { useAppTheme } from '../theme-hook';

interface ImageViewerModalProps {
  uri: string | null;
  onClose: () => void;
}

export function ImageViewerModal({ uri, onClose }: ImageViewerModalProps) {
  const theme = useAppTheme();
  const resolvedUri = resolveAttachmentUri(uri);

  if (!resolvedUri) {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.backdrop}>
        <View style={[styles.topBar, { paddingHorizontal: theme.spacing.md }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close image viewer"
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            onPress={onClose}
            style={[styles.closeBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
          >
            <MaterialIcons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <Pressable style={styles.imageWrap} onPress={onClose}>
          <Image
            source={{ uri: resolvedUri }}
            style={styles.image}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={120}
          />
        </Pressable>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    minHeight: 56,
    alignItems: 'center',
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
