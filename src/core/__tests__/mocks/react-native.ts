export const StyleSheet = {
  hairlineWidth: 0.5,
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
};

export const Pressable = () => null;
export const View = () => null;
export const Text = () => null;
export const ScrollView = () => null;
export const Modal = () => null;
export const TextInput = () => null;
export const Switch = () => null;
export const KeyboardAvoidingView = () => null;
export const Platform = { OS: 'android' };
export const BackHandler = { exitApp: () => undefined };
export const Keyboard = { addListener: () => ({ remove: () => undefined }), dismiss: () => undefined };
export const AppState = { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) };
export const useColorScheme = () => 'light';
