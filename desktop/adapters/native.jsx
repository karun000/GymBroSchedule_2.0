import React from 'react';
import { Text, TouchableOpacity, ActivityIndicator, View } from 'react-native-web';
export * from 'react-native-web';

export const Alert = {
  async alert(title, message = '', buttons = [{ text: 'OK' }]) {
    const selection = await window.gymbro.alert(title, message, buttons.map(button => button.text));
    buttons[selection]?.onPress?.();
  },
};

export const Share = {
  async share({ message, url }) {
    await window.gymbro.copy([message, url].filter(Boolean).join('\n'));
    await Alert.alert('Schedule copied', 'Your schedule share message is on the clipboard.');
    return { action: 'sharedAction' };
  },
};

export const Linking = {
  getInitialURL: () => window.gymbro.initialLink(),
  addEventListener: (type, listener) => ({ remove: window.gymbro.onLink(url => listener({ url })) }),
  openURL: url => window.gymbro.openURL(url),
  canOpenURL: async url => /^https?:\/\//i.test(url),
  createURL: path => `gymbro://${path}`,
};

export function RefreshControl({ refreshing, onRefresh, children, style }) {
  return <View style={[style, { flex: 1, minHeight: 0 }]}>
    <TouchableOpacity onPress={onRefresh} disabled={refreshing} style={{ padding: 8, alignItems: 'center' }}>
      {refreshing ? <ActivityIndicator color="#a88bea" /> : <Text style={{ color: '#a88bea' }}>Refresh</Text>}
    </TouchableOpacity>
    {children}
  </View>;
}
